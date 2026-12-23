-- ============================================================================
-- BE BLUSH 3.0 — Studio OS (Phase 2B.3)
-- PROPOSAL ONLY — DO NOT PLACE IN supabase/migrations/ OR APPLY TO PRODUCTION
-- ============================================================================
-- Purpose: Extend public.create_booking_request (migration 012) with optional
--          expected total price and expected total duration checks so the
--          booking transaction itself guarantees a customer never silently
--          books at a higher price or longer duration published concurrently
--          between step review and submission.
--
-- Existing migration 012 already:
--   - Validates published service IDs
--   - Computes authoritative price_inr & estimated_minutes from public.services
--   - Enforces chair eligibility, 360-minute cap, operating hours & holidays
--   - Serializes durable idempotency via pg_advisory_xact_lock + bookings row lock
--
-- What this proposal adds (separate approval required):
--   - New optional parameters:
--       p_expected_price_inr INTEGER DEFAULT NULL
--       p_expected_duration_minutes INTEGER DEFAULT NULL
--   - Order of checks:
--       1. Durable idempotency check FIRST (so a retry of an ALREADY-CREATED
--          booking returns the original booking result even if service price
--          changed afterwards!).
--       2. Strict service lookup & authoritative totals calculation.
--       3. If p_expected_price_inr IS NOT NULL AND v_total_price <> p_expected_price_inr
--          -> RAISE EXCEPTION 'CATALOGUE_CHANGED: Service price has been updated.'
--             USING ERRCODE = '40001';
--       4. If p_expected_duration_minutes IS NOT NULL AND v_total_minutes <> p_expected_duration_minutes
--          -> RAISE EXCEPTION 'CATALOGUE_CHANGED: Service duration has been updated.'
--             USING ERRCODE = '40001';
--       5. Note: api/book-slot.ts must ALSO include expected price/duration in
--          requestHash ONLY for new attempts (or keep requestHash scoped to the
--          original attempt so retries match reliably), and map ERRCODE 40001 /
--          'CATALOGUE_CHANGED:' to HTTP 409 Conflict with structured metadata.
--
-- IMPORTANT:
--   Frontend refresh/revalidation alone CANNOT eliminate the TOCTOU race
--   between catalogue validation and booking commit. Only enforcing this
--   inside the PostgreSQL transaction eliminates the race.
-- ============================================================================

-- Conceptual diff inside public.create_booking_request(...) after step 3:
/*
  IF p_expected_price_inr IS NOT NULL AND v_total_price <> p_expected_price_inr THEN
    RAISE EXCEPTION 'CATALOGUE_CHANGED: Service price was updated from ₹% to ₹%. Please review before booking.',
      p_expected_price_inr, v_total_price
      USING ERRCODE = '40001';
  END IF;

  IF p_expected_duration_minutes IS NOT NULL AND v_total_minutes <> p_expected_duration_minutes THEN
    RAISE EXCEPTION 'CATALOGUE_CHANGED: Service duration was updated from % min to % min. Please review before booking.',
      p_expected_duration_minutes, v_total_minutes
      USING ERRCODE = '40001';
  END IF;
*/
