# Catalogue Publishing Contract — `admin_publish_catalogue_changes`

> **Status**: Proposal only. SQL lives in [admin_publish_catalogue_changes.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/admin_publish_catalogue_changes.proposal.sql) and is **not** placed in `supabase/migrations/` or applied to production. Live publishing remains disabled by default in `src/lib/cataloguePublishingService.ts`.

## Why the Legacy Writer Was Isolated
`publishAdminServicesCatalog` in `src/lib/servicesCatalog.ts`:
- Upserted the entire submitted catalogue list instead of explicit changed records.
- Issued a separate `DELETE` for IDs omitted from the submitted list (non-atomic and destructive).
- Previously reported `source: 'live'` success even when `getSupabaseClient()` returned `null` (now fixed to throw explicitly).
- Had no row-level locking or optimistic compare-and-swap against concurrent admin edits.
- Is marked `@deprecated` and is **never** imported or invoked by `ServicesModule`.

## Proposed Signature
```sql
public.admin_publish_catalogue_changes(
  p_request_id TEXT,
  p_changes JSONB
) RETURNS JSONB
```

Each element of `p_changes` contains:
- `kind`: `'create' | 'update' | 'unpublish'` (deletion is prohibited)
- `id`: target `public.services.id` (`^[a-zA-Z0-9_-]{2,64}$`)
- `expected`: original mutable column snapshot (plus `updated_at` when available) for `'update'` and `'unpublish'`; `null` for `'create'`
- `after`: complete validated target row matching actual `public.services` columns

## Security Model
- **Function mode**: `SECURITY DEFINER` with `SET search_path = public, pg_temp` and schema-qualified references.
- **Justification**: Required so the RPC can serve as the **sole** administrative write authority once the companion hardening removes direct `INSERT`/`UPDATE`/`DELETE` policies on `public.services` (`services_admin_write` in migration `002`).
- **Entry checks**: Rejects `auth.uid() IS NULL` and `NOT public.is_studio_admin()` with `ERRCODE = '42501'`.
- **Grants**: `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`

## Transaction & Validation Guarantees
- Single PostgreSQL transaction: any validation error, conflict, or constraint violation rolls back all mutations automatically.
- Strict server-side validation against actual `public.services` schema (no silent clamping or coercion; no invented columns).
- Category reference verified against `public.categories(id)`.
- Exact bounds enforced: `price` integer `0..500000`, `estimated_minutes` integer `5..480`, `sort_order` integer `0..10000`, `waxing_variant` in `('hot','flavour','rollon')`.
- Services over 360 minutes remain valid catalogue items (special enquiry / split booking) and are never silently shortened.
- Returns `{ request_id, affected_ids, affected_count, services }`.
