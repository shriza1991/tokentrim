BEGIN;
CREATE FUNCTION tokentrim.claim_email(lead uuid,configured boolean)
RETURNS TABLE(delivery_status text,email text,share_id text,intent text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
DECLARE target tokentrim.leads%ROWTYPE; token text;
BEGIN
  SELECT * INTO target FROM tokentrim.leads WHERE id=lead FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  IF configured IS NOT TRUE THEN
    UPDATE tokentrim.leads SET delivery_status='not-configured' WHERE id=lead AND leads.delivery_status='pending';
    SELECT * INTO target FROM tokentrim.leads WHERE id=lead;
    RETURN QUERY SELECT target.delivery_status,NULL::text,NULL::text,target.intent; RETURN;
  END IF;
  IF target.delivery_status NOT IN ('pending','not-configured') THEN
    RETURN QUERY SELECT target.delivery_status,NULL::text,NULL::text,target.intent; RETURN;
  END IF;
  UPDATE tokentrim.leads SET delivery_status='sending',email_attempted_at=clock_timestamp() WHERE id=lead;
  SELECT r.share_id INTO token FROM tokentrim.reports r WHERE r.id=target.report_id AND r.expires_at>clock_timestamp();
  RETURN QUERY SELECT 'sending'::text,target.email,token,target.intent;
END $$;
CREATE FUNCTION tokentrim.finish_email(lead uuid,outcome text,provider_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
BEGIN
  IF outcome NOT IN ('accepted','failed','unknown') THEN RAISE EXCEPTION 'Invalid email outcome'; END IF;
  UPDATE tokentrim.leads SET delivery_status=outcome,email_provider_id=left(provider_id,200) WHERE id=lead AND delivery_status='sending';
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA tokentrim FROM PUBLIC;
GRANT EXECUTE ON FUNCTION tokentrim.claim_email(uuid,boolean),tokentrim.finish_email(uuid,text,text) TO tokentrim_app;
COMMIT;
