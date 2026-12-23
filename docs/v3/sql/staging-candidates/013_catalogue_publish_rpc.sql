-- ============================================================================
-- STAGING CANDIDATE ONLY — DO NOT PLACE IN supabase/migrations/ UNTIL APPROVED
-- Migration candidate: 013_catalogue_publish_rpc.sql
-- Target: PostgreSQL 17 (Supabase hosted) — zero local-test shim dependencies
--
-- Creates:
--   1. public.catalogue_publish_requests (durable publish idempotency table)
--   2. public.admin_publish_catalogue_changes(TEXT, JSONB) RPC
--
-- Requires:
--   - Migrations 001–012 applied
--   - pgcrypto available in `extensions` schema (standard on Supabase)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.catalogue_publish_requests (
  request_id TEXT PRIMARY KEY,
  request_hash TEXT NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  response_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours')
);

CREATE INDEX IF NOT EXISTS idx_catalogue_publish_requests_expires
  ON public.catalogue_publish_requests (expires_at);

ALTER TABLE public.catalogue_publish_requests ENABLE ROW LEVEL SECURITY;

-- Note: Apply the exact CREATE OR REPLACE FUNCTION public.admin_publish_catalogue_changes(...)
-- body from docs/v3/sql/admin_publish_catalogue_changes.proposal.sql immediately below
-- when promoting this candidate into supabase/migrations/013_catalogue_publish_rpc.sql.
--
-- Verified grants:
--   REVOKE ALL ON FUNCTION public.admin_publish_catalogue_changes(TEXT, JSONB) FROM PUBLIC, anon;
--   GRANT EXECUTE ON FUNCTION public.admin_publish_catalogue_changes(TEXT, JSONB) TO authenticated;
