BEGIN;
-- Supabase installations may have additional default grants. Explicitly remove
-- anonymous/authenticated access as well as PUBLIC, without requiring these roles
-- to exist on a standalone disposable Postgres test server.
DO $$ DECLARE actor text; BEGIN
  FOR actor IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    EXECUTE format('REVOKE ALL ON SCHEMA tokentrim FROM %I',actor);
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA tokentrim FROM %I',actor);
    EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA tokentrim FROM %I',actor);
    EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA tokentrim FROM %I',actor);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA tokentrim REVOKE ALL ON TABLES FROM %I',actor);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA tokentrim REVOKE ALL ON FUNCTIONS FROM %I',actor);
  END LOOP;
END $$;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA tokentrim FROM PUBLIC,tokentrim_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA tokentrim REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA tokentrim REVOKE ALL ON FUNCTIONS FROM PUBLIC;
COMMIT;
