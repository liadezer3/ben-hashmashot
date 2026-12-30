DROP POLICY IF EXISTS "Admins can review Shabbat email deliveries" ON public.shabbat_email_deliveries;
REVOKE SELECT ON public.shabbat_email_deliveries FROM authenticated;
REVOKE ALL ON FUNCTION public.claim_shabbat_email(text, uuid, text, text, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_shabbat_email(text, uuid, text, text, date) TO service_role;