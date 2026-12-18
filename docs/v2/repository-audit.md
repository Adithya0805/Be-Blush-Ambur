# BE BLUSH 2.0 — Phase 0 Repository Audit

- **Audit Date**: 2026-12-18
- **Base Commit**: `ccec7e8` (`main`)
- **Development Branch**: `feat/beblush-v2-express-booking`
- **Scope**: Full codebase, SQL migrations (`001`–`008`), Vercel API (`api/book-slot.ts`), tests, build output, UX/mobile/accessibility/performance posture.

---

## 1. Critical Findings

| ID | Severity | Location | Finding | Impact |
| --- | --- | --- | --- | --- |
| **AUD-C1** | **Critical** | `src/lib/bookingRules.ts:7,126-130` vs `supabase/migrations/007_harden_booking_and_admin_rpcs.sql:133-137` | **Duration-to-slot mismatch**: Frontend `calculateRequiredSlots()` subtracts `GRACE_MINUTES_PER_SLOT = 15` (`Math.ceil((estimatedMinutes - 15) / 60)`), returning `1` slot for 75 min and `2` slots for 135 min. Database `create_booking_request` (and `reschedule_booking_pass`) uses strict ceiling (`ceil(v_total_minutes / 60.0)`) returning `2` and `3` slots, and raises `Slot count cannot be smaller than required service duration (% slots).` | Customers selecting 75m or 135m services/combos get valid-looking slots in the UI that fail on submit. |
| **AUD-C2** | **Critical** | `src/lib/bookingRules.ts:8,129` & `supabase/migrations/007_harden_booking_and_admin_rpcs.sql:133,137` | **Silent duration truncation above 360 min**: Both frontend (`Math.min(MAX_CONSECUTIVE_SLOTS, ...)`) and DB (`LEAST(6, ...)`) cap `slot_count` at `6` hours (360 min) without rejecting oversized multi-service selections. | A customer selecting >6 hours of services gets a 6-hour booking silently, causing studio schedule overruns. |
| **AUD-C3** | **Critical** | `api/book-slot.ts:12-44` | **Unprotected public booking proxy**: `api/book-slot.ts` uses `SUPABASE_SERVICE_ROLE_KEY` to invoke `create_booking_request` with zero rate limiting, zero IP throttling, zero origin/CSRF check, and zero schema validation (Turnstile was removed in `6979484`). | Automated scripts can spam bookings (up to 2 holds per arbitrary phone number) and exhaust studio slots. |

---

## 2. High Findings

| ID | Severity | Location | Finding | Impact |
| --- | --- | --- | --- | --- |
| **AUD-H1** | **High** | `src/components/LiveSlotsPage.tsx` (1,808 lines) | **Monolithic booking page**: Combines chair/tab state, bridal option DB mapping (`BRIDAL_OPTION_DB_SERVICE_MAP`), bag resolution, availability math, form validation, waitlist, and My Booking modal in a single 1,808-line component. | High cognitive load, fragile edits, difficult testing, and tight coupling between business rules and presentation. |
| **AUD-H2** | **High** | `src/App.tsx`, `src/components/HomePage.tsx`, `src/components/pages/ServicesPage.tsx`, `src/components/menu/BookingBagSheet.tsx` | **Multi-hop / bag-mandatory UX**: Public service discovery routes through an e-commerce-style `BookingBagSheet` before reaching `LiveSlotsPage`, and `LiveSlotsPage` forces manual chair selection (`Studio` vs `Special Events & Bridal`) and two-button exit (`Reserve & Send on WhatsApp` + `Chat Directly on WhatsApp`). | Adds unnecessary steps and decision friction for mobile customers on 4G. |
| **AUD-H3** | **High** | `dist/assets/index-*.js` (1,049.49 kB / 287.61 kB gzip) | **Oversized main JS bundle**: `vite build` warns on chunks > 500 kB (`index-CyhUAE1G.js` is 1,049.49 kB). Only `AdminDashboard`, `ClientRequirementsPortal`, and `AdminReviewPortal` are lazy-loaded in `src/App.tsx`. Public pages (`HomePage`, `LiveSlotsPage`, `ServicesPage`, `BridalPage`, `AcademyPage`, `GalleryHub`, `ContactPage`, `AboutPage`) and `motion` animations are bundled eagerly. | Slower initial parse/load on mobile 4G devices. |
| **AUD-H4** | **High** | `src/lib/bookingService.ts` & `supabase/migrations/007_harden_booking_and_admin_rpcs.sql` | **Unthrottled pass lookup/reschedule/cancel**: `lookup_booking_pass`, `reschedule_booking_pass`, and `cancel_booking_pass` are `SECURITY DEFINER` RPCs callable by `anon` with `reference_code` (`BB-YYMMDD-XXXX`, 65,536 hex combinations per date) + `phone`, with no server-side rate limiting. | Potential brute-force enumeration if a phone number is known. |

---

## 3. Medium Findings

