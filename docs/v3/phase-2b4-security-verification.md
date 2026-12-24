# Phase 2B.4 Security Verification

| Control | Status | Evidence |
|---|---|---|
| Verified empty catalogue cannot restore defaults | Verified | `ensurePublicServicesListener()` writes `verifiedEmpty: true` with `[]`; `useHiddenServiceIds()` derives hidden IDs from published list |
| Legacy public cache unpublished row scrubbing | Verified | `readCachedAllServices()` filters unpublished rows and rewrites persistent cache immediately |
| No stale out-of-order public catalogue overwrite | Verified | Monotonic `publicFetchTicket` counter in `src/lib/servicesCatalog.ts` |
| Authoritative pre-submission booking check | Verified (client) | `useBookingFlow.submitBooking()` calls `fetchAuthoritativePublishedServices()` for every new attempt |
| Missing snapshot never treated as accepted | Verified (unit) | `revalidateBookingSelectionAgainstCatalogue` flags `missing-snapshot` |
| Durable booking idempotency recovery preserved | Verified | Recovery attempts bypass the new-attempt catalogue block and reuse the original idempotency key |
| Hardened SQL publishing proposal | Verified (proposal) | Strict key-existence + NULL-safe types, `beblush:services:capacity` advisory lock, microsecond `revision_token`, `catalogue_publish_requests` idempotency table |
| Hardened versioned booking SQL proposal | Verified (proposal) | `create_booking_request_v2` requires per-service accepted snapshots, checks idempotency first, uses `P0001` (`CATALOGUE_CHANGED:`) distinct from `40001` |
| Post-publish persisted-field verification | Verified (unit) | `cataloguePublishingService.ts` returns `reconciliation-required` if any persisted field differs from approved payload |
| Live publishing remains disabled | Verified | `isLiveCataloguePublishingEnabled() === false` |
| No production schema/data mutations | Verified | All SQL remains in `docs/v3/sql/`; `supabase/migrations/` untouched |
| Direct DB integration tests | **BLOCKED** | No `psql`, `postgres`, `supabase`, or `docker` available on host |
