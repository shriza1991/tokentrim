-- Run once as the Supabase migration administrator, not as the application login.
BEGIN;
CREATE SCHEMA tokentrim;
REVOKE ALL ON SCHEMA tokentrim FROM PUBLIC;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='tokentrim_app') THEN CREATE ROLE tokentrim_app NOLOGIN; END IF; END $$;
CREATE TABLE tokentrim.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), share_id text UNIQUE NOT NULL CHECK (share_id ~ '^[A-Za-z0-9_-]{32}$'),
  snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object' AND octet_length(snapshot::text)<=2000000),
  pricing_date date NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  expires_at timestamptz NOT NULL DEFAULT(clock_timestamp()+interval '30 days'), CHECK(expires_at>created_at)
);
CREATE INDEX reports_expiry ON tokentrim.reports(expires_at);
CREATE TABLE tokentrim.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), submission_id uuid UNIQUE NOT NULL, payload_hash text NOT NULL CHECK(length(payload_hash)=64),
  report_id uuid REFERENCES tokentrim.reports(id) ON DELETE SET NULL,
  email text NOT NULL CHECK(length(email) BETWEEN 3 AND 254), company text CHECK(length(company)<=160),
  intent text NOT NULL CHECK(intent IN ('high-savings','price-updates','general')), consent boolean NOT NULL CHECK(consent),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  delivery_status text NOT NULL DEFAULT 'pending' CHECK(delivery_status IN ('pending','not-configured','sending','accepted','failed','unknown')),
  email_provider_id text, email_attempted_at timestamptz
);
CREATE INDEX leads_report ON tokentrim.leads(report_id);
CREATE TABLE tokentrim.intake_budget (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ip_hash text NOT NULL CHECK(ip_hash ~ '^[a-f0-9]{64}$'),
  reserved_micro integer NOT NULL DEFAULT 295509 CHECK(reserved_micro=295509),
  amount_micro integer NOT NULL DEFAULT 295509 CHECK(amount_micro BETWEEN 0 AND reserved_micro),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(), settled_at timestamptz
);
CREATE INDEX budget_active ON tokentrim.intake_budget(settled_at);
CREATE INDEX budget_ip ON tokentrim.intake_budget(ip_hash,created_at);
CREATE TABLE tokentrim.request_limits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_hash text NOT NULL CHECK(ip_hash ~ '^[a-f0-9]{64}$'),
  action text NOT NULL CHECK(action IN ('report','lead')), created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX limits_actor_time ON tokentrim.request_limits(ip_hash,action,created_at);
ALTER TABLE tokentrim.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokentrim.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokentrim.intake_budget ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokentrim.request_limits ENABLE ROW LEVEL SECURITY;
-- No RLS policies or table grants for anon/authenticated/application roles.
REVOKE ALL ON ALL TABLES IN SCHEMA tokentrim FROM PUBLIC, tokentrim_app;
GRANT USAGE ON SCHEMA tokentrim TO tokentrim_app;

CREATE FUNCTION tokentrim.reserve_intake(actor text) RETURNS TABLE(status text,id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
DECLARE used bigint; attempts bigint; claim uuid;
BEGIN
  IF actor IS NULL OR actor !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid actor'; END IF;
  PERFORM pg_advisory_xact_lock(734991,1); -- one shared cap lock, held through commit
  SELECT COALESCE(SUM(amount_micro),0) INTO used FROM tokentrim.intake_budget WHERE settled_at IS NULL OR settled_at >= clock_timestamp()-interval '24 hours';
  SELECT COUNT(*) INTO attempts FROM tokentrim.intake_budget WHERE ip_hash=actor AND created_at>=clock_timestamp()-interval '1 hour';
  IF attempts>=3 THEN RETURN QUERY SELECT 'rate-limit'::text,NULL::uuid; RETURN; END IF;
  IF used+295509>5000000 THEN RETURN QUERY SELECT 'budget-exhausted'::text,NULL::uuid; RETURN; END IF;
  INSERT INTO tokentrim.intake_budget(ip_hash) VALUES(actor) RETURNING intake_budget.id INTO claim;
  RETURN QUERY SELECT 'reserved'::text,claim;
END $$;
CREATE FUNCTION tokentrim.settle_intake(claim uuid,input_count bigint,output_count bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
BEGIN
  IF input_count IS NULL OR output_count IS NULL OR input_count<0 OR input_count>1050000 OR output_count<0 OR output_count>8192 THEN RETURN; END IF;
  PERFORM pg_advisory_xact_lock(734991,1);
  UPDATE tokentrim.intake_budget SET amount_micro=ceil((input_count*275000::numeric+output_count*825000::numeric)/1000000)::integer,settled_at=clock_timestamp()
  WHERE id=claim AND settled_at IS NULL;
END $$;
CREATE FUNCTION tokentrim.take_limit(actor text,operation text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,tokentrim AS $$
DECLARE attempts bigint; ceiling integer;
BEGIN
  IF actor IS NULL OR actor !~ '^[a-f0-9]{64}$' OR operation NOT IN ('report','lead') THEN RAISE EXCEPTION 'Invalid limit'; END IF;
  -- Serialize admission for one actor/action across all instances. Hash collisions
  -- only cause extra serialization; they cannot admit extra requests.
  PERFORM pg_advisory_xact_lock(hashtextextended(actor||':'||operation,0));
  ceiling:=CASE WHEN operation='report' THEN 10 ELSE 5 END;
  SELECT COUNT(*) INTO attempts FROM tokentrim.request_limits WHERE ip_hash=actor AND action=operation AND created_at>=clock_timestamp()-interval '1 hour';
  IF attempts>=ceiling THEN RETURN false; END IF;
  INSERT INTO tokentrim.request_limits(ip_hash,action) VALUES(actor,operation); RETURN true;
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA tokentrim FROM PUBLIC;
GRANT EXECUTE ON FUNCTION tokentrim.reserve_intake(text),tokentrim.settle_intake(uuid,bigint,bigint),tokentrim.take_limit(text,text) TO tokentrim_app;
COMMIT;
