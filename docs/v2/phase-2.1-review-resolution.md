# BE BLUSH 2.0 — Phase 2.1 Independent Review Resolution Report

- **Date**: 2026-12-18
- **Branch**: `feat/beblush-v2-express-booking`
- **Reviewed Commit**: `a9c3aa1`
- **Phase 1 Checkpoint**: `f8782d1`

---

## Resolution Matrix

### P0-01 — Customer Booking Status (`subscribeBookingPass`)
- **Severity**: P0 (Release Blocker)
- **Root Cause**: `subscribeBookingPass()` in `src/lib/bookingService.ts` performed only a single one-shot `lookupGuestBookingPass()` call with no polling or live refresh.
- **Affected Files**: `src/lib/bookingService.ts`, `api/booking-pass.ts`
- **Implemented Correction**: Implemented visibility-aware polling (15s base interval while `held`), exponential backoff on errors (up to 60s), immediate refresh on `visibilitychange`, terminal-status stop (`confirmed`, `rejected`, `completed`, `cancelled`, or expired `held`), clean unmount cleanup, and a dedicated `action: 'status'` bucket (`60` hits / 15m) in `api/booking-pass.ts`.
- **Test Evidence**: `tsc --noEmit` + `npm.cmd test` + `api/booking-pass` handler test pass. Live owner-confirmation-to-customer polling awaits isolated staging DB.
- **Final Status**: **IMPLEMENTED (Live DB verification BLOCKED without staging DB)**

### P0-02 — Admin Notification Reliability
- **Severity**: P0 (Release Blocker)
- **Root Cause**: `subscribeAdminBookings` and `subscribeAdminTodayBookings` subscribed to `table: 'bookings'`, which is excluded from `supabase_realtime` to protect PII.
- **Affected Files**: `src/lib/bookingService.ts`
- **Implemented Correction**: Switched admin subscriptions to listen to `table: 'booking_slots'` (in `supabase_realtime`, zero PII), added `SUBSCRIBED` reconnect refresh, `visibilitychange` refresh, and a bounded 20s visibility-aware fallback poll. WhatsApp handoff remains prominent on `BookingSuccess.tsx`.
- **Test Evidence**: `tsc --noEmit` + `vite build` pass; live admin-to-customer sync awaits isolated staging DB.
- **Final Status**: **IMPLEMENTED (Live DB verification BLOCKED without staging DB)**

### P0-03 — Rate-Limit Failure Handling
- **Severity**: P0 (Release Blocker)
- **Root Cause**: `api/book-slot.ts` and `api/booking-pass.ts` checked `if (!ipLimitErr && ipLimit && ipLimit.allowed === false)`, failing open if `check_rate_limit` RPC errored, and stored raw IP/phone/ref strings in `api_rate_limits`.
- **Affected Files**: `api/book-slot.ts`, `api/booking-pass.ts`, `supabase/migrations/010_phase2_1_review_fixes.sql`
- **Implemented Correction**: Implemented fail-closed `503` responses whenever `check_rate_limit` errors or returns empty; hashed rate-limit keys with SHA-256 (`hashRateLimitKey`); preferred trusted headers (`x-vercel-forwarded-for`, `x-real-ip`, `x-forwarded-for`); added opportunistic expired-row cleanup in `check_rate_limit()`; kept logs PII-free.
- **Test Evidence**: `phase21Review.test.ts` proves `api/book-slot` and `api/booking-pass` return `503` when rate-limit RPC is unreachable.
- **Final Status**: **RESOLVED (Unit/Handler Verified; Live DB `check_rate_limit` BLOCKED without staging DB)**

### P0-04 — Restore Bridal & Venue Bookings
- **Severity**: P0 (Release Blocker)
- **Root Cause**: Express Booking omitted the Studio vs Venue / Home Visit selector and Venue Address field for bridal/event packages.
- **Affected Files**: `src/hooks/useBookingFlow.ts`, `src/components/booking/CustomerDetailsStep.tsx`, `src/components/booking/ExpressBookingPage.tsx`
- **Implemented Correction**: Added conditional `eventPlace` (`studio` | `venue`) and `eventAddress` validation/UI shown ONLY when `isBridalSelection` is true, preserving regular salon customers' minimal 2-field form.
- **Test Evidence**: `express-booking.mocked.spec.ts` verifies bridal venue flow (`/#slots?service=mk-hd` -> `Venue / Home Visit` -> address -> `p_chair: 'bridal'`).
- **Final Status**: **RESOLVED (Mocked E2E Verified; Live DB BLOCKED without staging DB)**

