# Production Migration Approval Plan

> **Approval Required**: Do NOT copy proposals into `supabase/migrations/` or execute against production Supabase without completing staging verification and sign-off.

## Ordered Rollout Sequence
1. **Isolated Staging Deployment**
   - Create/verify an isolated Supabase staging project (confirmed unreachable from production).
   - Apply existing migrations `001`–`012`.
   - Apply `admin_publish_catalogue_changes` + `catalogue_publish_requests` (from [admin_publish_catalogue_changes.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/admin_publish_catalogue_changes.proposal.sql)).
   - Apply companion restriction removing direct `services_admin_write` RLS policy.
   - Apply `create_booking_request_v2` (from [create_booking_request_price_revalidation.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/create_booking_request_price_revalidation.proposal.sql)).
   - Apply `admin_reschedule_booking` (from [atomic-reschedule-proposal.md](file:///d:/Be-Blush-Ambur-main/docs/v3/atomic-reschedule-proposal.md)).
2. **Required 14-Scenario Staging Verification**
   - Authorized admin, unauthorized user, anonymous user
   - Changed-record publish, rollback on later-row failure
   - Concurrent edit of same service, concurrent create of same ID, concurrent create at 350-record cap
   - Invalid JSON, stale microsecond revision, duplicate publish `request_id`
   - Historical booking preservation, v2 price/duration acknowledgement checks, durable booking idempotency recovery
3. **Controlled Production Rollout**
   - Deploy database migrations (keeping legacy `create_booking_request` active during client rollout).
   - Enable `isLiveCataloguePublishingEnabled()` via reviewed config change.
   - Switch Express Booking API to `create_booking_request_v2`.
   - Monitor errors (`409 CATALOGUE_CHANGED`, `40001`, `42501`).
   - Retire legacy `create_booking_request` only after 100% client traffic moves to v2.
4. **Rollback Plan**
   - Disable live publishing gate in frontend (`false`) immediately if anomalies occur.
   - Retain `public.services` intact (zero deletes by design).
   - Restore previous client build pointing to legacy `create_booking_request` if v2 needs rollback.
