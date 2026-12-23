# BE BLUSH 3.0 — Studio OS Phase 2B.3 Implementation Report

## Verified Baseline
- Branch: `feat/beblush-v3-studio-os`
- Starting commit: `240f06d65d51c36efc14d9927c6124565ad6f305` (fast-forwarded from `0b5645d`; prior local uncommitted draft safely preserved in `git stash` as `pre-2b3-local-wip-preserved`)
- Production baseline: `d107928` (unchanged)
- `origin/main` divergence: `000ca03` merged PR #2 prior to Phase 2B.0–2B.2 commits (`05b9090`, `4e913fd`, `240f06d`). Safe reconciliation requires a reviewed PR or non-force merge after all release blockers are closed.

## Summary of Changes
1. **SQL Proposals (Review Only, under `docs/v3/sql/`)**:
   - [admin_publish_catalogue_changes.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/admin_publish_catalogue_changes.proposal.sql): Atomic transaction-based publishing RPC with `SECURITY DEFINER`, `SET search_path = public, pg_temp`, explicit auth/admin checks, deterministic `ORDER BY id ASC FOR UPDATE` locking, compare-and-swap revision verification, strict schema validation (no silent clamping), and zero deletes.
   - [create_booking_request_price_revalidation.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/create_booking_request_price_revalidation.proposal.sql): Optional server-side expected price/duration verification executed after durable idempotency recovery.
2. **Publishing Adapter (`src/lib/cataloguePublishingService.ts`)**:
   - Live publishing gated OFF by default (`isLiveCataloguePublishingEnabled() === false`).
   - Strict schema validation, explicit changed-record DB payloads, zero legacy fallback.
   - Supports all 8 outcomes: `success`, `validation-error`, `unauthorized`, `conflict`, `rpc-unavailable`, `network-error`, `unknown-outcome`, `refresh-failed`.
3. **Conflict Resolution & Review Drawer**:
   - Added `discardCatalogueDraftItem` and `rebaseCatalogueDraftItemToCurrent` in `src/lib/catalogueDraftSession.ts` and `useCatalogueDraftWorkspace.ts`.
   - Added [ServiceReviewDrawer.tsx](file:///d:/Be-Blush-Ambur-main/src/features/studio-os/modules/services/ServiceReviewDrawer.tsx) with bilingual EN/TA field labels, 3-way conflict comparison, per-item discard/rebase, hourly slot diffs, validation errors, explicit confirmation checkbox, and disabled live publish button.
4. **Public Catalogue Synchronization (`src/lib/servicesCatalog.ts`)**:
   - Public `localStorage` cache now stores **published-only** rows (zero private draft leakage).
   - Added throttled visibility-aware refresh inside the single shared Realtime listener.
   - Fixed fallback labeling (`fromCache: true` on empty DB response).
   - Exported `refreshPublicServicesFromAuthoritativeServer()`.
   - Marked legacy `publishAdminServicesCatalog` `@deprecated` and made it throw instead of reporting live success without Supabase.
5. **Express Booking Revalidation**:
   - Added `src/lib/bookingCatalogueRevalidation.ts` and wired it into `useBookingFlow.ts` + `ExpressBookingPage.tsx`.
   - Detects unpublished services, price changes, duration changes, and >360-minute limits; forces customer review (and slot reselection on duration/visibility change); preserves durable idempotency.
6. **Tests & Documentation**:
   - Added `src/lib/cataloguePublishingService.test.ts` and `src/lib/bookingCatalogueRevalidation.test.ts` (+13 passing unit tests).
   - Created all 9 required docs under `docs/v3/`.

## Remaining Release Blockers
1. Approval, deployment, and isolated DB testing of `admin_publish_catalogue_changes` + companion removal of direct `services_admin_write` RLS policy.
2. Approval and deployment of optional `p_expected_price_inr` / `p_expected_duration_minutes` check in `create_booking_request` to eliminate the client-to-commit TOCTOU race.
3. Atomic admin appointment rescheduling RPC (`admin_reschedule_booking`).
4. Isolated local/staging PostgreSQL integration testing (currently **BLOCKED**).
5. Full branch reconciliation PR to `main` (do not merge or promote until blockers are reviewed).
