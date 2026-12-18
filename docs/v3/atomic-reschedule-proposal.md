# Proposed Atomic Administrator Reschedule RPC (Future Migration)

> **Status**: Design proposal only. No SQL migration was created or executed in Phase 1D. Unsafe client-side `rescheduleAdminBooking` entry points are disabled in Studio OS UI until this RPC is approved and deployed.

## Problem with Current Client-Side `rescheduleAdminBooking`
`rescheduleAdminBooking` in `src/lib/bookingService.ts` issues separate `DELETE` and `INSERT` calls on `booking_slots` followed by an `UPDATE` on `bookings`. If a concurrent booking claims the target slot or network drops mid-operation, the original slots may already be deleted.

## Proposed PostgreSQL Function: `admin_reschedule_booking`
- **Signature**: `admin_reschedule_booking(p_booking_id uuid, p_new_date date, p_new_time integer, p_new_chair text default null)`
- **Authorization**: `SECURITY DEFINER`, `REVOKE ALL FROM PUBLIC, anon`, `GRANT EXECUTE TO authenticated`, with explicit `IF NOT public.is_studio_admin() THEN RAISE EXCEPTION 'Unauthorized'; END IF;` at function entry.
- **Transaction & Row Locking**:
  1. `SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;`
  2. Verify `v_booking.status IN ('held', 'confirmed')` (reject completed/cancelled/rejected or expired holds).
  3. Validate `p_new_chair` eligibility against published service rules and `site_settings` operating hours + `holidays`.
  4. Validate `p_new_date` + `p_new_time` in `Asia/Kolkata` (reject past IST slots).
  5. Lock/check target `booking_slots` & `blocked_slots` for `p_new_time .. p_new_time + v_booking.slot_count - 1` (excluding `booking_id = p_booking_id`). Reclaim expired `held` locks if any.
  6. `DELETE FROM public.booking_slots WHERE booking_id = p_booking_id;`
  7. `INSERT INTO public.booking_slots (...)` for the full consecutive range (protected by `UNIQUE (date, time, chair)`).
  8. `UPDATE public.bookings SET date = p_new_date, time = p_new_time, chair = v_chair, slot_key = ..., slot_keys = ..., start_epoch_ms = ... WHERE id = p_booking_id;`
  9. Any exception rolls back the entire transaction atomically so original slots are never lost.
