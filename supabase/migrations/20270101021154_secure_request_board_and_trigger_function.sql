-- Make the community request board respect its underlying RLS policies.
CREATE POLICY "Authenticated users can read public game requests"
ON public.game_requests
FOR SELECT
TO authenticated
USING (status IN ('pending', 'reviewing', 'accepted', 'added'));

ALTER VIEW public.game_request_board
SET (security_invoker = true);

-- This function is only intended to run from the profile INSERT trigger.
REVOKE EXECUTE ON FUNCTION public.deliver_past_broadcasts_to_new_profile()
FROM PUBLIC, anon, authenticated;
