CREATE OR REPLACE FUNCTION public.set_team_role(target_email text, new_role text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE e text := lower(trim(target_email)); uid uuid;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only editors can change roles'; END IF;
  IF e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(e) > 255 THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF new_role NOT IN ('editor','viewer','revoked') THEN RAISE EXCEPTION 'Invalid role'; END IF;
  SELECT id INTO uid FROM auth.users WHERE lower(email) = e;
  -- The last editor cannot be demoted or removed, so someone can always manage the panel.
  IF new_role <> 'editor' AND uid IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = uid AND role = 'admin')
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id <> uid AND role = 'admin') THEN
    RAISE EXCEPTION 'At least one editor must remain';
  END IF;
  INSERT INTO public.admin_emails(email, enabled, role, added_by, updated_at)
  VALUES (e, new_role <> 'revoked', CASE WHEN new_role = 'revoked' THEN 'viewer' ELSE new_role END, auth.uid(), now())
  ON CONFLICT (email) DO UPDATE SET enabled = EXCLUDED.enabled,
    role = CASE WHEN new_role = 'revoked' THEN public.admin_emails.role ELSE EXCLUDED.role END,
    added_by = EXCLUDED.added_by, updated_at = now();
  IF uid IS NOT NULL THEN
    PERFORM public.sync_admin_role(uid);
    UPDATE public.admin_requests SET status = CASE WHEN new_role = 'revoked' THEN 'declined' ELSE 'approved' END WHERE user_id = uid;
  END IF;
END $function$;