-- Use the private admin helper from the profile guard.
-- This avoids exposing a SECURITY DEFINER admin-check RPC in public.
CREATE OR REPLACE FUNCTION public.prevent_self_role_or_suspension_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  IF (SELECT auth.uid()) = OLD.id
     AND NOT private.is_admin()
     AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.suspended IS DISTINCT FROM OLD.suspended) THEN
    RAISE EXCEPTION 'You cannot change your own account permissions or suspension status';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
