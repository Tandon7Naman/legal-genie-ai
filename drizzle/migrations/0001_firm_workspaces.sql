CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE public.firms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  owner_id UUID NOT NULL,
  seat_limit INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.firms TO authenticated;
GRANT ALL ON public.firms TO service_role;
ALTER TABLE public.firms ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.firm_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL UNIQUE,
  member_role TEXT NOT NULL DEFAULT 'member' CHECK (member_role IN ('owner','admin','member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.firm_members TO authenticated;
GRANT ALL ON public.firm_members TO service_role;
ALTER TABLE public.firm_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.firm_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('code','email')),
  email TEXT,
  token_hash TEXT NOT NULL UNIQUE,
  created_by UUID NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_by UUID,
  accepted_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.firm_invites TO authenticated;
GRANT ALL ON public.firm_invites TO service_role;
ALTER TABLE public.firm_invites ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_firm_member(_firm_id UUID, _user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.firm_members WHERE firm_id = _firm_id AND user_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_firm_manager(_firm_id UUID, _user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.firm_members WHERE firm_id = _firm_id AND user_id = _user_id AND member_role IN ('owner','admin'))
$$;

CREATE POLICY "Members view their firm" ON public.firms FOR SELECT TO authenticated
  USING (public.is_firm_member(id, auth.uid()) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Members view firm roster" ON public.firm_members FOR SELECT TO authenticated
  USING (public.is_firm_member(firm_id, auth.uid()) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Managers view invites" ON public.firm_invites FOR SELECT TO authenticated
  USING (public.is_firm_manager(firm_id, auth.uid()));

-- Firm scope on shared records (NULL = personal)
ALTER TABLE public.cases ADD COLUMN firm_id UUID REFERENCES public.firms(id) ON DELETE SET NULL;
ALTER TABLE public.clients ADD COLUMN firm_id UUID REFERENCES public.firms(id) ON DELETE SET NULL;
CREATE INDEX cases_firm_id_idx ON public.cases(firm_id);
CREATE INDEX clients_firm_id_idx ON public.clients(firm_id);

CREATE OR REPLACE FUNCTION public.can_view_record(_owner UUID, _firm_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN _firm_id IS NULL THEN _owner = auth.uid()
              ELSE public.is_firm_member(_firm_id, auth.uid()) END
$$;

CREATE OR REPLACE FUNCTION public.can_edit_record(_owner UUID, _firm_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN _firm_id IS NULL THEN _owner = auth.uid()
              ELSE public.is_firm_member(_firm_id, auth.uid())
                   AND (_owner = auth.uid() OR public.is_firm_manager(_firm_id, auth.uid())) END
$$;

CREATE OR REPLACE FUNCTION public.can_access_case(_case_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.cases c WHERE c.id = _case_id AND public.can_view_record(c.user_id, c.firm_id))
$$;

CREATE OR REPLACE FUNCTION public.can_access_client(_client_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.clients c WHERE c.id = _client_id AND public.can_view_record(c.user_id, c.firm_id))
$$;

-- Cases policies
DROP POLICY "Users can view own cases" ON public.cases;
DROP POLICY "Users can insert own cases" ON public.cases;
DROP POLICY "Users can update own cases" ON public.cases;
DROP POLICY "Users can delete own cases" ON public.cases;
CREATE POLICY "View own or firm cases" ON public.cases FOR SELECT TO authenticated USING (public.can_view_record(user_id, firm_id));
CREATE POLICY "Insert own or firm cases" ON public.cases FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND (firm_id IS NULL OR public.is_firm_member(firm_id, auth.uid())));
CREATE POLICY "Edit own or managed firm cases" ON public.cases FOR UPDATE TO authenticated
  USING (public.can_edit_record(user_id, firm_id))
  WITH CHECK (firm_id IS NULL AND user_id = auth.uid() OR firm_id IS NOT NULL AND public.is_firm_member(firm_id, auth.uid()));
CREATE POLICY "Delete own or managed firm cases" ON public.cases FOR DELETE TO authenticated USING (public.can_edit_record(user_id, firm_id));

-- Clients policies
DROP POLICY "Users can view own clients" ON public.clients;
DROP POLICY "Users can insert own clients" ON public.clients;
DROP POLICY "Users can update own clients" ON public.clients;
DROP POLICY "Users can delete own clients" ON public.clients;
CREATE POLICY "View own or firm clients" ON public.clients FOR SELECT TO authenticated USING (public.can_view_record(user_id, firm_id));
CREATE POLICY "Insert own or firm clients" ON public.clients FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND (firm_id IS NULL OR public.is_firm_member(firm_id, auth.uid())));
CREATE POLICY "Edit own or managed firm clients" ON public.clients FOR UPDATE TO authenticated
  USING (public.can_edit_record(user_id, firm_id))
  WITH CHECK (firm_id IS NULL AND user_id = auth.uid() OR firm_id IS NOT NULL AND public.is_firm_member(firm_id, auth.uid()));
CREATE POLICY "Delete own or managed firm clients" ON public.clients FOR DELETE TO authenticated USING (public.can_edit_record(user_id, firm_id));

-- Owner can never be reassigned; case/client must share the same scope
CREATE OR REPLACE FUNCTION public.guard_shared_record()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _cfirm UUID;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Record owner cannot be changed';
  END IF;
  IF TG_TABLE_NAME = 'cases' AND NEW.client_id IS NOT NULL THEN
    SELECT firm_id INTO _cfirm FROM public.clients WHERE id = NEW.client_id;
    IF _cfirm IS DISTINCT FROM NEW.firm_id THEN
      RAISE EXCEPTION 'Client and case must belong to the same workspace';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER guard_cases_shared BEFORE INSERT OR UPDATE ON public.cases FOR EACH ROW EXECUTE FUNCTION public.guard_shared_record();
CREATE TRIGGER guard_clients_shared BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.guard_shared_record();

-- Child records follow their parent case/client visibility
DROP POLICY "Users can view own hearings" ON public.hearings;
DROP POLICY "Users can insert own hearings" ON public.hearings;
DROP POLICY "Users can update own hearings" ON public.hearings;
DROP POLICY "Users can delete own hearings" ON public.hearings;
CREATE POLICY "View hearings of accessible cases" ON public.hearings FOR SELECT TO authenticated USING (public.can_access_case(case_id));
CREATE POLICY "Insert hearings on accessible cases" ON public.hearings FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_access_case(case_id));
CREATE POLICY "Update own hearings" ON public.hearings FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.can_access_case(case_id)) WITH CHECK (user_id = auth.uid() AND public.can_access_case(case_id));
CREATE POLICY "Delete own hearings" ON public.hearings FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.can_access_case(case_id));

DROP POLICY "Users can view own tasks" ON public.tasks;
DROP POLICY "Users can insert own tasks" ON public.tasks;
DROP POLICY "Users can update own tasks" ON public.tasks;
DROP POLICY "Users can delete own tasks" ON public.tasks;
CREATE POLICY "View tasks of accessible cases" ON public.tasks FOR SELECT TO authenticated USING (public.can_access_case(case_id));
CREATE POLICY "Insert tasks on accessible cases" ON public.tasks FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_access_case(case_id));
CREATE POLICY "Update own tasks" ON public.tasks FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.can_access_case(case_id)) WITH CHECK (user_id = auth.uid() AND public.can_access_case(case_id));
CREATE POLICY "Delete own tasks" ON public.tasks FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.can_access_case(case_id));

