# BE BLUSH 3.0 — Studio OS Phase 2B.5 Report

## Baseline
- Branch: `feat/beblush-v3-studio-os`
- Starting commit: `e99f7b044d4b32716076f2d9c85e7c9fefe4491f`
- `origin/main`: `000ca03` | Production baseline: `d107928` (untouched)

## Completed in Phase 2B.5
1. **Local Database Environment Assessment** ([local-database-infrastructure.md](file:///d:/Be-Blush-Ambur-main/docs/v3/local-database-infrastructure.md)): Measured `7.88 GB` RAM (`1.31 GB` free), `D:` `137.58 GB` free, no WSL/Docker/PostgreSQL/Supabase CLI. Documented lightweight Option A (native Windows PostgreSQL 16 on `D:\PostgreSQL`) vs Option B (isolated free Supabase staging project). Zero software installed without approval.
2. **Booking Recovery & Submission Race Fixes** ([useBookingFlow.ts](file:///d:/Be-Blush-Ambur-main/src/hooks/useBookingFlow.ts)):
   - Added synchronous `submittingRef` lock before any `await`.
   - Moved unresolved attempt recovery (`unresolvedAttemptRef` holding exact original payload + key in memory, zero PII in web storage) **ahead** of catalogue revalidation.
   - Kept unresolved attempts across network/timeout/unknown outcomes; cleared on success or definite business rejections.
3. **Verified Empty Catalogue & Authoritative Count Check** ([servicesCatalog.ts](file:///d:/Be-Blush-Ambur-main/src/lib/servicesCatalog.ts), [ExpressBookingPage.tsx](file:///d:/Be-Blush-Ambur-main/src/components/booking/ExpressBookingPage.tsx)):
   - `fetchAuthoritativePublishedServices()` now requests `{ count: 'exact' }` and rejects incomplete, truncated, or superseded responses.
   - Wired `usePublicServicesSyncStatus()` into `useBookingFlow` so `verified_empty` triggers `allUnpublished` review instead of silently returning `hasChanges: false`.
4. **Executable Local-Test SQL Contracts** (`docs/v3/sql/local-test/`):
   - `01_supabase_shim.sql`
   - `02_catalogue_publish_contracts.sql`
   - `03_create_booking_request_v2.sql` (complete migration-012-parity executable contract)
5. **Publishing Adapter Recovery Stages** ([cataloguePublishingService.ts](file:///d:/Be-Blush-Ambur-main/src/lib/cataloguePublishingService.ts)):
   - Every outcome retains `requestId` and distinguishes `stage: 'pre-submission' | 'rejected' | 'unknown'`.
   - Live publishing remains disabled (`false`).

## Remaining Blocker
- Real PostgreSQL integration testing for the 15 scenarios is **BLOCKED** pending approval of Option A (native PostgreSQL 16 on `D:\PostgreSQL`) or Option B (isolated Supabase staging project).