| ID | Severity | Location | Finding | Impact |
| --- | --- | --- | --- | --- |
| **AUD-M1** | **Medium** | `src/components/EditorialMotion.tsx`, `src/components/LiveSlotsPage.tsx` | **Incomplete reduced-motion support**: `prefers-reduced-motion` is only checked in `src/components/OpeningGlowIntro.tsx:44`. `EditorialMotion.tsx` and `motion/react` transitions across public/booking pages do not disable motion when reduced motion is requested. | Accessibility gap for motion-sensitive users. |
| **AUD-M2** | **Medium** | `index.html:73-76` | **Render-blocking Google Fonts**: Four font families (`Cormorant Garamond`, `Noto Sans Tamil`, `Playfair Display`, `Plus Jakarta Sans`) are loaded via a single `<link rel="stylesheet">` without font-subsetting or non-blocking optimization. | Delays First Contentful Paint on slow 4G networks, especially with Tamil glyphs. |
| **AUD-M3** | **Medium** | `src/components/LiveSlotsPage.tsx` | **Bridal service ID mapping fragility**: `BRIDAL_OPTION_DB_SERVICE_MAP` maps UI bridal options to hardcoded DB service IDs; if an admin unpublishes or renames a mapped service, booking fails with `"Selected service is unknown or unpublished."` (observed in user screenshot). | Silent mismatch between UI bridal cards and published DB services. |
| **AUD-M4** | **Medium** | `src/lib/bookingService.ts` (1,244 lines) | **Large client service module**: Mixes public booking queries, pass management, waitlist, admin slot blocking, and Realtime subscriptions in a 1,244-line file. | Harder to maintain and tree-shake. |

---

## 4. Low Findings

| ID | Severity | Location | Finding | Impact |
| --- | --- | --- | --- | --- |
| **AUD-L1** | **Low** | `src/components/BookingModal.tsx` (278 lines) | **Unused legacy component**: `BookingModal.tsx` is not imported anywhere in `src/` (`AdminDashboard` uses `WalkInBookingModal`; `LiveSlotsPage` uses `MyBookingModal`). | Dead code clutter. |
| **AUD-L2** | **Low** | `vite.config.ts:57` | **Vite deprecation warning**: Uses `__dirname` (`vite.config.ts:57:40`) instead of `import.meta.dirname`, triggering Vite 8 native config warning on every `dev` and `build`. | Console noise during dev/CI builds. |

---

## 5. Existing Functionality Inventory

### Public Routes & Pages (`src/App.tsx`)
- **Home (`HomePage.tsx`, `HomeUpperSections.tsx`, `HomeLowerSections.tsx`)**: Hero, editorial split, 4-pillar grid, rate preview, academy spotlight, promo banner, reviews.
- **Services (`ServicesPage.tsx`, `SalonRateCard.tsx`, `BookingBagSheet.tsx`, `SmartDiscoveryViews.tsx`)**: Full EN/TA menu, category tabs, search, bag drawer.
- **Bridal (`BridalPage.tsx`)**: Bridal tiers, saree pre-pleating/draping, inquiry/booking handoff.
- **Academy (`AcademyPage.tsx`)**: Beauty academy courses & WhatsApp inquiry.
- **Gallery (`GalleryHub.tsx`, `LookDetailModal.tsx`)**: Published gallery looks from Supabase `gallery` table.
- **About & Contact (`AboutPage.tsx`, `ContactPage.tsx`, `StudioMapCard.tsx`)**: Studio info, operating hours, upcoming holidays, map, direct WhatsApp/call.
- **Booking (`LiveSlotsPage.tsx` + `src/components/booking/*`)**: Studio/Bridal slot picker, bag/service summary, customer form, `BookingConfirmationPass`, `MyBookingModal` (lookup/reschedule/cancel), `WaitlistCard`, `QuotaFallbackNotice`.

### Admin Dashboard (`src/components/AdminDashboard.tsx` + `src/components/admin/*`)
- **Auth**: Supabase Auth email/password login gated by `admins` table (`is_studio_admin()`).
- **Today (`AdminTodayTab.tsx`)**: New held requests first, atomic `admin_confirm_booking` / `admin_reject_booking`, complete, WhatsApp follow-up, `ConfirmActionModal`.
- **Calendar (`AdminCalendarTab.tsx`, `WalkInBookingModal.tsx`)**: Day/week view, walk-ins (`admin_create_walkin_booking`), reschedule, block/unblock hours, holidays.
- **Services (`AdminServicesTab.tsx`)**: CRUD, publish/hide, sort order, price, duration, bilingual EN/TA fields.
- **Settings & Content (`AdminSettingsTab.tsx`)**: Offers, gallery upload (with `imageCompression.ts` < 200 KB), phone, hours, holidays.
- **Customers (`AdminCustomersTab.tsx`)**: Customer profiles (`customers` table), search, visit history, total spent, notes, WhatsApp/Call.
- **Reports (`AdminReportsTab.tsx`, `reportsRules.ts`)**: Date-bounded totals, chair split, top services, peak hours, CSV export (formula-injection escaped), WhatsApp summary.

### Database & API (`supabase/migrations/001`–`008`, `api/book-slot.ts`)
- **12 tables** across migrations `001`–`005` (`client_onboarding`, `services`, `categories`, `bookings`, `booking_slots`, `holidays`, `blocked_slots`, `site_settings`, `offers`, `gallery`, `waitlist`, `admins`, plus `customers` in `005`).
- **RLS**: Enabled on all tables; `supabase_realtime` excludes PII tables (`bookings`, `waitlist`, `admins`, `customers`).
- **Onboarding Portal (`src/onboarding/*`)**: Preserved standalone feature (`ClientRequirementsPortal.tsx`, `AdminReviewPortal.tsx`).