DROP POLICY "Users can view own case notes" ON public.case_notes;
DROP POLICY "Users can insert own case notes" ON public.case_notes;
DROP POLICY "Users can update own case notes" ON public.case_notes;
DROP POLICY "Users can delete own case notes" ON public.case_notes;
CREATE POLICY "View notes of accessible cases" ON public.case_notes FOR SELECT TO authenticated USING (public.can_access_case(case_id));
CREATE POLICY "Insert notes on accessible cases" ON public.case_notes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_access_case(case_id));
CREATE POLICY "Update own case notes" ON public.case_notes FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.can_access_case(case_id)) WITH CHECK (user_id = auth.uid() AND public.can_access_case(case_id));
CREATE POLICY "Delete own case notes" ON public.case_notes FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.can_access_case(case_id));

DROP POLICY "Users can view own communication logs" ON public.communication_log;
DROP POLICY "Users can insert own communication logs" ON public.communication_log;
DROP POLICY "Users can update own communication logs" ON public.communication_log;
DROP POLICY "Users can delete own communication logs" ON public.communication_log;
CREATE POLICY "View logs of accessible clients" ON public.communication_log FOR SELECT TO authenticated USING (public.can_access_client(client_id));
CREATE POLICY "Insert logs on accessible clients" ON public.communication_log FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_access_client(client_id));
CREATE POLICY "Update own communication logs" ON public.communication_log FOR UPDATE TO authenticated USING (user_id = auth.uid() AND public.can_access_client(client_id)) WITH CHECK (user_id = auth.uid() AND public.can_access_client(client_id));
CREATE POLICY "Delete own communication logs" ON public.communication_log FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.can_access_client(client_id));

