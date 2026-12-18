# Studio OS Phase 2A — Security Verification

1. **Duplicate Customer Protection**: `createAdminCustomerProfile` checks `fetchAdminCustomerByPhone` first and handles PostgreSQL `23505` unique-constraint conflicts by throwing `DuplicateCustomerError`, preventing silent overwrites via `upsert`.
2. **Immutable Phone Identity on Edit**: `CustomerProfileForm` disables phone editing in `edit` mode and `updateAdminCustomerProfile` scopes `.update()` to the selected normalized phone key.
3. **Deletion Safeguards**: `CustomerDeleteDialog` displays the exact customer name & phone and clarifies that historical bookings remain preserved; no bulk deletion exists.
4. **Nested Modal Inertness**: `useFocusTrap.ts` uses `activeOverlayTrapCount` so nested modals (`CustomerProfileDrawer` → `CustomerProfileForm` / `AppointmentDetailDrawer`) keep `#studio-os-shell-root` inert until all overlays close.
5. **Database & Deployment**: Migrations `001`–`012` untouched; zero `service_role` keys in client code.
