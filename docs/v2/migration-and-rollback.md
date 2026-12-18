# BE BLUSH 2.0 — Migration 009 & Rollback Procedure

## 1. Dependencies & Deployment Order
1. **Prerequisite**: Migrations `001` through `008` must already be applied.
2. **Step 1 (Database)**: Apply `supabase/migrations/009_phase1_booking_engine_hardening.sql` via Supabase SQL Editor or `supabase db push` on staging first, then production.
   - Safe for existing data: Does not alter or delete rows in `bookings`, `booking_slots`, `customers`, `services`, `admins`, or `client_onboarding`.
   - Backwards compatibility: Historical bookings created under the 15-min grace policy can still be looked up, rescheduled (preserving `v_row.slot_count`), and cancelled.
3. **Step 2 (Application / Vercel)**: Deploy the updated frontend + `api/book-slot.ts` + `api/booking-pass.ts` immediately after Step 1. (Note: `bookingService.ts` calls `/api/booking-pass` and `create_booking_request` with `p_idempotency_key`, so `009` must be applied before deploying the frontend/API.)

## 2. Rollback Strategy (If Needed)
If an issue is discovered after deploying `009`:
1. **Revert Vercel deployment** to the previous commit (`ccec7e8`) so the frontend calls the old 9-param `create_booking_request` and direct pass RPCs.
2. **Restore DB function signatures & grants**:
   - Re-run `007_harden_booking_and_admin_rpcs.sql` (restores 9-param `create_booking_request` and `007` `reschedule_booking_pass`).
   - Re-run `008_revoke_direct_booking_rpc.sql` (restores `service_role`-only grant on `create_booking_request`).
   - Restore `anon`/`authenticated` `EXECUTE` grants on `lookup_booking_pass`, `reschedule_booking_pass`, `cancel_booking_pass`:
     ```sql
     GRANT EXECUTE ON FUNCTION public.lookup_booking_pass(TEXT, TEXT) TO anon, authenticated;
     GRANT EXECUTE ON FUNCTION public.reschedule_booking_pass(TEXT, TEXT, DATE, SMALLINT) TO anon, authenticated;
     GRANT EXECUTE ON FUNCTION public.cancel_booking_pass(TEXT, TEXT) TO anon, authenticated;
     ```
   - `booking_idempotency` and `api_rate_limits` tables are additive and can remain safely or be dropped with `DROP TABLE IF EXISTS public.booking_idempotency, public.api_rate_limits;`.
