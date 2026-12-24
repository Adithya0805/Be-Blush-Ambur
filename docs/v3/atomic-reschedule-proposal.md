# Proposed Atomic Administrator Reschedule RPC (Future Migration)

> **Status**: Design proposal only. No SQL migration was created or executed in Phase 1D or Phase 2A. Unsafe client-side `rescheduleAdminBooking` entry points remain disabled in Studio OS UI until this RPC is approved and deployed.

## Problem with Current Client-Side `rescheduleAdminBooking`
`rescheduleAdminBooking` in `src/lib/bookingService.ts` issues separate `DELETE` and `INSERT` calls on `booking_slots` followed by an `UPDATE` on `bookings`. If a concurrent booking claims the target slot or the network drops mid-operation, the original slots may already be deleted.

## Proposed PostgreSQL Function: `admin_reschedule_booking`
- **Signature**: `admin_reschedule_booking(p_booking_id text, p_new_date text, p_new_time integer, p_new_chair text default null)`
  - Uses `text` for `p_booking_id` and `p_new_date` to match `public.bookings.id` (`TEXT PRIMARY KEY`) and `public.bookings.date` (`TEXT` `YYYY-MM-DD`).
- **Authorization**: `SECURITY DEFINER`, `SET search_path = public`, `REVOKE ALL FROM PUBLIC, anon`, `GRANT EXECUTE TO authenticated`, with explicit `IF NOT public.is_studio_admin() THEN RAISE EXCEPTION 'Unauthorized'; END IF;` at function entry.
- **Deterministic Lock Ordering & Transaction Safety**:
  1. **Lock booking row first**: `SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;`
  2. **Status & expiry validation**: Verify `v_booking.status IN ('held', 'confirmed')` and if `'held'`, verify `v_booking.expires_at IS NULL OR v_booking.expires_at > NOW()`.
  3. **Historical duration & resource eligibility**: Preserve `v_booking.slot_count` and `v_booking.estimated_minutes` from the stored booking record; validate `COALESCE(p_new_chair, v_booking.chair)` against the service's published chair eligibility (`salon` vs `bridal`).
  4. **Operating hours & holiday validation (Asia/Kolkata)**: Read `site_settings` + `holidays`, verify `p_new_date` is not a holiday for the target chair, verify `p_new_time .. p_new_time + v_booking.slot_count - 1` fits within chair hours, and verify target start timestamp in `Asia/Kolkata` is in the future.
  5. **Deterministic slot-lock ordering**: Sort all involved `(date, chair, time)` keys (both old and target slots) in ascending lexicographical order before checking/locking `booking_slots` and `blocked_slots` `FOR UPDATE` to prevent deadlocks between concurrent reschedules or public bookings.
  6. **Conflict detection & expired-hold reclamation**: Reject if any target slot is `blocked`, `confirmed`, or actively `held` by a different `booking_id`. Reclaim expired `held` locks on target slots only inside the same transaction.
  7. **Atomic replacement**: `DELETE FROM public.booking_slots WHERE booking_id = p_booking_id;`, `INSERT INTO public.booking_slots (...)` for the full consecutive range (`UNIQUE (date, time, chair)`), and `UPDATE public.bookings SET date = p_new_date, time = p_new_time, chair = v_chair, slot_key = ..., slot_keys = ..., start_epoch_ms = ... WHERE id = p_booking_id;`.
  8. **Automatic rollback**: Any exception (`unique_violation`, conflict, unauthorized, invalid hours) rolls back the entire PostgreSQL transaction atomically so original slots are never lost.
