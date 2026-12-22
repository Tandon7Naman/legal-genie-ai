CREATE OR REPLACE FUNCTION public.create_firm(_name text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _uid uuid := auth.uid();
  _fid uuid;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF NOT (public.has_role(_uid, 'law_firm') OR public.has_role(_uid, 'organization')) THEN
    RAISE EXCEPTION 'Only firm or organization accounts can create a workspace';
  END IF;
  IF EXISTS (SELECT 1 FROM public.firm_members WHERE user_id = _uid) THEN
    RAISE EXCEPTION 'You already belong to a workspace';
  END IF;
  _name := btrim(_name);
  IF char_length(_name) < 2 OR char_length(_name) > 120 THEN
    RAISE EXCEPTION 'Name must be 2-120 characters';
  END IF;
  INSERT INTO public.firms (name, owner_id) VALUES (_name, _uid) RETURNING id INTO _fid;
  INSERT INTO public.firm_members (firm_id, user_id, member_role) VALUES (_fid, _uid, 'owner');
  RETURN _fid;
END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_shared_file(_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.documents d
    WHERE d.file_path = _path
      AND d.firm_id IS NOT NULL
      AND public.is_firm_member(d.firm_id, auth.uid())
  ) OR EXISTS (
    SELECT 1
    FROM public.cases c
    WHERE c.id::text = (storage.foldername(_path))[2]
      AND c.firm_id IS NOT NULL
      AND public.is_firm_member(c.firm_id, auth.uid())
  )
$$;

REVOKE EXECUTE ON FUNCTION public.create_firm(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_firm(text) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.can_view_shared_file(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_view_shared_file(text) TO authenticated, service_role;