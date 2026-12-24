# Catalogue Concurrency Rules

## Deterministic Lock Ordering
In [admin_publish_catalogue_changes.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/admin_publish_catalogue_changes.proposal.sql):
1. Pre-pass validates JSON structure, forbids duplicate IDs inside the request, forbids unsupported kinds (e.g., `delete`), and collects all existing target IDs.
2. All affected existing rows in `public.services` are locked in ascending lexicographical `id` order (`ORDER BY s.id ASC FOR UPDATE`) before any mutation runs. This prevents deadlocks between concurrent admin publish transactions.
3. Mutations are applied in ascending `id` order.

## Compare-and-Swap Verification
- After acquiring locks, each `'update'` or `'unpublish'` entry re-reads the locked row and compares:
  - `updated_at` revision (when supplied in `expected`), and
  - every mutable column (`IS DISTINCT FROM`).
- Any mismatch raises `ERRCODE = '40001'` (`CONFLICT: Concurrent modification detected`), rolling back the entire transaction.

## New-Service Creation Protection
- Protected by the `PRIMARY KEY (id)` uniqueness constraint on `public.services`.
- Concurrent creation of the same ID triggers `unique_violation`, translated to `ERRCODE = '40001'` (`CONFLICT: Service ID already exists`).

## Unrelated Changes & Partial Failure
- Only explicitly changed service records are touched; unrelated concurrent admin changes are never overwritten.
- Any single validation or conflict failure rolls back every mutation in the request — partial publication is impossible.

## Companion Write-Bypass Note
Migration `002_salon_booking_schema.sql` currently defines `services_admin_write` (`FOR ALL TO authenticated USING (public.is_studio_admin())`). Until that policy is removed/restricted in an approved migration, authenticated admins could theoretically bypass the RPC via direct REST calls.
