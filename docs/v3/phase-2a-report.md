# BE BLUSH 3.0 — Studio OS Phase 2A Report

- **Branch**: `feat/beblush-v3-studio-os`
- **Production Baseline**: `d107928`
- **Phase 1D Checkpoint**: `fcbba89`
- **Scope**: Phase 2A — Professional Customer CRM & Retention Workspace + Task 01 Security/Foundation Corrections (no Phase 2B, no DB migrations, no merge to `main`, no production deployment)

## 1. Task 01 Security & Foundation Corrections
1. **Private Customer & Booking PII Cache Removal (`src/lib/adminCache.ts`, `src/lib/customerService.ts`, `useAdminAuth.ts`)**:
   - Removed all `localStorage` (`beblush_admin_customers_cache_v1`) and `sessionStorage` (`beblush_admin_range_v1:*`, `beblush_admin_locks_v1:*`) persistence of customer profiles, phone numbers, notes, and booking PII.
   - Replaced with administrator-session-scoped in-memory caching bound to `adminCacheSessionEpoch` (`beginAdminCacheSession()`). Stale in-flight async writes after logout/identity change are rejected.
   - Added `clearLegacyPrivateBrowserCaches()` to actively purge legacy browser storage keys on session init, logout, and invalidation.
2. **Calendar Corrections (`useStudioCalendar.ts`, `LiveCalendarModule.tsx`, `useAdminRealtime.ts`)**:
   - Cleared `fetchedBooking` immediately before independent `fetchAdminBookingById` lookup and verified `res.id === selectedBookingId`.
   - Exposed `externalRevision` from `useAdminRealtime` so external booking updates invalidate visible calendar data.
   - Required `cal.dataReady && !cal.fromCache` for verified live availability in `CalendarDayView` and `CalendarAgendaView`.
3. **Nested Modal Focus Safety (`useFocusTrap.ts`)**:
   - Added `activeOverlayTrapCount` reference counting so nested dialogs never prematurely remove `inert` from `#studio-os-shell-root`.
4. **Atomic Rescheduling Proposal (`docs/v3/atomic-reschedule-proposal.md`)**:
   - Corrected `p_booking_id` type from `uuid` to `text`, added deterministic lock ordering (`bookings FOR UPDATE` → sorted `(date, chair, time)` slots), historical duration preservation, and rollback documentation. Unsafe rescheduling remains disabled.

## 2. Customer CRM & Retention Workspace (`src/features/studio-os/modules/customers/`)
- `CustomersModule.tsx` (lazy-loaded in `StudioOsApp.tsx`, replacing `AdminCustomersTab`).
- `useCustomers.ts`: Server-backed `.range()` pagination via `fetchAdminCustomersPage(...)` (>500 profiles supported), bounded 180-day booking history via `fetchAdminBookingsByDateRange(...)`, `epochRef` stale-response protection, and independent `fetchAdminCustomerByPhone` profile resolution.
- `CustomerHeader.tsx`, `CustomerMetrics.tsx`, `CustomerFilterBar.tsx`, `CustomerTable.tsx`, `CustomerMobileCard.tsx`, `CustomerPagination.tsx`.
- `CustomerProfileDrawer.tsx`: Identity, Appointment Overview, Beauty Passport (strictly stored completed visits, preferred chair, tags, internal notes), deterministic manual Retention Follow-Up card, chronological Visit History linking to `AppointmentDetailDrawer`, and Quick Rebook / Call / WhatsApp / Edit / Delete actions.
- `CustomerProfileForm.tsx`: Separate Create vs Edit workflows with duplicate-phone protection (`DuplicateCustomerError` → `Open Existing Profile`) and immutable phone identity in edit mode.
- `CustomerDeleteDialog.tsx`: Explicit single-profile delete confirmation preserving historical booking records.
- `customersI18n.ts`: Complete English & Tamil translations.
