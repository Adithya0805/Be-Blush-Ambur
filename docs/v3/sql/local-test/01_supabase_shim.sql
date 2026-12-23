-- ============================================================================
-- ISOLATED LOCAL POSTGRESQL TEST SHIM ONLY (NEVER RUN ON SUPABASE/PRODUCTION)
-- Provides minimal Supabase-compatible auth schema, roles, and helpers so
-- migrations 001-012 and Phase 2B.5 local-test contracts can be executed on
-- native PostgreSQL 16 (e.g. D:\PostgreSQL) without Docker Desktop.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE SCHEMA IF NOT EXISTS storage;

-- Bridge pgcrypto digest() into extensions schema for Supabase compatibility
CREATE OR REPLACE FUNCTION extensions.digest(data BYTEA, type TEXT)
RETURNS BYTEA
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT public.digest(data, type);
$$;

CREATE TABLE IF NOT EXISTS auth.users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL
);

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::UUID;
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
