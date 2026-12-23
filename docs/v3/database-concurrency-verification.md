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

## Live Multi-Connection Status — **VERIFIED PASS (6/6)**
Executed via [run-local-pg-concurrency.ps1](file:///d:/Be-Blush-Ambur-main/scripts/run-local-pg-concurrency.ps1) on `PostgreSQL 19.0` (`127.0.0.1:55432 / beblush_studio_test`, UTF8):
- `TEST-06` Concurrent service editing: **PASS** (`wins=1 conflicts=1`)
- `TEST-07` Concurrent duplicate ID creation: **PASS** (`wins=1 dbCount=1`)
- `TEST-08` Concurrent 350-record capacity enforcement: **PASS** (`wins=1 total=350`)
- `TEST-09` Atomic publish rollback: **PASS** (`exit=3 svcCount=0 idemCount=0`)
- `TEST-15` Concurrent slot conflict protection: **PASS** (`wins=1 slotRows=1`)
- `TEST-16` Concurrent publish vs Booking V2: **PASS** (`publishExit=0 bookingOutcome=REJECTED`)
