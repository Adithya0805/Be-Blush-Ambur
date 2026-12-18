# Studio OS Phase 1A — Admin Data Flow

## Authentication & Authorization Flow (`useAdminAuth`)
1. `supabase.auth.getSession()` + `onAuthStateChange` track the authenticated Supabase user.
2. When a user is present, `useAdminAuth` queries `supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle()`.
3. Only when both a valid session and an `admins` row exist does `isAuthorizedOwner` become `true` and `useAdminRealtime` enable data subscriptions.
4. Unauthorized signed-in users see `Administrator Access Required` with a `Sign Out & Switch Account` button; no customer booking or CRM queries run before `isAuthorizedOwner === true`.
5. Signing out invokes `clearAllAdminCaches()` (`invalidateAdminBookingCache`, `invalidateAdminSlotLocksCache`, `invalidateAdminCustomersCache`, `invalidateServicesCache`, `invalidateStudioSettingsCache`).

## Realtime & Data Freshness Flow (`useAdminRealtime`)
- **Subscriptions** (gated on `enabled = authReady && isAuthorizedOwner`):
  - `subscribeAdminTodayBookings(todayStr, ...)`
  - `subscribeAdminActiveWaitlist(...)`
  - `subscribeDateSlotLocksByChair(todayStr, ...)`
- **Data Freshness States**:
  - `refreshing`: initial fetch or manual/online refresh in flight
  - `connected`: live Supabase response received (`lastSyncedAtMs` updated)
  - `cached`: response served from local `adminCache`
  - `disconnected`: browser `navigator.onLine === false` / `offline` event
  - `error`: subscription callback reported an error (`syncError` surfaced in command bar / banner / notifications)
- **Derived Notifications**:
  - Computed from live state (sync errors, active `held` bookings, holds expiring soon, waiting waitlist entries) — zero fabricated alerts.

## Admin Mutation Flow (`useAdminActions`)
- Confirm, Reject, Complete, Cancel, Slot Block/Unblock, and Waitlist Dismiss route through existing RLS-protected Supabase RPCs/tables via `bookingService.ts`.
- Destructive actions open `ConfirmActionModal` before executing.
- Success/failure updates `decisionBanner` and triggers `realtime.manualRefresh()`.
