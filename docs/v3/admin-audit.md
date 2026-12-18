# BE BLUSH 3.0 — Studio OS Admin Architecture Audit

- **Audit Date**: 2026-12-18
- **Baseline Commit**: `d107928` (reconciled `main` and branched `feat/beblush-v3-studio-os`)
- **Scope**: `src/components/AdminDashboard.tsx`, `src/components/admin/*`, `src/lib/adminCache.ts`, `src/lib/bookingService.ts`, `src/lib/customerService.ts`, `src/lib/servicesCatalog.ts`, `src/lib/studioSettings.ts`, `src/lib/galleryService.ts`, `src/lib/reportsRules.ts`.

---

## 1. File Inventory & Size Audit

| File | Lines | Current Role | Audit Finding |
| --- | --- | --- | --- |
| `src/components/admin/AdminServicesTab.tsx` | 1,214 | Service CRUD, draft buffer, reorder, publish | Oversized; mixes table/card list, search/filter, modal form, and diff/publish bar. |
| `src/components/admin/AdminSettingsTab.tsx` | 1,192 | Hours, holidays, offers, gallery upload, contact | Conflates Studio Settings with Website Content Manager (offers + gallery). |
| `src/components/AdminDashboard.tsx` | 1,092 | Auth shell, Today subscriptions, modals, nav, 6 tabs | God-component; uses 5 integer `*ReloadSignal` props to imperatively refresh tabs. |
| `src/components/admin/AdminCalendarTab.tsx` | 910 | Month grid, day schedule, hour blocks, reschedule | Combines calendar grid, slot blocking, and rescheduling modal in one file. |
| `src/components/admin/AdminCustomersTab.tsx` | 893 | Customer directory, CRM notes/tags, visit history | Mixes range fetching, aggregation, list, and detail editing. |
| `src/components/admin/AdminTodayTab.tsx` | 824 | Pending holds, Today schedule, waitlist, quick blocks | Mixes 4 operational jobs (Overview, Appointments, Waitlist, Slot Blocks). |
| `src/components/admin/adminI18n.ts` | 653 | EN/TA copy for 6 tabs | Needs modularization as modules expand to 12. |
| `src/components/admin/AdminReportsTab.tsx` | 606 | Date-bounded totals, chair split, CSV export | Labels estimated booking value cleanly; lacks payment vs estimate distinction. |
| `src/components/admin/WalkInBookingModal.tsx` | 542 | Desk walk-in & waitlist conversion modal | Solid reusable flow; can be wrapped in a shared Drawer/Modal primitive. |
| `src/components/admin/ConfirmActionModal.tsx` | 100 | Destructive action confirmation | Reusable primitive. |

---

## 2. Architecture, State & Security Findings

### Reusable Functionality (Preserve & Reuse)
- **Auth & Role Check**: `AdminDashboard.tsx:175-219` checks `supabase.auth.getSession()` + `admins` table (`isAuthorizedOwner`).
- **Atomic Admin RPCs**: `confirmBookingSlot()` (`admin_confirm_booking`), `rejectBookingSlot()` (`admin_reject_booking`), `createAdminWalkInBooking()` (`admin_create_walkin_booking`).
- **Caching (`adminCache.ts`)**: Date-range booking & slot-lock TTL cache with selective invalidation (`invalidateAdminBookingCache`, `invalidateAdminSlotLocksCache`).
- **Reports & CRM Pure Rules**: `reportsRules.ts` (CSV formula-injection escaping, WhatsApp summary) and `customerDirectoryRules.ts` (phone normalization, spend/visit aggregation).
- **Image Compression**: `imageCompression.ts` (< 200 KB gallery uploads).

### Bottlenecks & Technical Debt
1. **Imperative Reload Signals**: `AdminDashboard.tsx:128-133` passes `calendarReloadSignal`, `servicesReloadSignal`, etc., instead of shared cache invalidation events / hooks.
2. **Mixed Concerns in `Today` & `Settings`**: `Waitlist` is buried inside `Today`; `Offers` and `Gallery` are buried inside `Settings`; no dedicated `Bridal Studio`, `Business Overview`, `Notification Centre`, or `Security` views.
3. **Desktop Navigation Ceiling**: Current horizontal 6-tab bar does not scale cleanly to 12 operational modules; needs a desktop collapsible sidebar + mobile bottom navigation + "More" drawer.
4. **Live Notification Reliability**: `subscribeAdminTodayBookings` listens to `booking_slots` (zero PII) + 20s poll, which works only while the `Today` tab state is mounted in `AdminDashboard`; moving subscriptions into a persistent `useAdminRealtime()` hook enables a top-bar **Notification Centre** across all 12 modules.
5. **Typography**: `index.html` loads `Cormorant Garamond`, `Playfair Display`, `Plus Jakarta Sans`, and `Noto Sans Tamil`. `Inter` should be loaded for Studio OS UI clarity without adding render-blocking weight to the customer homepage.
