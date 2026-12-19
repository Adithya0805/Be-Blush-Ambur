# Studio OS Phase 2B.1 — Safe Draft Management

Baseline: 05b9090. Development-only checkpoint. Phase 2B is not complete.

## Changes
- Added verified read-only catalogue fetch with exact record count, bounded complete snapshot and raw numeric/category/ID validation. No automatic seed, no default fallback, no public cache mutation.
- Admin Services now stages create/edit/reorder/visibility changes in a session-bound in-memory base/current/draft workspace. A refresh preserves local changes and updates the fresh server snapshot. Clean drafts rebase to the latest snapshot; explicit discard resets to latest verified snapshot.
- Unpublishing is a draft change, not deletion. Seed and live publish controls are removed/disabled. Legacy draft buffers are not imported or erased because they have no trusted base; a notice is shown.
- Administrator session changes/authorization failures clear the workspace. Late refreshes cannot repopulate another session's workspace.
- Added change/conflict review and actual published versus proposed counters. Edits are clearly marked draft-only. Session drafts do not survive page reload/logout. Existing legacy editor layout remains until 2B.2.
- Removed automatic service seeding on Studio OS login; unrelated existing studio settings initialization remains unchanged.

## Verification status
Four new unit-test definitions cover staged edits, rebase/discard, missing or duplicate IDs, and session isolation. Existing Phase 2B.0 pure planner checks passed previously. Full repository lint/build/unit/E2E suites and actual browser screenshots have not been run here. Mock catalogue endpoints must return exact Content-Range counts for verified snapshot loading; update fixtures in 2B.4. No live database operations or production deployments performed.

## Remaining work
- 2B.2: premium ServicesModule UI, richer validation, accessible overlays, localization of conflict details and complete preview.
- 2B.3: safe transactional changed-record publishing contract (separately approved database change if required), public catalogue synchronization, booking revalidation. The old service-layer publishing function remains in repository and must not be reintroduced into the new UI.
- 2B.4: full regression tests, preview review, performance evidence. Atomic admin rescheduling is still a release blocker. Do not merge to main or promote production.
