# BE BLUSH 2.0 — Security Review (Updated for Phase 1)

## 1. Security Posture Summary
- RLS is enabled on all application tables, including new `public.booking_idempotency` and `public.api_rate_limits` (no public policies; `service_role` / `SECURITY DEFINER` only).
- `public.supabase_realtime` excludes PII tables (`bookings`, `waitlist`, `admins`, `customers`, `booking_idempotency`, `api_rate_limits`).
- Direct `anon` / `authenticated` RPC execution is revoked on `create_booking_request`, `lookup_booking_pass`, `reschedule_booking_pass`, `cancel_booking_pass`, and `check_rate_limit`.

## 2. Phase 1 Security Controls Implemented

| ID | Component | Control Implemented | Status |
| --- | --- | --- | --- |
| **SEC-1** | `api/book-slot.ts` | HTTP POST enforcement (`405`), 16 KB body limit (`413`), strict field/type/regex validation, `Asia/Kolkata` date check, distributed rate limits (`book_slot_ip`: 15/15m, `book_slot_phone`: 8/15m -> `429`), PII-free warning logs, safe error mapping. | **Implemented** |
| **SEC-2** | `009_phase1_booking_engine_hardening.sql` & `bookingRules.ts` | Removed 15-min grace mismatch and silent `LEAST(6, ...)` truncation; rejects `<= 0` or `> 360` minutes cleanly; `create_booking_request` computes price & `slot_count` strictly from published DB `services`. | **Implemented** |
| **SEC-3** | `api/booking-pass.ts` & `009` | Revoked direct `anon`/`authenticated` access to `lookup_booking_pass`, `reschedule_booking_pass`, `cancel_booking_pass`; routed via `POST /api/booking-pass` with distributed rate limits (`booking_pass_ip`: 20/15m, `booking_pass_ref`: 8/15m) and generic `404` (`Booking pass not found or verification failed.`). | **Implemented** |
| **SEC-4** | `009` & `LiveSlotsPage.tsx` | Durable `booking_idempotency` table with `pg_advisory_xact_lock`, SHA-256 `request_hash` mismatch rejection (`409`), in-flight submit lock, and retry-safe `attemptIdempotencyRef`. | **Implemented** |

## 3. Remaining Security Considerations
- **Live DB Deployment**: Migration `009` must be applied to staging/production Supabase before deploying the updated `/api/booking-pass` and `/api/book-slot` serverless functions.
- **Realtime Owner Notification**: Admin `Today` tab subscribes to `bookings` via `subscribeAdminBookings` (`bookingService.ts:795,842`), so incoming holds appear without WhatsApp, though browser tab must be open (push/SMS/email alerts are not implemented without extra infrastructure).
