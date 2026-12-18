# Studio OS Phase 1B — Security & Reliability Verification

1. **Authorization Race Protection**:
   - `createAuthVerificationTracker()` binds every `.from('admins')` verification to a monotonic `epoch` and `activeUserId`.
   - Rapid account switch (`user-a` → `user-b`) or `signOut()` increments `epoch` and invalidates prior in-flight responses; verified in `src/lib/adminFoundation.test.ts`.
   - `clearAllAdminCaches()` runs on logout and identity change.
2. **Realtime Subscription Isolation**:
   - `useAdminRealtime` increments `syncEpochRef.current` on cleanup and when `enabled === false`, and resets `lastSyncedAtMs` to `null`.
   - Waitlist and slot-lock subscription errors are tracked independently in `syncErrors` and force `freshnessState = 'error'` via `deriveAggregateFreshnessState()`, preventing partial/stale data from appearing `'connected'`.
3. **Overlay Focus Trap & Inert Background**:
   - `useFocusTrap` traps Tab/Shift+Tab inside open dialogs/drawers/sheets, restores focus on close, supports `Escape`, and marks `#studio-os-shell-root` with `inert` + `aria-hidden="true"` while overlays are open (verified in Playwright `e2e/studio-os-phase1b.mocked.spec.ts`).
4. **Database & PII Boundaries**:
   - Zero schema/RPC/RLS changes in Phase 1B; migrations `001`–`012` untouched.
   - Zero `service_role` keys in client code; no customer PII stored in `localStorage`/`sessionStorage`.
