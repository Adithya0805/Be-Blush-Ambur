# Database Integration Test Report

## Status: **BLOCKED**
No isolated PostgreSQL or Supabase staging environment is currently installed or configured on this host (`7.88 GB` total / `1.31 GB` free RAM; no WSL, Docker, `psql`, or `supabase` CLI).

No mocked test is substituted for real PostgreSQL transaction verification.

## Executable Local-Test Scripts Prepared (Ready Once Approved)
- [01_supabase_shim.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/01_supabase_shim.sql)
- [02_catalogue_publish_contracts.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/02_catalogue_publish_contracts.sql)
- [03_create_booking_request_v2.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/03_create_booking_request_v2.sql)

## Pending 15 Real-DB Scenarios
1. Authorized administrator publication
2. Anonymous rejection (`42501`)
3. Unauthorized authenticated-user rejection (`42501`)
4. Invalid JSON / missing / null field rejection (`22023`)
5. Stale microsecond revision rejection (`40001`)
6. Concurrent edits to the same service
7. Concurrent creation of the same service ID
8. Concurrent creation at the 350-record capacity limit (`beblush:services:capacity` lock)
9. Transaction rollback after later-record failure
10. Durable publish-request idempotency (`catalogue_publish_requests`)
11. Historical appointment preservation (`ON DELETE RESTRICT` + snapshot columns)
12. Booking v2 acknowledgement validation (`CATALOGUE_CHANGED:` with `P0001`)
13. Lost-response booking recovery (idempotency runs before `public.services`)
14. Atomic administrator rescheduling (`admin_reschedule_booking`)
15. Concurrent slot conflict handling (`UNIQUE (date, time, chair)`)
