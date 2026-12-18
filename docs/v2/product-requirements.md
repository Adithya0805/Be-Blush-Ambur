# BE BLUSH 2.0 — Product Requirements Document (Express Booking)

## 1. Product Vision
**Maximum simplicity for customers. Maximum operational reliability for the business.**

BE BLUSH Beauty Salon & Academy (Ambur, Tamil Nadu) serves mobile-first customers in English and Tamil with a Pay-at-Studio model and WhatsApp communication. BE BLUSH 2.0 replaces the multi-step bag/chair-first booking flow with a fast, 3-stage Express Booking experience backed by database-authoritative pricing, durations, and slot locking.

## 2. Non-Negotiable Constraints
1. Preserve all existing production data and working Admin/CRM/Onboarding features.
2. Never expose `SUPABASE_SERVICE_ROLE_KEY` or privileged credentials to the browser.
3. Database (`services`, `site_settings`, `holidays`, `blocked_slots`, `booking_slots`) is the single source of truth for prices, durations, and availability.
4. Full English and Tamil support across all Express Booking stages, errors, and confirmation states.
5. Pay at Studio (₹0 advance) remains the payment model.
6. WhatsApp is offered as an optional convenience on confirmation, not a blocking requirement to complete a booking request.

## 3. Target 3-Stage Express Booking Experience

### Stage 1: Select Service
- Immediately display owner-curated popular services (from published DB services).
- Provide instant English & Tamil search across all published services.
- Display service name (EN/TA), published price, and estimated duration.
- Support single or multiple service selection with a compact live selection summary.
- Automatically preselect a service when entering from any service card on Home/Services/Bridal.
- Make browsing the full catalogue optional; eliminate mandatory shopping-bag review screens.
- Enforce maximum supported booking duration cleanly with a clear customer message (no silent truncation).

### Stage 2: Select Time
- Quick date chips: **Today**, **Tomorrow**, and **Choose Date** (calendar picker).
- Highlight the earliest genuinely available appointment time.
- Display only valid start times where all consecutive required slots are free.
- Automatically determine eligible chair(s) (`salon` vs `bridal`) without forcing regular customers to manually pick a chair.
- Calculate required duration/slots using unified database-authoritative rules.
- Exclude holidays, blocked slots, past hours, and non-expired holds/confirmed bookings.
- Preserve selected services if availability changes; offer clear alternative times/dates and contextual Waitlist registration only when slots are unavailable.

### Stage 3: Complete Booking
- Require only **Customer Name** and **Mobile Number** (+91 Indian mobile).
- Optional notes field collapsed by default.
- Compact summary: selected services, date & time window, estimated total, estimated duration, Pay at Studio notice.
- Single primary action: **Request Appointment**.

### Booking Result & Recovery
- Display booking reference (`BB-YYMMDD-XXXX`) and actual live status (`held` / Request Received vs `confirmed`).
- Distinguish pending requests from confirmed appointments.
- Provide direct access to **My Booking** (lookup, reschedule, cancel), `.ics` calendar reminder download, and optional WhatsApp contact.
- Prevent duplicate submissions via in-flight locking and idempotency/state recovery if network response is interrupted.

## 4. Target Acceptance Criteria
- 3-stage regular booking flow with target median completion time ≤ 30 seconds.
- Zero mandatory customer account creation; zero mandatory shopping bag confirmation screen.
- No manual chair allocation for regular customers.
- Zero double bookings; zero inconsistent slot/duration calculations; zero fabricated prices/availability.
- Zero regression in Admin Dashboard, Realtime sync, or Onboarding portal.
- Passing `tsc --noEmit`, unit/integration tests, E2E customer journey tests, and production build.
