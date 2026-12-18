# Studio OS Phase 1C — Security & Export Verification

1. **Authorization & Session Isolation**:
   - Preserves Phase 1B `createAuthVerificationTracker()` epoch binding and cache invalidation on logout/account switch.
   - All `bookings`, `waitlist`, and `booking_slots` admin queries execute under verified administrator Supabase Auth sessions + RLS.
2. **CSV Export Safety (`buildAppointmentsCsv` in `appointmentRules.ts`)**:
   - Explicit administrator action only.
   - Prefix-escapes formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`) with `'`.
   - Includes UTF-8 BOM (`\uFEFF`) for Tamil text rendering.
   - **Customer phone numbers are omitted by default** (`includePhone: false`), and pass keys / internal notes are never exported.
   - Header row explicitly marks partial paginated exports (`Partial export (N of M matching rows)`) vs complete exports.
3. **Accessibility & Overlay Isolation**:
   - `AppointmentDetailDrawer`, `AppointmentRescheduleDialog`, and mobile `AppointmentFilterBar` drawer use `AdminDrawer` / `AdminDialog` with `useFocusTrap` (Tab trap, Escape close, focus restoration, `#studio-os-shell-root` `inert`).
4. **Database & Deployment Safety**:
   - Zero SQL migrations modified or executed (`001`–`012` untouched).
   - Zero `service_role` keys in browser code.
