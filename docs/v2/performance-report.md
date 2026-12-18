# BE BLUSH 2.0 — Phase 2 Performance Report

## 1. Bundle Comparison (Measured via `vite build`)

| Metric | Phase 1 Baseline | Phase 2 After Code-Splitting | Change |
| --- | --- | --- | --- |
| **Initial Main JS (`dist/assets/index-*.js`)** | `1,052.56 kB` | `767.09 kB` | **-285.47 kB (-27.1%)** |
| **Initial Main JS (Gzip)** | `288.63 kB` | `222.68 kB` | **-65.95 kB (-22.8%)** |
| **Express Booking Chunk** | Bundled eagerly in `index` | `84.35 kB` (`19.53 kB` gzip) | Lazy-loaded on `#slots`/`#book` |
| **Public Subpages (`About`, `Services`, `Bridal`, `Academy`, `Contact`, `Gallery`)** | Bundled eagerly in `index` | Separate lazy chunks (`16.41 kB` – `45.28 kB` raw) | Loaded on demand |
| **Modals (`BookingBagSheet`, `LookDetailModal`)** | Bundled eagerly in `index` | `13.77 kB` / `8.45 kB` lazy chunks | Loaded only when opened/populated |

## 2. Optimisations Applied
- Route-level `React.lazy` + `Suspense` for all non-home routes (`AboutPage`, `ServicesPage`, `BridalPage`, `AcademyPage`, `ContactPage`, `GalleryHub`, `ExpressBookingPage`, `AdminDashboard`, `ClientRequirementsPortal`, `AdminReviewPortal`).
- Conditional lazy loading for `BookingBagSheet` (hidden on `#slots`) and `LookDetailModal`.
- Skipped `OpeningGlowIntro` and `PageTransition` motion wrapper on `#slots` / `#book`.
- Global `MotionConfig reducedMotion="user"` respected across the app.
- Removed dead `BookingModal.tsx` (278 lines).
