CREATE POLICY "Service role manages Shabbat email deliveries"
ON public.shabbat_email_deliveries
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);