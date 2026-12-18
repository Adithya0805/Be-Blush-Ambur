# BE BLUSH 3.0 — Studio OS Acceptance Criteria

## 1. Mobile Responsiveness & Accessibility
- Zero horizontal overflow (`scrollWidth <= innerWidth`) across `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, and `1280px` for all 12 modules.
- All interactive controls >= `44x44px` touch target; mobile bottom navigation respects `env(safe-area-inset-bottom)`.
- Proper semantic landmarks (`<aside>`, `<nav>`, `<main>`), `aria-label`s, `:focus-visible` emerald rings, and `MotionConfig reducedMotion="user"` compliance.

## 2. Bilingual Tamil & English Support
- 100% of navigation items, KPI labels, status badges, filter pills, empty states, drawers, and error messages rendered cleanly in English and Tamil (`Noto Sans Tamil`, no clipped glyphs).

## 3. Performance & Bundle Isolation
- Public homepage (`/`) and Express Booking (`/#slots`) initial JS bundle sizes **must not increase** (Admin Studio OS remains strictly lazy-loaded via `React.lazy`).
- `adminCache.ts` TTL & selective invalidation preserved so Supabase free-tier read quotas remain minimal.

## 4. Booking Regression Prevention & Sync
- Zero modifications to `ExpressBookingPage`, `useBookingFlow`, `useBookingAvailability`, `/api/book-slot`, `/api/booking-pass`, or migrations `001`–`012`.
- Confirming, rejecting, completing, cancelling, blocking slots, publishing services, or updating hours/holidays in Studio OS immediately invalidates caches and reflects on public pages via `supabase_realtime` without page reload.
- `Finance and Reports` never presents estimated `price_inr` as verified collected cash/UPI payments.

## 5. Security
- Unauthenticated and non-admin authenticated users cannot access any Studio OS module, customer phone, or write action (`admins` verification + RLS + `is_studio_admin()` enforced).
- Zero `SUPABASE_SERVICE_ROLE_KEY` references in `src/`.
