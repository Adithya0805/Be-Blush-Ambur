# BE BLUSH Beauty Salon & Academy — Phase 1 Client Requirements Collection System

Multi-tenant Salon & Academy Management SaaS — **Phase 1 Client Discovery & Requirements Collection Portal** for pilot tenant **BE BLUSH Beauty Salon & Academy (Ambur, Tamil Nadu, India)**.

> **Scope Boundary:** Phase 1 strictly collects, validates, reviews, and exports verified business requirements from the salon owner before Phase 2 production build begins. Existing BE BLUSH prototype views (`#home`, `#gallery`, `#slots`, `#admin`) remain preserved and accessible via **"View Salon Prototype"**.

---

## Tech Stack & Planned Architecture

- **Frontend:** React + TypeScript + Vite + Tailwind CSS (mobile-first, bilingual English & Tamil)
- **Planned Backend / Database / Auth / Storage:** Supabase (PostgreSQL + Row Level Security + Supabase Auth + Private Storage bucket `submission-files`)
- **Hosting:** Vercel
- **Version Control:** GitHub

---

## Local Development Setup

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`:
- `#onboarding` (default) — Client Requirements Collection Portal (Welcome + 12-Section Wizard)
- `#review` — Internal Administrator Requirements Review Desk
- `#home`, `#gallery`, `#slots`, `#admin` — Preserved BE BLUSH Salon Prototype

---

## Environment Variables

Copy `.env.example` to `.env` and populate values as needed:

```env
# Public browser-safe Supabase values ONLY (never put service_role keys in frontend code)
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
```

**Security rule:** Never place `SUPABASE_SERVICE_ROLE_KEY`, WhatsApp permanent access tokens, or payment gateway secret keys in `VITE_*` variables or client-side bundles.

---

## Supabase Database & Storage Setup

1. Create a new Supabase project.
2. Open the Supabase **SQL Editor** and execute:
   ```
   supabase/migrations/001_phase1_requirements.sql
   ```
   This provisions all 20 relational tables (`tenants`, `tenant_memberships`, `client_submissions`, `submission_sections`, `business_profiles`, `service_categories`, `services`, `staff_profiles`, `staff_skills`, `staff_schedules`, `booking_policies`, `payment_preferences`, `whatsapp_preferences`, `academy_courses`, `academy_requirements`, `crm_requirements`, `brand_assets`, `submission_files`, `review_comments`, `approval_records`), enables Row Level Security (RLS) on every table, restricts `review_comments` strictly to internal reviewers, and seeds the `be-blush-ambur` pilot tenant.
3. In **Supabase Storage**, confirm the private bucket `submission-files` exists with:
   - Public access: **Disabled (Private)**
   - File size limit: **5 MB**
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `text/csv`, `application/vnd.ms-excel`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
4. In **Supabase Auth**, create accounts for the BE BLUSH owner (`tenant_owner`) and internal BA/review team (`internal_reviewer`), then insert matching rows into `tenant_memberships`.

---

## Vercel Deployment & GitHub Workflow

1. Push this repository to GitHub (`main` branch).
2. Import the repository into **Vercel**.
3. Set build command `npm run build` and output directory `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
5. Deploy and verify `#onboarding` and `#review` on mobile and desktop viewports.

---

## What Works Now

- Bilingual (**English / தமிழ்**) Client Requirements Portal with plain, jargon-free guidance.
- All **12 structured sections** (Business Profile, Dynamic 115-Service Rate Card Verifier & Editor, Staff Profiles, Booking & Auto-Assignment Policies, Bridal & Events, Payments, WhatsApp Notifications, Academy & Courses, Customer CRM, Branding & Language Priority, Workflow & Challenges, Final Review & Submission).
- Pre-loaded 115 prototype salon services and 3 prototype academy courses explicitly flagged as **Unverified Prototype Suggestions** so the owner must confirm, edit, or deactivate them (zero invented prices or staff).
- Tri-state field options (`Fill answer` / `Not decided yet` / `Not applicable`) and persistent **Save Draft** in local browser storage (**Demonstration Mode**).
- Client-side file upload validation (strict allowlisted image/PDF/CSV/Excel types, 5 MB max, sanitized file names).
- Exportable **JSON Report**, **Human-Readable Markdown Report (`.md`)**, **Service Catalogue CSV**, and **Print / Save PDF** view — all stripping internal reviewer notes.
- Separate **Internal Administrator Requirements Review Desk** (`#review`) with readiness gap auditing, status workflow (`not_started` → `approved`), internal-only reviewer notes, and optional labeled Demo Sample submission.
- Complete multi-tenant Supabase PostgreSQL schema + RLS migration at `supabase/migrations/001_phase1_requirements.sql`.

## Unfinished Items & Known Limitations

- **Live Supabase Sync Not Yet Connected:** Because `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not configured in this preview environment, the portal currently operates in clearly labeled **Demonstration Mode** using browser `localStorage`. Wiring the live `@supabase/supabase-js` read/write adapter and signed private Storage uploads happens once Supabase credentials are provisioned.
- **File Uploads in Demo Mode:** Uploaded file metadata and small image thumbnails are persisted locally in the browser; large files are not sent to cloud storage until Supabase Storage is connected.
- **Reviewer Auth in Demo Mode:** The Internal Review Desk supports Google sign-in via the existing Firebase config plus a local Demonstration Reviewer Preview toggle when Supabase Auth is not yet configured.

## Required Configuration Before Client Use

1. Provision a Supabase project and run `supabase/migrations/001_phase1_requirements.sql`.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env` / Vercel environment variables and connect the Supabase client adapter + private Storage upload handler.
3. Configure Supabase Auth accounts and `tenant_memberships` roles (`tenant_owner` for BE BLUSH, `internal_reviewer` for your BA/dev team) and disable the local Demonstration Reviewer Preview toggle for production.
4. Confirm the BE BLUSH owner's email/mobile login details and share the deployed `#onboarding` link.
