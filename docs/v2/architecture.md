# BE BLUSH 2.0 — Architecture (Updated for Phase 1)

## 1. Guiding Principles
1. **Separation of Concerns**: Keep duration math, chair eligibility, slot evaluation, and API calls in pure/service modules (`src/lib/`), not inside React UI components.
2. **Database as Source of Truth**: Both frontend (`src/lib/bookingRules.ts`) and database (`009_phase1_booking_engine_hardening.sql`) enforce strict hourly ceiling rounding (`Math.ceil(totalMinutes / 60)`) and a hard `360`-minute (`6`-slot) maximum online booking limit without silent truncation.
3. **Serverless Proxy Boundary**: Both booking creation (`/api/book-slot`) and customer pass management (`/api/booking-pass`) execute through Vercel serverless handlers using `SUPABASE_SERVICE_ROLE_KEY`, enforcing schema validation, distributed rate limiting (`public.check_rate_limit`), and durable idempotency (`public.booking_idempotency`).
4. **Reuse Over Duplication**: Phase 2 Express Booking will reuse `servicesCatalog.ts`, `studioSettings.ts`, `bookingService.ts`, `BookingConfirmationPass.tsx`, `MyBookingModal.tsx`, and `WaitlistCard.tsx`.

## 2. Phase 1 Implemented Engine & API Layer

```text
Browser (React + Vite)
  ├── src/lib/bookingRules.ts          # Strict ceiling slots, validateBookingDurationMinutes (<=360m), EN/TA guidance
  ├── src/lib/bookingService.ts        # /api/book-slot + /api/booking-pass clients, idempotencyKey generation
  └── src/components/LiveSlotsPage.tsx # In-flight guard, retry-safe attemptIdempotencyRef, duration limit UI
        │
        ├── POST /api/book-slot        # Schema validation, Asia/Kolkata date check, distributed rate limits, SHA-256 request hash
        └── POST /api/booking-pass     # Action validation, generic 404 anti-enumeration, distributed rate limits
              │
              ▼
Supabase PostgreSQL (009_phase1_booking_engine_hardening.sql)
  ├── public.booking_idempotency       # 24h durable idempotency keyed by idempotency_key + request_hash
  ├── public.api_rate_limits           # Cross-instance rate limit counters via check_rate_limit()
  ├── public.create_booking_request    # service_role only; strict ceil & 360m cap; atomic bookings + booking_slots
  └── public.lookup/reschedule/cancel_booking_pass # service_role only; historical slot_count preserved
```

## 3. Planned Phase 2 Express Booking UI Modules (Pending Approval)
- `src/hooks/useBookingFlow.ts`, `src/hooks/useBookingAvailability.ts`
- `src/components/booking/ExpressBookingPage.tsx`, `ServiceSelectionStep.tsx`, `AvailabilitySelectionStep.tsx`, `CustomerDetailsStep.tsx`, `BookingSummary.tsx`, `BookingSuccess.tsx`, `BookingErrorState.tsx`
- Route-level lazy loading in `src/App.tsx` and global `prefers-reduced-motion` support in `src/components/EditorialMotion.tsx`.