### P0-05 — Resource Allocation
- **Severity**: P0 (Release Blocker)
- **Root Cause**: `useBookingAvailability.ts` allowed regular services to fall back to `bridal` chair, and `create_booking_request` did not enforce service-to-chair eligibility server-side.
- **Affected Files**: `src/lib/bookingRules.ts`, `src/hooks/useBookingAvailability.ts`, `supabase/migrations/010_phase2_1_review_fixes.sql`, `api/book-slot.ts`
- **Implemented Correction**: Defined `getEligibleChairsForSelection(isBridalSelection)` (`salon` for regular, `bridal` for bridal/events) and enforced matching chair rules server-side in `010` `create_booking_request`.
- **Test Evidence**: `phase21Review.test.ts` verifies `getEligibleChairsForSelection(false) -> ['salon']` and `(true) -> ['bridal']`. Live SQL runtime rejection awaits staging DB.
- **Final Status**: **IMPLEMENTED (Unit Verified; Live SQL BLOCKED without staging DB)**

### P1-01 — Durable Booking Recovery
- **Severity**: P1
- **Root Cause**: `attemptIdempotencyRef` was lost on page refresh/remount, and `009` returned cached `response_json` rather than current booking status.
- **Affected Files**: `src/hooks/useBookingFlow.ts`, `supabase/migrations/010_phase2_1_review_fixes.sql`
- **Implemented Correction**: Persisted non-PII `{ signatureHash, key, createdAtMs }` in `sessionStorage` (`beblush_express_idem_v2`, zero PII stored) and updated `010` `create_booking_request` to return the fresh live `bookings` row on idempotency hit.
- **Test Evidence**: `express-booking.mocked.spec.ts` proves retry reuses the exact same `p_idempotency_key`.
- **Final Status**: **IMPLEMENTED (Mocked E2E Verified; Live SQL BLOCKED without staging DB)**

### P1-02 — Expired Bookings
- **Severity**: P1
- **Root Cause**: `reschedule_booking_pass` and `cancel_booking_pass` did not explicitly reject expired `held` bookings before checking status/cutoff.
- **Affected Files**: `supabase/migrations/010_phase2_1_review_fixes.sql`, `api/booking-pass.ts`
- **Implemented Correction**: Updated `reschedule_booking_pass`, `cancel_booking_pass`, and `admin_confirm_booking` in `010` to release slots, mark expired holds `cancelled`, and raise a clear rejection error.
- **Test Evidence**: `npm.cmd test` + `api/booking-pass` safe error mapping. Live SQL runtime verification awaits staging DB.
- **Final Status**: **IMPLEMENTED (Live SQL BLOCKED without staging DB)**

### P1-03 — IST (`Asia/Kolkata`) & Availability
- **Severity**: P1
- **Root Cause**: `formatLocalDate()` and `computeSlotStartEpochMs()` in `bookingRules.ts` used browser-local timezone instead of `Asia/Kolkata`.
- **Affected Files**: `src/lib/bookingRules.ts`, `src/lib/bookingService.ts`
- **Implemented Correction**: Standardized `Asia/Kolkata` (`+05:30`) in `formatLocalDate`, `getTodayDateString`, and `computeSlotStartEpochMs`; added Realtime `SUBSCRIBED` reconnect refresh, `visibilitychange` refresh, and channel error surfacing in `subscribeDateSlotLocksByChair`.
- **Test Evidence**: `phase21Review.test.ts` verifies UTC-evening (`18:30Z`) resolves to next IST day and `computeSlotStartEpochMs` matches `+05:30`.
- **Final Status**: **RESOLVED**

### P1-04 — Multi-Service Waitlist
- **Severity**: P1
- **Root Cause**: `createWaitlistRequest` and `waitlist` table only stored a single `service_id`, discarding multi-service selections.
- **Affected Files**: `supabase/migrations/010_phase2_1_review_fixes.sql`, `src/lib/bookingService.ts`, `src/components/booking/WaitlistCard.tsx`, `src/components/booking/ExpressBookingPage.tsx`
- **Implemented Correction**: Added `service_ids TEXT[]` to `waitlist` and backward-compatible `create_waitlist_request` in `010`; updated `ExpressBookingPage` & `WaitlistCard` to pass full `serviceIds`, combined `serviceName`, `totalPriceLabel`, `totalMinutes`, and `requiredSlots`.
- **Test Evidence**: `tsc --noEmit` + `vite build`. Live SQL waitlist insert awaits staging DB.
- **Final Status**: **IMPLEMENTED (Live SQL BLOCKED without staging DB)**

### P2 — Customer Experience Corrections
- **Severity**: P2
- **Implemented Corrections**:
  - `ServiceSelectionStep.tsx`: Quick Services strictly filters `!isBridalServiceSelection(...)` without padding bridal services; added explicit empty-catalogue fallback UI.
  - `bookingRules.ts` + `useBookingFlow.ts`: Added `localizeBookingErrorMessage()` for EN/TA server errors.
  - Preserved service selections on recoverable errors and pricing qualifiers (`starting from` / `onwards`).
- **Final Status**: **RESOLVED**
