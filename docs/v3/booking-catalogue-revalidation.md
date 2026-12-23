# Express Booking Catalogue Revalidation

## Client-Side Revalidation (`src/lib/bookingCatalogueRevalidation.ts`)
Wired into `src/hooks/useBookingFlow.ts` and `src/components/booking/ExpressBookingPage.tsx`:
- Captures an acknowledged snapshot (`price`, `isOnwards`, `estimatedMinutes`, `name`, `nameTa`) when a customer selects services.
- Continuously compares `selectedServiceIds` against the latest `publishedServices`.
- Detects:
  - **Unpublished service**: clearly explained instead of silently dropping from the selection.
  - **Price change**: displays `previous → current` in English/Tamil and blocks submission until reviewed & accepted.
  - **Duration change**: displays `previous → current`, flags `requiresSlotReselection`, clears `selectedHour`, and returns the customer to slot selection (Step 2) or Step 1 if no services remain.
  - **>360-minute limit**: flagged via `exceedsOnlineLimit` without silent truncation.

## Server-Side TOCTOU Gap & Proposal
- Existing migration `012_phase3_4_idempotency_lock_order.sql` already validates published service IDs and computes authoritative `price_inr` and `estimated_minutes` from `public.services` inside the booking transaction.
- However, it does **not** yet reject a request if the catalogue price or duration changed between display and commit.
- Frontend refresh alone cannot eliminate this race.
- A reviewable proposal is documented in [create_booking_request_price_revalidation.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/create_booking_request_price_revalidation.proposal.sql). It runs **after** durable idempotency recovery so retrying an already-created booking always returns the original booking result rather than creating a second booking at a new price.

## Historical Booking Protection
Verified in migration `002_salon_booking_schema.sql`:
- `bookings.service_id` uses `ON DELETE RESTRICT`.
- `bookings` stores historical snapshots of `service_name`, `price_inr`, `price_label`, `estimated_minutes`, and `slot_count`.
- Price changes apply to future bookings only; unpublishing never cancels existing appointments.
