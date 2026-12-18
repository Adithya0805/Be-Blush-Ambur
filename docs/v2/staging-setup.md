# BE BLUSH 2.0 — Phase 3.1 Isolated Staging Setup & Blockers

## 1. Environment Audit (Observed)
- **Host**: Windows (`7.9 GB` total RAM).
- **Local Tooling**: `docker`, `supabase` CLI, and `psql` are **not installed** on this machine.
- **Environment Files**: `.env.local` contains only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (pointing to the production project). `SUPABASE_SERVICE_ROLE_KEY`, `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`, `TEST_NON_ADMIN_EMAIL`, `TEST_NON_ADMIN_PASSWORD`, and `TEST_008_LIVE` are not configured.
- **Result**: An isolated staging or local Supabase database **could not be established** in this workspace without creating paid/external infrastructure or risking production data. All destructive/live database tests were therefore halted and marked **BLOCKED**.

## 2. Exact Setup Instructions for Staging Verification
1. Create a **free-tier staging Supabase project** (`be-blush-ambur-staging`), separate from production.
2. Apply migrations `001` through `011` in exact order (`001_phase1_requirements.sql` ... `011_phase3_tx_cleanup_and_compat.sql`) via Supabase SQL Editor or `supabase db push`.
3. Create two Supabase Auth users in the staging project:
   - **Admin user** (`TEST_ADMIN_EMAIL`): insert its `auth.users.id` into `public.admins`.
   - **Non-admin user** (`TEST_NON_ADMIN_EMAIL`): do **not** add to `public.admins`.
4. Copy `.env.test.example` to `.env.test.local` (gitignored, never commit) and populate with staging values:
   - `STAGING_SUPABASE_REF=<staging_project_ref>` (fail-fast guard in `src/lib/stagingEnv.ts` aborts if this matches production `.env.local`!)
   - `VITE_SUPABASE_URL=<staging_url>`
   - `VITE_SUPABASE_ANON_KEY=<staging_anon_key>`
   - `SUPABASE_SERVICE_ROLE_KEY=<staging_service_role_key>` (server/test only)
   - `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`, `TEST_NON_ADMIN_EMAIL`, `TEST_NON_ADMIN_PASSWORD`, `TEST_008_LIVE=true`
5. For Vercel Preview deployments, bind `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel **Preview** scope exclusively to the **staging** project.
6. Execute:
   - `npm.cmd run test:staging` (runs `supabaseRlsIntegration.test.ts`, `migration007Live.test.ts`, `staging011Live.test.ts` against `.env.test.local`)
   - `npm.cmd run test:e2e:staging` (runs `playwright.staging.config.ts` on isolated port `3100` with `reuseExistingServer: false`)
