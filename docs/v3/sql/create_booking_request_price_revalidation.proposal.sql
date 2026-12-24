-- ============================================================================
-- BE BLUSH 3.0 — Studio OS (Phase 2B.4 Hardened Proposal)
-- PROPOSAL ONLY — DO NOT PLACE IN supabase/migrations/ OR APPLY TO PRODUCTION
-- ============================================================================
-- Versioned Booking Contract: public.create_booking_request_v2
--
-- Why a versioned contract (instead of breaking migration 012 in-place):
--   - Existing production clients continue calling `create_booking_request`
--     safely during a controlled canary/rollout window.
--   - New clients call `create_booking_request_v2` which REQUIRES explicit
--     customer-accepted catalogue snapshots (aggregate + per-service).
--   - Legacy `create_booking_request` is retired only after 100% client
--     rollout and verification (revoke EXECUTE, then drop in a later release).
--
-- Key Phase 2B.4 requirements satisfied:
--   1. Durable idempotency recovery runs FIRST (before reading `public.services`)
--      so retrying a committed booking after a lost response ALWAYS returns the
--      original booking even if prices/durations changed afterwards.
--   2. Missing expected price, duration, or per-service snapshot is rejected
--      for new v2 attempts (`ERRCODE = '22023'`).
--   3. Per-service accepted snapshot verification detects offsetting edits
--      (e.g. Service A +₹100, Service B -₹100) that keep aggregate totals equal.
--   4. Starting-price semantics (`is_onwards`), resource eligibility (`bridal` vs
--      `salon`), and service identity are verified inside the same transaction.
--   5. Distinct error codes:
--        - `CATALOGUE_CHANGED:` uses `ERRCODE = 'P0001'` (mapped by API to HTTP 409)
--        - Genuine PostgreSQL serialization conflicts keep `ERRCODE = '40001'`
--          so retry logic never confuses them with customer-review rejections.
--   6. Request-hash strategy:
--        SHA-256 over canonical `{ date, hour, chair, sorted serviceIds,
--        customerPhone, customerName, notes, expectedPriceInr,
--        expectedDurationMinutes, sorted expectedServices[] }`.
--        Existing idempotency keys always match their ORIGINAL attempt hash.
-- ============================================================================

-- Conceptual signature (do NOT deploy without staging verification):
/*
CREATE OR REPLACE FUNCTION public.create_booking_request_v2(
  p_date DATE,
  p_time SMALLINT,
  p_chair TEXT,
  p_slot_count SMALLINT,
  p_service_id TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_notes TEXT DEFAULT '',
  p_service_ids TEXT[] DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_request_hash TEXT DEFAULT NULL,
  p_expected_price_inr INTEGER DEFAULT NULL,
  p_expected_duration_minutes INTEGER DEFAULT NULL,
  p_expected_services JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- 0. Durable idempotency check FIRST (identical lock order to migration 012:
  --    advisory lock -> public.bookings FOR UPDATE -> return original result).

  -- 1. Require explicit accepted snapshots for NEW v2 attempts.
  IF p_expected_price_inr IS NULL
     OR p_expected_duration_minutes IS NULL
     OR p_expected_services IS NULL
     OR jsonb_typeof(p_expected_services) <> 'array' THEN
    RAISE EXCEPTION 'Expected accepted service price, duration, and snapshots are required.'
      USING ERRCODE = '22023';
  END IF;

  -- 2. Re-read authoritative published services & validate totals + per-service
  --    (id, price, is_onwards, estimated_minutes, chair eligibility).
  --    On mismatch:
  --      RAISE EXCEPTION 'CATALOGUE_CHANGED: Service details were updated.'
  --        USING ERRCODE = 'P0001';

  -- 3. Preserve all migration 012 checks (rate limiting in API, 2-hold cap,
  --    360-minute limit, operating hours, holidays, blocked slots, atomic insert).
END;
$$;
*/
