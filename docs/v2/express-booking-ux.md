# BE BLUSH 2.0 — Express Booking UX Specification

## 1. Entry Points & Deep Links
- **Direct Booking (`/#slots`, `/#book`)**: Opens `ExpressBookingPage` at Stage 1 with `OpeningGlowIntro` and `PageTransition` decorative animations skipped.
- **Preselected Service (`/#slots?service=<id_or_name>`, Home/Bridal/Gallery/Bag)**: Automatically preselects the published service(s) and opens directly at **Stage 2 (Choose Time)**. Navigating back to Stage 1 preserves all selections.

## 2. Three-Stage Flow
1. **Stage 1 — What would you like today? (`இன்று உங்களுக்கு என்ன சேவை வேண்டும்?`)**:
   - Displays **Quick Services** (6 published regular salon services ordered by `sort_order`).
   - Instant EN/TA search, category filter chips, optional full catalog toggle, multi-service selection, easy chip removal, and explicit >360m guidance.
   - Primary CTA: **Choose Time** (`நேரத்தைத் தேர்ந்தெடுக்கவும்`).
2. **Stage 2 — When would you like to visit? (`நீங்கள் எப்போது வர விரும்புகிறீர்கள்?`)**:
   - Three primary date options: **Today**, **Tomorrow**, **Choose Date**.
   - Highlights **Earliest Available** slot at the top; compact expandable grid of valid start times in `Asia/Kolkata` (`Math.ceil(totalMinutes / 60)`).
   - Zero internal chair or slot-lock jargon; preserves selections on conflict and offers contextual **Join Waitlist** when unavailable.
   - Primary CTA: **Continue** (`தொடரவும்`).
3. **Stage 3 — Complete your request**:
   - Compact `BookingSummary` with inline Edit links for services/time and `Pay at Studio (₹0 Advance)`.
   - Only **Full Name** (`autoComplete="name"`) and **Mobile / WhatsApp Number (+91)** (`type="tel"`, `inputMode="numeric"`, `autoComplete="tel-national"`); optional notes collapsed by default.
   - Single primary CTA: **Request Appointment** (`முன்பதிவு கோரிக்கை அனுப்பவும்`) with in-flight lock and retry-safe idempotency.
4. **Booking Result (`BookingSuccess.tsx`)**:
   - Clearly distinguishes `Request received` (3-hour hold awaiting studio confirmation) from `Confirmed`.
   - Provides **Contact Salon on WhatsApp** (optional handoff, never claiming auto-send), **View My Booking**, **Add to Calendar (.ics)**, and **Return Home**.
