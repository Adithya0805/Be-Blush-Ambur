# BE BLUSH 2.0 — Phase 3 Customer Acceptance Checklist

## Regular 3-Stage Express Booking
- **Required Stages**: 3 (`1. Service` -> `2. Time` -> `3. Details`), or 2 when preselected (`#slots?service=...`).
- **Required Taps (Single-Service Booking)**:
  - From `#slots`: `1` (select service) + `1` (`Choose Time`) + `1` (`Earliest Available`) + `1` (`Continue`) + `1` (`Request Appointment`) = **5 taps + 2 inputs** (`Full Name`, `Mobile`).
  - From preselected service card: `1` (`Earliest Available`) + `1` (`Continue`) + `1` (`Request Appointment`) = **3 taps + 2 inputs**.
- **Mobile Viewport Matrix**: Zero horizontal overflow verified across `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, and `1280px` in Playwright.
- **Touch Targets & Accessibility**: All interactive controls >= `44px`; `autoComplete="name"` & `inputMode="numeric"` / `autoComplete="tel-national"`; `MotionConfig reducedMotion="user"`.
- **Bilingual EN / Tamil**: All headings, errors, date chips, durations, and confirmation states verified in English and Tamil.
- **30-Second Usability Target**: Structurally supported (5 taps / 2 inputs); **live human usability timing PENDING** staging review.
