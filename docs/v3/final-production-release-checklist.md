# Final Production Release Checklist

- [x] TypeScript lint (`tsc --noEmit`) passing
- [x] Unit test suite passing (`99 total / 93 pass / 0 fail / 6 skipped`)
- [x] Production Vite build passing
- [x] Full mocked Playwright regression suite passing (`23 passed / 15 skipped / 0 failed`)
- [x] Executable local-test SQL contracts complete (`01` shim, `02` publish table, `03` booking v2 with `FOR SHARE`, `04` atomic reschedule)
- [x] Live catalogue publishing & admin rescheduling remain disabled in UI
- [x] Run 15+ real PostgreSQL integration & concurrency tests in isolated `beblush_studio_test` (16/16 PASS on PostgreSQL 19.0 @ `127.0.0.1:55432`)
- [ ] Run full hosted-platform test on isolated Supabase staging (Auth + PostgREST + Realtime)
- [ ] Approve & deploy `admin_publish_catalogue_changes` + remove direct `services_admin_write` RLS
- [ ] Approve & deploy `create_booking_request_v2` (controlled rollout + legacy retirement)
- [ ] Approve & deploy `admin_reschedule_booking`
- [ ] Reconcile `feat/beblush-v3-studio-os` with `origin/main` (`000ca03`) via reviewed PR
