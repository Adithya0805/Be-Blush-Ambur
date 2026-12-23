# Database Concurrency Verification (Design & Contracts)

## Lock Ordering Summary
1. **`admin_publish_catalogue_changes`**:
   - Advisory lock `catpub:<request_id>` (durable idempotency)
   - Advisory lock `beblush:services:capacity` (only when `creates > 0`, before counting rows)
   - `public.services` rows in ascending `id` order (`FOR UPDATE`)
2. **`create_booking_request_v2`**:
   - Advisory lock `idem:<idempotency_key>` (durable idempotency recovery FIRST)
   - `public.bookings` row `FOR UPDATE` on existing idempotent recovery
   - Expired holds `public.bookings` `FOR UPDATE SKIP LOCKED`
   - **Phase 2B.6 addition**: `public.services` rows in ascending `id` order (`FOR SHARE`) before aggregate, per-service snapshot, and primary-service reads so concurrent publication cannot alter rows mid-validation.
   - `UNIQUE (date, time, chair)` on `public.booking_slots` prevents double booking.
3. **`admin_reschedule_booking`** ([04_admin_reschedule_booking.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/04_admin_reschedule_booking.sql)):
   - `public.bookings` row `FOR UPDATE` FIRST
   - Target `public.booking_slots` rows locked in ascending hour order (`FOR UPDATE`)
   - Expired `held` slot reclamation + replacement inside one transaction (full rollback on any conflict).

## Live Multi-Connection Status
- **Pending** execution once user provides local `beblush_studio_test` credentials.
