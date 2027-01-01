-- Make the profile privacy preference effective at the database boundary.
DROP POLICY IF EXISTS "profiles public read" ON public.profiles;

CREATE POLICY "profiles public read"
ON public.profiles
FOR SELECT
TO anon, authenticated
USING (
  coalesce(settings ->> 'public', 'true') = 'true'
  OR id = (SELECT auth.uid())
);

-- Keep full profile visibility for the verified admin only.
CREATE POLICY "admins can read all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (private.is_admin());

-- The profile protection trigger calls this helper for self-updates.
-- Correct the email typo and allow signed-in profile updates to invoke it.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'admin'
      AND lower(u.email) = 'admin.division.games@gmail.com'
  );
$function$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
