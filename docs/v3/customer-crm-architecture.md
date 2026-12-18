# Studio OS Phase 2A — Customer CRM Architecture

- **Lazy Module Entry**: `src/features/studio-os/modules/customers/CustomersModule.tsx`
- **Service Layer (`src/lib/customerService.ts`)**:
  - `fetchAdminCustomersPage`: PostgREST `.select('*', { count: 'exact' }).range(from, to)` with deterministic `phone` tie-breaker.
  - `fetchAdminCustomerByPhone`: Single-profile lookup by normalized 10-digit Indian phone.
  - `createAdminCustomerProfile`: Explicit duplicate check + `.insert(...)` throwing `DuplicateCustomerError` on conflict (never silently overwrites via upsert).
  - `updateAdminCustomerProfile`: `.update(...)` scoped to immutable 10-digit phone ID.
  - `deleteAdminCustomerProfile`: Single-profile removal (bookings remain intact).
- **Hook (`useCustomers.ts`)**: Combines paginated saved profiles with bounded 180-day booking history, applies `epochRef` stale guards, and resolves `selectedCustomer` independently of current page.
- **Shared Integrations**: Reuses `WalkInBookingModal` for quick rebooking and `AppointmentDetailDrawer` for viewing any historical appointment.
