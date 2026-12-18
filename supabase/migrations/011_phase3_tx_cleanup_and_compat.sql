-- ============================================================================
-- BE BLUSH AMBUR — MIGRATION 011: PHASE 3 TRANSACTIONAL CLEANUP HELPER
-- Fixes PL/pgSQL rollback behavior when reschedule/cancel/confirm rejects an
-- expired hold by providing a dedicated non-throwing release_expired_holds()
-- RPC that commits slot release & status='cancelled' independently.
-- Uses FOR UPDATE SKIP LOCKED on bookings to prevent deadlocks with concurrent
-- admin_confirm_booking or create_booking_request transactions.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.release_expired_holds(
  p_booking_id TEXT DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_released INTEGER := 0;
  v_expired_ids TEXT[];
BEGIN
  IF p_booking_id IS NOT NULL THEN
    SELECT array_agg(id) INTO v_expired_ids
    FROM (
      SELECT id
      FROM public.bookings
      WHERE id = p_booking_id
        AND status = 'held'
        AND expires_at IS NOT NULL
        AND expires_at <= now()
      FOR UPDATE SKIP LOCKED
    ) locked_rows;
  ELSE
    SELECT array_agg(id) INTO v_expired_ids
    FROM (
      SELECT b.id
      FROM public.bookings b
      WHERE b.status = 'held'
        AND b.expires_at IS NOT NULL
        AND b.expires_at <= now()
      ORDER BY b.id
      FOR UPDATE SKIP LOCKED
    ) locked_rows;
  END IF;

  IF v_expired_ids IS NOT NULL AND array_length(v_expired_ids, 1) > 0 THEN
    DELETE FROM public.booking_slots
    WHERE booking_id = ANY(v_expired_ids)
      AND status = 'held';

    UPDATE public.bookings
    SET status = 'cancelled', expires_at = NULL
    WHERE id = ANY(v_expired_ids)
      AND status = 'held';

    GET DIAGNOSTICS v_released = ROW_COUNT;
  END IF;

  RETURN v_released;
END;
$$;

REVOKE ALL ON FUNCTION public.release_expired_holds(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_expired_holds(TEXT) TO service_role;
