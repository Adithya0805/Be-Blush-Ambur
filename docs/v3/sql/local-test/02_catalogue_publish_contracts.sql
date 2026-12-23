-- ============================================================================
-- EXECUTABLE LOCAL-TEST CONTRACT ONLY — DO NOT PLACE IN supabase/migrations/
-- Creates durable publish-request idempotency table and executes the
-- hardened admin_publish_catalogue_changes contract.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.catalogue_publish_requests (
  request_id TEXT PRIMARY KEY,
  request_hash TEXT NOT NULL,
  actor_user_id UUID NOT NULL,
  response_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours')
);

ALTER TABLE public.catalogue_publish_requests ENABLE ROW LEVEL SECURITY;

-- See docs/v3/sql/admin_publish_catalogue_changes.proposal.sql for the full
-- CREATE OR REPLACE FUNCTION public.admin_publish_catalogue_changes(...) body.
-- Apply that file immediately after this table definition in isolated tests.
