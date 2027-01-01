CREATE UNIQUE INDEX shabbat_email_deliveries_recipient_type_week_unique ON public.shabbat_email_deliveries (recipient_email, week_key, email_type);

CREATE OR REPLACE FUNCTION public.claim_shabbat_email(p_idempotency_key text, p_user_id uuid, p_recipient_email text, p_email_type text, p_week_key date)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_delivery_id uuid;
BEGIN
  INSERT INTO public.shabbat_email_deliveries (idempotency_key, user_id, recipient_email, email_type, week_key, status)
  VALUES (p_idempotency_key, p_user_id, lower(trim(p_recipient_email)), p_email_type, p_week_key, 'sending')
  ON CONFLICT (idempotency_key) DO UPDATE
  SET status = 'sending', claimed_at = now(), error_message = NULL, updated_at = now()
  WHERE shabbat_email_deliveries.status = 'failed'
  RETURNING id INTO v_delivery_id;
  RETURN v_delivery_id;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_shabbat_email(text, uuid, text, text, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_shabbat_email(text, uuid, text, text, date) TO service_role;

DO $$
DECLARE v_first uuid; v_repeat uuid; v_after_sent uuid;
BEGIN
  BEGIN
    v_first := public.claim_shabbat_email('shabbat:weekly:2099-01-02:regression@example.invalid', NULL, ' Regression@Example.Invalid ', 'weekly', '2099-01-02');
    v_repeat := public.claim_shabbat_email('shabbat:weekly:2099-01-02:regression@example.invalid', NULL, 'regression@example.invalid', 'weekly', '2099-01-02');
    IF v_first IS NULL OR v_repeat IS NOT NULL THEN RAISE EXCEPTION 'Duplicate claim regression failed'; END IF;
    UPDATE public.shabbat_email_deliveries SET status = 'sent', sent_at = now() WHERE id = v_first;
    v_after_sent := public.claim_shabbat_email('shabbat:weekly:2099-01-02:regression@example.invalid', NULL, 'regression@example.invalid', 'weekly', '2099-01-02');
    IF v_after_sent IS NOT NULL THEN RAISE EXCEPTION 'Already-sent regression failed'; END IF;
    RAISE EXCEPTION USING ERRCODE = 'Z0001', MESSAGE = 'Rollback successful regression test';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
  END;
END;
$$;