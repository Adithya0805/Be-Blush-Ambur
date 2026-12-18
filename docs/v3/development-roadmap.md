# BE BLUSH 3.0 — Studio OS Development Roadmap

- **Phase 0 (Current)**: Architecture audit, Luxury SaaS design system, 12-module IA, screen specs, technical architecture, acceptance criteria (`docs/v3/*`). **No UI or DB changes.**
- **Phase 1 — Studio OS Shell, Design System & Core Operations** *(Awaiting Approval)*:
  - Build `useAdminAuth`, `useAdminRealtime`, `useAdminActions`, and `ui/` primitives (`AdminCard`, `AdminDrawer`, `AdminStatusBadge`, `DataFreshnessBadge`).
  - Implement `StudioOsShell` (desktop sidebar + mobile bottom nav + "More" drawer + top bar + `NotificationCentreDrawer`).
  - Implement `BusinessOverviewModule`, `AppointmentsModule`, and `LiveCalendarModule` (preserving `WalkInBookingModal` & `ConfirmActionModal`).
- **Phase 2 — Specialized Operations & Content Split** *(Awaiting Phase 1)*:
  - Implement `WaitlistModule` (multi-service `service_ids` aware), `BridalStudioModule`, `CustomersModule`, `ServicesModule`, `FinanceReportsModule`.
  - Split `AdminSettingsTab` into `WebsiteContentModule` (Offers + Gallery) and `StudioSettingsModule` (Hours, Phone/WhatsApp, Holidays), plus `SecurityModule`.
- **Phase 3 — Bilingual QA, Mobile Matrix & Regression Verification** *(Awaiting Phase 2)*:
  - Full EN + Tamil audit, `320px`–`1280px` Playwright responsive verification, zero-regression Express Booking check, and bundle-size verification.
