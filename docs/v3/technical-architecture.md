# BE BLUSH 3.0 — Studio OS Technical Architecture

## 1. Proposed Frontend Module Structure

```text
src/
├── components/
│   ├── AdminDashboard.tsx                 # Thin lazy-loaded entry & auth gate wrapper
│   └── admin/
│       ├── StudioOsShell.tsx              # Desktop sidebar + mobile bottom nav + top bar + Notification bell
│       ├── ui/                            # Reusable Luxury SaaS primitives
│       │   ├── AdminCard.tsx              # Standard white/emerald card & KPI card
│       │   ├── AdminDrawer.tsx            # Desktop slide-over / mobile bottom sheet
│       │   ├── AdminStatusBadge.tsx       # Held/Confirmed/Completed/Rejected/Expired pills
│       │   ├── AdminFilterBar.tsx         # Search + pill filters
│       │   └── DataFreshnessBadge.tsx     # Live / Cached / Reconnecting indicator
│       ├── modules/
│       │   ├── BusinessOverviewModule.tsx # Overview KPIs + Urgent Holds + Today strip
│       │   ├── AppointmentsModule.tsx     # Command Centre (search, filters, inline actions)
│       │   ├── LiveCalendarModule.tsx     # Refactored AdminCalendarTab
│       │   ├── WaitlistModule.tsx         # Dedicated multi-service waitlist queue
│       │   ├── CustomersModule.tsx        # Refactored AdminCustomersTab + CRM drawer
│       │   ├── ServicesModule.tsx         # Refactored AdminServicesTab
│       │   ├── BridalStudioModule.tsx     # Dedicated bridal/venue view
│       │   ├── FinanceReportsModule.tsx   # Refactored AdminReportsTab
│       │   ├── WebsiteContentModule.tsx   # Offers + Gallery manager (split from Settings)
│       │   ├── StudioSettingsModule.tsx   # Hours + Phone/WhatsApp + Holidays (split from Settings)
│       │   ├── NotificationCentreDrawer.tsx
│       │   └── SecurityModule.tsx         # Owner session, admins check, cache & sign-out
│       ├── ConfirmActionModal.tsx         # Reused
│       └── WalkInBookingModal.tsx         # Reused
├── hooks/
│   ├── useAdminAuth.ts                    # Supabase Auth session + admins table check
│   ├── useAdminRealtime.ts                # Persistent Today bookings, waitlist, locks, freshness state
│   └── useAdminActions.ts                 # Confirm/Reject/Complete/Cancel/Block + cache invalidation
```

## 2. State Boundaries, Caching & Query Invalidation
- **`useAdminAuth()`**: Owns `user`, `isAuthorizedOwner`, `authReady`, `authError`, `signIn`, `signOut`. Non-admin authenticated users see `Owner Access Restricted` and never mount operational hooks.
- **`useAdminRealtime()`**: Replaces 5 imperative `*ReloadSignal` integers. Subscribes to `booking_slots` (`subscribeAdminTodayBookings`), `waitlist`, and `today` slot locks, tracking `lastSyncedAt` and `syncFromCache` for `DataFreshnessBadge`.
- **`useAdminActions()`**: Executes atomic RPCs (`confirmBookingSlot`, `rejectBookingSlot`, `createAdminWalkInBooking`, `completeBooking`, `cancelAndReleaseBooking`, `toggleStudioHourBlock`), invalidates `adminCache.ts` (`invalidateAdminBookingCache`, `invalidateAdminSlotLocksCache`, `invalidateAdminCustomersCache`), and emits a shared `lastMutationTimestamp` so open modules refresh automatically.

## 3. Database Schema & Migration Impact (Phase 0: Zero Migrations Authorised)
- **Zero DB migrations required for Phase 1–2 of Studio OS**: All 12 modules reuse existing tables (`bookings`, `booking_slots`, `blocked_slots`, `holidays`, `services`, `categories`, `site_settings`, `offers`, `gallery`, `waitlist`, `customers`, `admins`) and existing RPCs (`admin_confirm_booking`, `admin_reject_booking`, `admin_create_walkin_booking`, `create_waitlist_request`).
- **Optional Future Enhancement (Requires Separate Approval)**: Adding an `admin_audit_logs` table or a `collected_amount_inr` / `payment_status` column if the studio later wants to record actual cash/UPI receipts separately from estimated service prices. Until then, `Finance and Reports` strictly reports **Estimated Booking Value**.

## 4. Security & Performance Rules
- **Chunk Isolation**: `AdminDashboard` (`StudioOsShell` + modules) remains `React.lazy`-loaded in `App.tsx`, adding **0 bytes** to the public homepage or Express Booking initial bundle.
- **Authorization**: Every write continues to pass through Supabase Auth JWT + RLS `is_studio_admin()` / `SECURITY DEFINER` RPC checks.
- **Font Loading**: Load `Inter` cleanly via Google Fonts with `display=swap` (or scoped/preconnected) without blocking public First Contentful Paint.
