BEGIN;
ALTER TABLE tokentrim.reports ADD CONSTRAINT report_snapshot_keys CHECK((snapshot-ARRAY['version','workloads','options','result','pricingDate'])='{}'::jsonb);
CREATE FUNCTION tokentrim.create_report(token text,data jsonb,pricing date) RETURNS TABLE(expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
BEGIN
  RETURN QUERY INSERT INTO tokentrim.reports(share_id,snapshot,pricing_date) VALUES(token,data,pricing) RETURNING reports.expires_at;
END $$;
-- This function MUST remain independent of leads. No public read path joins PII.
CREATE FUNCTION tokentrim.read_report(token text) RETURNS TABLE(snapshot jsonb,created_at timestamptz,expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
  SELECT r.snapshot,r.created_at,r.expires_at FROM tokentrim.reports r WHERE r.share_id=token AND r.expires_at>now();
$$;
CREATE FUNCTION tokentrim.create_lead(submission uuid,fingerprint text,address text,business text,purpose text,token text)
RETURNS TABLE(status text,lead_id uuid,delivery_status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
DECLARE existing tokentrim.leads%ROWTYPE; report uuid; saved tokentrim.leads%ROWTYPE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(submission::text,1));
  SELECT * INTO existing FROM tokentrim.leads WHERE submission_id=submission;
  IF FOUND THEN
    IF existing.payload_hash<>fingerprint THEN RETURN QUERY SELECT 'conflict'::text,NULL::uuid,NULL::text;
    ELSE RETURN QUERY SELECT 'saved'::text,existing.id,existing.delivery_status; END IF;
    RETURN;
  END IF;
  IF token IS NOT NULL THEN
    SELECT id INTO report FROM tokentrim.reports WHERE share_id=token AND expires_at>clock_timestamp();
    IF NOT FOUND THEN RETURN QUERY SELECT 'missing-report'::text,NULL::uuid,NULL::text; RETURN; END IF;
  END IF;
  INSERT INTO tokentrim.leads(submission_id,payload_hash,email,company,intent,consent,report_id)
    VALUES(submission,fingerprint,address,business,purpose,true,report) RETURNING * INTO saved;
  RETURN QUERY SELECT 'saved'::text,saved.id,saved.delivery_status;
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA tokentrim FROM PUBLIC;
GRANT EXECUTE ON FUNCTION tokentrim.create_report(text,jsonb,date),tokentrim.read_report(text),tokentrim.create_lead(uuid,text,text,text,text,text) TO tokentrim_app;
COMMIT;