-- ===== Membership RPCs (only path to change membership) =====
CREATE OR REPLACE FUNCTION public.create_firm(_name TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid UUID := auth.uid(); _fid UUID;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT (public.has_role(_uid,'law_firm') OR public.has_role(_uid,'organization') OR public.has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'Only firm or organization accounts can create a workspace';
  END IF;
  IF EXISTS (SELECT 1 FROM public.firm_members WHERE user_id = _uid) THEN
    RAISE EXCEPTION 'You already belong to a workspace';
  END IF;
  _name := btrim(_name);
  IF char_length(_name) < 2 OR char_length(_name) > 120 THEN RAISE EXCEPTION 'Name must be 2-120 characters'; END IF;
  INSERT INTO public.firms (name, owner_id) VALUES (_name, _uid) RETURNING id INTO _fid;
  INSERT INTO public.firm_members (firm_id, user_id, member_role) VALUES (_fid, _uid, 'owner');
  RETURN _fid;
END; $$;

CREATE OR REPLACE FUNCTION public.create_firm_invite(_kind TEXT, _email TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions' AS $$
DECLARE _uid UUID := auth.uid(); _fid UUID; _token TEXT; _email_norm TEXT;
BEGIN
  SELECT firm_id INTO _fid FROM public.firm_members WHERE user_id = _uid AND member_role IN ('owner','admin');
  IF _fid IS NULL THEN RAISE EXCEPTION 'Only workspace owners or admins can invite'; END IF;
  IF _kind = 'code' THEN
    UPDATE public.firm_invites SET revoked_at = now() WHERE firm_id = _fid AND kind = 'code' AND revoked_at IS NULL;
    _token := upper(substr(encode(extensions.gen_random_bytes(8),'hex'),1,10));
    INSERT INTO public.firm_invites (firm_id, kind, token_hash, created_by, expires_at)
    VALUES (_fid, 'code', encode(extensions.digest(_token,'sha256'),'hex'), _uid, now() + interval '30 days');
  ELSIF _kind = 'email' THEN
    _email_norm := lower(btrim(coalesce(_email,'')));
    IF _email_norm !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(_email_norm) > 255 THEN RAISE EXCEPTION 'Invalid email address'; END IF;
    UPDATE public.firm_invites SET revoked_at = now() WHERE firm_id = _fid AND kind = 'email' AND email = _email_norm AND accepted_at IS NULL AND revoked_at IS NULL;
    _token := encode(extensions.gen_random_bytes(24),'hex');
    INSERT INTO public.firm_invites (firm_id, kind, email, token_hash, created_by, expires_at)
    VALUES (_fid, 'email', _email_norm, encode(extensions.digest(_token,'sha256'),'hex'), _uid, now() + interval '7 days');
  ELSE
    RAISE EXCEPTION 'Invalid invite type';
  END IF;
  RETURN jsonb_build_object('token', _token);
END; $$;

CREATE OR REPLACE FUNCTION public.redeem_firm_invite(_token TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions' AS $$
DECLARE _uid UUID := auth.uid(); _inv public.firm_invites%ROWTYPE; _limit INTEGER; _count INTEGER; _email TEXT; _confirmed TIMESTAMPTZ;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  _token := btrim(coalesce(_token,''));
  SELECT * INTO _inv FROM public.firm_invites
    WHERE token_hash IN (encode(extensions.digest(_token,'sha256'),'hex'), encode(extensions.digest(upper(_token),'sha256'),'hex'))
      AND revoked_at IS NULL AND expires_at > now() AND (kind = 'code' OR accepted_at IS NULL)
    LIMIT 1;
  IF _inv.id IS NULL THEN RAISE EXCEPTION 'This invite is invalid or has expired'; END IF;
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
  INSERT INTO public.firm_members (firm_id, user_id, member_role) VALUES (_inv.firm_id, _uid, 'member');
  IF _inv.kind = 'email' THEN
    UPDATE public.firm_invites SET accepted_by = _uid, accepted_at = now() WHERE id = _inv.id;
  END IF;
  RETURN _inv.firm_id;
END; $$;

CREATE OR REPLACE FUNCTION public.revoke_firm_invite(_invite_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.firm_invites SET revoked_at = now()
  WHERE id = _invite_id AND public.is_firm_manager(firm_id, auth.uid());
END; $$;

CREATE OR REPLACE FUNCTION public.remove_firm_member(_user_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid UUID := auth.uid(); _fid UUID; _target_role TEXT;
BEGIN
  SELECT firm_id, member_role INTO _fid, _target_role FROM public.firm_members WHERE user_id = _user_id;
  IF _fid IS NULL THEN RAISE EXCEPTION 'Member not found'; END IF;
  IF _target_role = 'owner' THEN RAISE EXCEPTION 'The workspace owner cannot be removed'; END IF;
  IF _user_id <> _uid AND NOT public.is_firm_manager(_fid, _uid) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _target_role = 'admin' AND _user_id <> _uid AND NOT EXISTS (SELECT 1 FROM public.firm_members WHERE firm_id=_fid AND user_id=_uid AND member_role='owner') THEN
    RAISE EXCEPTION 'Only the owner can remove an admin';
  END IF;
  DELETE FROM public.firm_members WHERE user_id = _user_id AND firm_id = _fid;
END; $$;

CREATE OR REPLACE FUNCTION public.set_firm_member_role(_user_id UUID, _role TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _fid UUID;
BEGIN
  IF _role NOT IN ('admin','member') THEN RAISE EXCEPTION 'Invalid role'; END IF;
  SELECT firm_id INTO _fid FROM public.firm_members WHERE user_id = auth.uid() AND member_role = 'owner';
  IF _fid IS NULL THEN RAISE EXCEPTION 'Only the owner can change roles'; END IF;
  UPDATE public.firm_members SET member_role = _role WHERE firm_id = _fid AND user_id = _user_id AND member_role <> 'owner';
END; $$;

CREATE OR REPLACE FUNCTION public.get_my_firm_roster()
RETURNS TABLE (user_id UUID, full_name TEXT, avatar_url TEXT, member_role TEXT, joined_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT m.user_id, p.full_name, p.avatar_url, m.member_role, m.created_at
  FROM public.firm_members m
  LEFT JOIN public.profiles p ON p.user_id = m.user_id
  WHERE m.firm_id = (SELECT firm_id FROM public.firm_members WHERE user_id = auth.uid())
  ORDER BY CASE m.member_role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, m.created_at
$$;

REVOKE EXECUTE ON FUNCTION public.create_firm(TEXT), public.create_firm_invite(TEXT, TEXT), public.redeem_firm_invite(TEXT),
  public.revoke_firm_invite(UUID), public.remove_firm_member(UUID), public.set_firm_member_role(UUID, TEXT), public.get_my_firm_roster() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.create_firm(TEXT), public.create_firm_invite(TEXT, TEXT), public.redeem_firm_invite(TEXT),
  public.revoke_firm_invite(UUID), public.remove_firm_member(UUID), public.set_firm_member_role(UUID, TEXT), public.get_my_firm_roster() TO authenticated;