ALTER TABLE public.firm_invites ADD COLUMN IF NOT EXISTS invite_role text NOT NULL DEFAULT 'member' CHECK (invite_role IN ('admin','member'));
ALTER TABLE public.firm_invites ADD COLUMN IF NOT EXISTS max_uses integer CHECK (max_uses IS NULL OR max_uses BETWEEN 1 AND 100);
ALTER TABLE public.firm_invites ADD COLUMN IF NOT EXISTS use_count integer NOT NULL DEFAULT 0;

-- Seat cap enforced at the table level
CREATE OR REPLACE FUNCTION public.enforce_firm_seat_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _limit integer; _count integer;
BEGIN
  SELECT seat_limit INTO _limit FROM public.firms WHERE id = NEW.firm_id FOR UPDATE;
  SELECT count(*) INTO _count FROM public.firm_members WHERE firm_id = NEW.firm_id;
  IF _count >= _limit THEN RAISE EXCEPTION 'This workspace is full (% members)', _limit; END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.enforce_firm_seat_limit() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS firm_members_seat_limit ON public.firm_members;
CREATE TRIGGER firm_members_seat_limit BEFORE INSERT ON public.firm_members FOR EACH ROW EXECUTE FUNCTION public.enforce_firm_seat_limit();

DROP FUNCTION IF EXISTS public.create_firm_invite(text, text);
CREATE FUNCTION public.create_firm_invite(_kind text, _email text DEFAULT NULL, _role text DEFAULT 'member', _max_uses integer DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _uid UUID := auth.uid(); _fid UUID; _token TEXT; _email_norm TEXT; _is_owner boolean;
BEGIN
  SELECT firm_id, member_role = 'owner' INTO _fid, _is_owner FROM public.firm_members WHERE user_id = _uid AND member_role IN ('owner','admin');
  IF _fid IS NULL THEN RAISE EXCEPTION 'Only workspace owners or admins can invite'; END IF;
  IF _role NOT IN ('admin','member') THEN RAISE EXCEPTION 'Invalid role'; END IF;
  IF _role = 'admin' AND NOT _is_owner THEN RAISE EXCEPTION 'Only the owner can invite admins'; END IF;
  IF _max_uses IS NOT NULL AND (_max_uses < 1 OR _max_uses > 100) THEN RAISE EXCEPTION 'Uses must be between 1 and 100'; END IF;
  IF _kind = 'code' THEN
    _token := upper(substr(encode(extensions.gen_random_bytes(8),'hex'),1,10));
    INSERT INTO public.firm_invites (firm_id, kind, token_hash, created_by, expires_at, invite_role, max_uses)
    VALUES (_fid, 'code', encode(extensions.digest(_token,'sha256'),'hex'), _uid, now() + interval '30 days', _role, _max_uses);
  ELSIF _kind = 'email' THEN
    _email_norm := lower(btrim(coalesce(_email,'')));
    IF _email_norm !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(_email_norm) > 255 THEN RAISE EXCEPTION 'Invalid email address'; END IF;
    UPDATE public.firm_invites SET revoked_at = now() WHERE firm_id = _fid AND kind = 'email' AND email = _email_norm AND accepted_at IS NULL AND revoked_at IS NULL;
    _token := encode(extensions.gen_random_bytes(24),'hex');
    INSERT INTO public.firm_invites (firm_id, kind, email, token_hash, created_by, expires_at, invite_role, max_uses)
    VALUES (_fid, 'email', _email_norm, encode(extensions.digest(_token,'sha256'),'hex'), _uid, now() + interval '7 days', _role, 1);
  ELSE
    RAISE EXCEPTION 'Invalid invite type';
  END IF;
  RETURN jsonb_build_object('token', _token);
END; $$;
REVOKE EXECUTE ON FUNCTION public.create_firm_invite(text, text, text, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_firm_invite(text, text, text, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.redeem_firm_invite(_token text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _uid UUID := auth.uid(); _inv public.firm_invites%ROWTYPE; _limit INTEGER; _count INTEGER; _email TEXT; _confirmed TIMESTAMPTZ;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  _token := btrim(coalesce(_token,''));
  SELECT * INTO _inv FROM public.firm_invites
    WHERE token_hash IN (encode(extensions.digest(_token,'sha256'),'hex'), encode(extensions.digest(upper(_token),'sha256'),'hex'))
    LIMIT 1 FOR UPDATE;
  IF _inv.id IS NULL OR _inv.revoked_at IS NOT NULL OR _inv.expires_at <= now()
     OR (_inv.kind = 'email' AND _inv.accepted_at IS NOT NULL)
     OR (_inv.max_uses IS NOT NULL AND _inv.use_count >= _inv.max_uses) THEN
    RAISE EXCEPTION 'This invite is invalid or has expired';
  END IF;
  IF EXISTS (SELECT 1 FROM public.firm_members WHERE user_id = _uid) THEN
    IF public.is_firm_member(_inv.firm_id, _uid) THEN RETURN _inv.firm_id; END IF;
    RAISE EXCEPTION 'You already belong to a workspace';
  END IF;
  IF _inv.kind = 'email' THEN
    SELECT lower(email), email_confirmed_at INTO _email, _confirmed FROM auth.users WHERE id = _uid;
    IF _email IS DISTINCT FROM _inv.email OR _confirmed IS NULL THEN
      RAISE EXCEPTION 'This invite was sent to a different email address';
    END IF;
  END IF;
  SELECT seat_limit INTO _limit FROM public.firms WHERE id = _inv.firm_id FOR UPDATE;
  SELECT count(*) INTO _count FROM public.firm_members WHERE firm_id = _inv.firm_id;
  IF _count >= _limit THEN RAISE EXCEPTION 'This workspace is full (% members)', _limit; END IF;
  INSERT INTO public.firm_members (firm_id, user_id, member_role) VALUES (_inv.firm_id, _uid, _inv.invite_role);
  UPDATE public.firm_invites SET use_count = use_count + 1,
    accepted_by = CASE WHEN kind = 'email' THEN _uid ELSE accepted_by END,
    accepted_at = CASE WHEN kind = 'email' THEN now() ELSE accepted_at END
  WHERE id = _inv.id;
  RETURN _inv.firm_id;
END; $$;

-- Sharing columns
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS firm_id uuid REFERENCES public.firms(id) ON DELETE SET NULL;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS firm_id uuid REFERENCES public.firms(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS invoices_firm_id_idx ON public.invoices(firm_id);
CREATE INDEX IF NOT EXISTS documents_firm_id_idx ON public.documents(firm_id);
CREATE INDEX IF NOT EXISTS documents_file_path_idx ON public.documents(file_path);

-- Guard: owner fixed; sharing requires membership (invoices: manager)
CREATE OR REPLACE FUNCTION public.guard_firm_share()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'Record owner cannot be changed'; END IF;
  IF _uid IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' OR NEW.firm_id IS DISTINCT FROM OLD.firm_id THEN
    IF TG_OP = 'UPDATE' AND OLD.firm_id IS NOT NULL AND NOT public.is_firm_member(OLD.firm_id, _uid) THEN
      RAISE EXCEPTION 'You are not a member of this workspace';
    END IF;
    IF NEW.firm_id IS NOT NULL THEN
      IF TG_TABLE_NAME = 'invoices' AND NOT public.is_firm_manager(NEW.firm_id, _uid) THEN
        RAISE EXCEPTION 'Only workspace owners or admins can share invoices';
      ELSIF NOT public.is_firm_member(NEW.firm_id, _uid) THEN
        RAISE EXCEPTION 'You are not a member of this workspace';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.guard_firm_share() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS guard_invoices_share ON public.invoices;
CREATE TRIGGER guard_invoices_share BEFORE INSERT OR UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.guard_firm_share();
DROP TRIGGER IF EXISTS guard_documents_share ON public.documents;
CREATE TRIGGER guard_documents_share BEFORE INSERT OR UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.guard_firm_share();

-- Additive permissive policies (existing own-record policies untouched)
CREATE POLICY "Firm members view shared documents" ON public.documents FOR SELECT TO authenticated
  USING (firm_id IS NOT NULL AND public.is_firm_member(firm_id, auth.uid()));
CREATE POLICY "Firm managers edit shared documents" ON public.documents FOR UPDATE TO authenticated
  USING (firm_id IS NOT NULL AND public.is_firm_manager(firm_id, auth.uid()))
  WITH CHECK (firm_id IS NOT NULL AND public.is_firm_member(firm_id, auth.uid()));
CREATE POLICY "Firm managers delete shared documents" ON public.documents FOR DELETE TO authenticated
  USING (firm_id IS NOT NULL AND public.is_firm_manager(firm_id, auth.uid()));
CREATE POLICY "Firm managers view shared invoices" ON public.invoices FOR SELECT TO authenticated
  USING (firm_id IS NOT NULL AND public.is_firm_manager(firm_id, auth.uid()));
CREATE POLICY "Firm managers edit shared invoices" ON public.invoices FOR UPDATE TO authenticated
  USING (firm_id IS NOT NULL AND public.is_firm_manager(firm_id, auth.uid()))
  WITH CHECK (firm_id IS NOT NULL AND public.is_firm_manager(firm_id, auth.uid()));
CREATE POLICY "Firm managers delete shared invoices" ON public.invoices FOR DELETE TO authenticated
  USING (firm_id IS NOT NULL AND public.is_firm_manager(firm_id, auth.uid()));

-- Restrictive: a shared record is reachable only by current firm members (or admins); leavers lose access.
-- Invoices: shared invoices only by firm managers, even for their creator if demoted.
CREATE POLICY "Shared documents need firm membership" ON public.documents AS RESTRICTIVE FOR ALL TO authenticated
  USING (firm_id IS NULL OR public.is_firm_member(firm_id, auth.uid()) OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (true);
CREATE POLICY "Shared invoices need firm manager" ON public.invoices AS RESTRICTIVE FOR ALL TO authenticated
  USING (firm_id IS NULL OR public.is_firm_manager(firm_id, auth.uid()) OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (true);

-- Storage: firm members can open files of documents shared with their firm
CREATE OR REPLACE FUNCTION public.can_view_shared_file(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.documents d WHERE d.file_path = _path AND d.firm_id IS NOT NULL AND public.is_firm_member(d.firm_id, auth.uid()))
$$;
REVOKE EXECUTE ON FUNCTION public.can_view_shared_file(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_view_shared_file(text) TO authenticated, service_role;
CREATE POLICY "Firm members view shared case documents" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'case-documents' AND public.can_view_shared_file(name));