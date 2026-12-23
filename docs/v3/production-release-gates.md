# Production Release Gates

| Gate | Status | Notes |
|---|---|---|
| TypeScript lint (`tsc --noEmit`) | **PASS** | Zero errors |
| Unit tests (`src/lib/*.test.ts`) | **PASS** | Mocked/pure logic; live DB tests skipped |
| Production build (`vite build`) | **PASS** | Lazy boundaries preserved |
| Mocked Playwright suites (`express-booking`, `phase1a`–`2b`) | **PASS** | Synthetic data only |
| Real PostgreSQL integration testing (15 scenarios) | **BLOCKED** | Requires approved Option A (native PG16) or Option B (staging Supabase) |
| `admin_publish_catalogue_changes` deployed & direct `services_admin_write` restricted | **NOT APPROVED** | Proposal only; live publishing gate remains `false` |
| `create_booking_request_v2` deployed & verified | **NOT APPROVED** | Local-test executable SQL only |
| `admin_reschedule_booking` deployed & verified | **NOT APPROVED** | Remains disabled in Studio OS UI |
| `main` branch reconciliation PR | **PENDING** | Do not merge or promote before above gates pass |
