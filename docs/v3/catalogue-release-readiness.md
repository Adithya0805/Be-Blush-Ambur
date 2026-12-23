# Catalogue Release Readiness Assessment

## Branch Reconciliation State
- `feat/beblush-v3-studio-os` starting commit: `d33f68c511188c82fc275722b4d22f19780db2aa`
- `origin/main` commit: `000ca037c6c92d03d66dd7bb5f77dfddc80e15fb`
- Common ancestor: `6378c4cd3efafe349c85c7addd71d9f6d903ca72`
- Divergence (`origin/main...HEAD`): `main` is **1** commit ahead (PR #2 merge commit), feature branch is **6** commits ahead prior to Phase 2B.4 commit.
- Production baseline: `d107928` (unchanged).

## Development Completion vs Production Release
- **Development Complete (Draft-Only Mode)**: Public empty-state hardening, cache scrubbing, authoritative pre-submission booking revalidation, idempotency separation, resource/duration filters, bilingual review drawer with confirmation reset, post-publish persisted-field verification, hardened SQL proposals, unit tests, and mocked Playwright coverage.
- **Production Release Blockers (MUST complete before enabling live publishing or merging to `main`)**:
  1. Provision isolated PostgreSQL / Supabase staging environment and execute all 14 database integration test scenarios.
  2. Approve & deploy `admin_publish_catalogue_changes` + `catalogue_publish_requests` + companion removal of direct `services_admin_write` RLS policy.
  3. Approve & deploy `create_booking_request_v2` (and execute controlled rollout/retirement of legacy `create_booking_request`).
  4. Approve & deploy atomic `admin_reschedule_booking` RPC.
  5. Reconcile `feat/beblush-v3-studio-os` with `origin/main` via a reviewed PR (no force-push).
