# BE BLUSH 2.0 — Phase 1 Report

- **Date**: 2026-12-18
- **Branch**: `feat/beblush-v2-express-booking`
- **Status**: **CONDITIONAL** (All Phase 1 code, migration `009`, API hardening, and unit/schema/build checks are complete and passing; live DB integration tests and Playwright E2E remain **BLOCKED** pending an isolated staging Supabase project with migration `009` applied and test credentials).

## Summary of Changes
1. **Duration Unification**: Removed `GRACE_MINUTES_PER_SLOT = 15` from `src/lib/bookingRules.ts`; standardized strict `Math.ceil(estimatedMinutes / 60)` across `bookingRules.ts`, `bookingService.ts`, `LiveSlotsPage.tsx`, `BookingBagSheet.tsx`, and `009_phase1_booking_engine_hardening.sql`. Added explicit `360`-minute (`6`-hour) rejection with EN/TA customer guidance (no silent truncation).
2. **Migration `009`**: Added `public.booking_idempotency`, `public.api_rate_limits`, `public.check_rate_limit()`, dropped legacy `create_booking_request` overloads, enforced strict duration/360m cap & idempotency in `create_booking_request`, preserved historical `slot_count` in `reschedule_booking_pass`, and revoked direct `anon`/`authenticated` access to `lookup_booking_pass`, `reschedule_booking_pass`, and `cancel_booking_pass`.
3. **API Security & Idempotency**: Hardened `api/book-slot.ts` (method, 16 KB limit, schema/date/hour/phone/service validation, distributed IP+phone rate limits, SHA-256 request hash + durable idempotency, PII-safe logs) and created `api/booking-pass.ts` (anti-enumeration generic `404`, distributed IP+ref rate limits). Wired both in `vite.config.ts` dev middleware.
4. **Realtime & Owner Notification**: Verified `supabase_realtime` excludes PII tables (`bookings`, `waitlist`, `admins`, `customers`, `booking_idempotency`, `api_rate_limits`) and `AdminTodayTab` receives live holds via `subscribeAdminBookings` even without WhatsApp.
