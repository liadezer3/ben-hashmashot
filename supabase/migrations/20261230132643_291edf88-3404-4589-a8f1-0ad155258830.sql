CREATE TABLE public.shabbat_email_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key text NOT NULL UNIQUE,
  user_id uuid,
  recipient_email text NOT NULL,
  email_type text NOT NULL,
  week_key date NOT NULL,
  status text NOT NULL DEFAULT 'sending',
  provider_message_id text,
  error_message text,
  claimed_at timestamp with time zone NOT NULL DEFAULT now(),
  sent_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT shabbat_email_deliveries_type_check CHECK (email_type IN ('weekly', 'reminder')),
  CONSTRAINT shabbat_email_deliveries_status_check CHECK (status IN ('sending', 'sent', 'failed'))
);

GRANT SELECT ON public.shabbat_email_deliveries TO authenticated;
GRANT ALL ON public.shabbat_email_deliveries TO service_role;

ALTER TABLE public.shabbat_email_deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can review Shabbat email deliveries"
ON public.shabbat_email_deliveries
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX shabbat_email_deliveries_recipient_week_idx
ON public.shabbat_email_deliveries (recipient_email, week_key, email_type);

CREATE TRIGGER update_shabbat_email_deliveries_updated_at
BEFORE UPDATE ON public.shabbat_email_deliveries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.claim_shabbat_email(
  p_idempotency_key text,
  p_user_id uuid,
  p_recipient_email text,
  p_email_type text,
  p_week_key date
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_delivery_id uuid;
BEGIN
  INSERT INTO public.shabbat_email_deliveries (
    idempotency_key,
    user_id,
    recipient_email,
    email_type,
    week_key,
    status
  )
  VALUES (
    p_idempotency_key,
    p_user_id,
    lower(trim(p_recipient_email)),
    p_email_type,
    p_week_key,
    'sending'
  )
  ON CONFLICT (idempotency_key) DO UPDATE
  SET
    status = 'sending',
    claimed_at = now(),
    error_message = NULL,
    updated_at = now()
  WHERE
    shabbat_email_deliveries.status = 'failed'
    OR (
      shabbat_email_deliveries.status = 'sending'
      AND shabbat_email_deliveries.claimed_at < now() - interval '15 minutes'
    )
  RETURNING id INTO v_delivery_id;

  RETURN v_delivery_id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_shabbat_email(text, uuid, text, text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_shabbat_email(text, uuid, text, text, date) TO service_role;