# BE BLUSH 3.0 — Studio OS Phase 2B.4 Report

## Baseline
- Branch: `feat/beblush-v3-studio-os`
- Starting commit: `d33f68c511188c82fc275722b4d22f19780db2aa`
- `origin/main`: `000ca037c6c92d03d66dd7bb5f77dfddc80e15fb` (common ancestor `6378c4c`, `origin/main` 1 ahead, feature branch 6 ahead before this commit)
- Production baseline: `d107928` (unchanged)

## Implemented & Verified in Phase 2B.4
1. **Public Catalogue Empty-State & Cache Hardening** (`src/lib/servicesCatalog.ts`)
   - Verified empty Supabase responses remain `verified_empty` (`[]`) and never restore `DEFAULT_CATALOG_SERVICES`.
   - Added monotonic `publicFetchTicket` and `inFlightPublicRefresh` coalescing.
   - `readCachedAllServices()` scrubs unpublished rows from legacy browser caches immediately.
   - `useHiddenServiceIds()` derives hidden IDs from `ALL_MENU_SERVICES` missing from the published list.
   - Added `fetchAuthoritativePublishedServices()` for pre-submission booking checks.
2. **Authoritative Pre-Submission Booking Revalidation & Idempotency** (`src/lib/bookingCatalogueRevalidation.ts`, `src/hooks/useBookingFlow.ts`, `src/components/booking/ExpressBookingPage.tsx`)
   - Fresh authoritative catalogue fetch before every NEW booking attempt.
   - Detects `missing-snapshot`, `resource-changed`, `price-changed`, `duration-changed`, `unpublished`, `allUnpublished`, and `exceedsOnlineLimit`.
   - Captures acknowledgement snapshots immediately on selection in `toggleService`.
   - Recovery of an unresolved existing idempotent attempt bypasses the new-attempt catalogue block and preserves the original idempotency key.
3. **Hardened SQL Proposals** (`docs/v3/sql/`)
   - `admin_publish_catalogue_changes.proposal.sql`: strict key-existence & NULL-safe validation, `beblush:services:capacity` advisory lock, microsecond-precision `revision_token`, and durable `catalogue_publish_requests` idempotency.
   - `create_booking_request_price_revalidation.proposal.sql`: versioned `create_booking_request_v2` requiring per-service accepted snapshots, idempotency recovery first, and `P0001` (`CATALOGUE_CHANGED:`) distinct from `40001`.
4. **Publishing Adapter Verification** (`src/lib/cataloguePublishingService.ts`)
   - Verifies `request_id`, `affected_count`, exact `affected_ids`, AND every persisted field on re-fetched records (`reconciliation-required` on mismatch, `refresh-failed` on callback error).
   - Live publishing remains disabled (`false`).
5. **ServicesModule Refinement & Review Reset** (`ServiceReviewDrawer.tsx`, `servicesRules.ts`, `ServicesModule.tsx`)
   - Automatic confirmation checkbox reset when reviewed payload changes.
   - Added authoritative resource eligibility (`all | salon | bridal`) and duration bucket (`all | ≤30 | 31–90 | 91–360 | >360`) filters using pure `isBridalServiceSelection` extracted to `src/lib/bookingRules.ts`.
6. **Tests & Screenshots**
   - `98 unit tests | 92 pass | 0 fail | 6 skipped`.
   - Added `e2e/studio-os-phase2b.mocked.spec.ts` with EN/TA, desktop/mobile viewport matrix (`320`–`1440px`), and screenshots under `docs/v3/screenshots/phase-2b/`.

## Remaining Blockers & Follow-Ups
- Real PostgreSQL integration testing for all 14 concurrency/authorization scenarios is **BLOCKED** (no local DB tooling).
- Production release requires separate approval/deployment of `admin_publish_catalogue_changes`, `create_booking_request_v2`, `admin_reschedule_booking`, and removal of direct `services_admin_write` RLS.
- Express Booking Playwright race-scenario matrix (`docs/v3/screenshots/phase-2b/14–16`) remains a recommended follow-up before production rollout.
- Do not merge to `main` or promote to production until blockers are resolved.
