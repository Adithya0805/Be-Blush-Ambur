# BE BLUSH — Professional Beauty Salon & Academy

Official web application, real-time dual-chair appointment booking platform, digital service menu, and studio management portal for **BE BLUSH Beauty Salon & Academy** (S.K. Road, Krishnapuram, Ambur, Tamil Nadu).

Built with a Deep Forest Emerald (`#062619`) & Metallic Champagne Gold (`#D4AF37`) luxury visual system, smooth editorial motion (`motion/react`), bilingual **English / தமிழ்** support, and **Firebase Firestore + Express** real-time scheduling and WhatsApp dispatch.

---

## Key Features

### 1. Public Studio Experience
- **Cinematic Opening Curtain & Editorial Motion:** Branded gold-monogram opening reveal (`OpeningGlowIntro`) paired with smooth scroll-reactive chrome, spring-based page transitions, and micro-interactions across all customer pages.
- **Bilingual Switcher (`EN | தமிழ்`):** Persisted client-side language toggle syncing `<html lang="en|ta">` with Noto Sans Tamil typography across navigation, headings, services, and booking flows.
- **Studio Pages:**
  - `#home` — Full-viewport emerald editorial hero with 3-step booking guide, signature rituals, and quick studio pathways.
  - `#services` — Interactive **115+ service menu** organized by category (`Bridal & Makeup`, `Skin & HydraFacial`, `Hair Care & Styling`, `Threading & Waxing`, `Manicure, Pedicure & De-Tan`, etc.) with transparent pricing and estimated durations.
  - `#bridal` — Bridal packages, HD/Airbrush artistry, saree pre-pleating, and **4:00 AM Muhurtham** early-morning scheduling.
  - `#academy` — Certified cosmetology, makeup artistry, and salon training courses.
  - `#gallery` — Curated bridal & makeover lookbook with persistent saved looks (`localStorage`) and 1-tap booking prefill.
  - `#about` & `#contact` — Studio background, directions, and interactive S.K. Road, Krishnapuram, Ambur location card.

### 2. Global Multi-Service Booking Bag
- Add or remove services from anywhere across `#services`, `#home`, or `#slots`.
- Automatically calculates estimated INR total, cumulative visit duration, and required consecutive hourly slots using a **15-minute grace rule** (1 to 6 slots).
- Smart floating bottom dock (`BookingBagSheet`) with live count badge, quick add-on suggestions, WhatsApp inquiry export, and full-screen review modal.
- Clean bottom chrome ergonomics: hides the default bottom action bar (`MobileBottomNav`) whenever services are in the Bag and suppresses the floating Bag dock on `#slots`.

### 3. Real-Time Dual-Chair Live Slot Booking (`#slots`)
- **Two Parallel Chairs:**
  - **Bridal Suite (`bridal`):** 4:00 AM – 9:00 PM (supports early 4:00 AM – 8:00 AM Muhurtham windows + daytime bridal bookings).
  - **Salon Chair (`salon`):** 9:00 AM – 9:00 PM (hair, skin, hydra facials, waxing, and treatments).
- **Atomic Firestore Transactions:** Locks consecutive hourly blocks in `/slotLocks/{date}_{chairId}_{hour}` so double-booking is prevented in real time.
- **Zero Advance Fee & Instant Pass:** Generates a `BB-*` confirmation pass (`/bookingPasses/{referenceCode_phone}`) with **Pay at Studio** terms.
- **Guest Self-Service (`MyBookingModal`):** Clients can look up, reschedule, or cancel their appointment up to **2 hours** before start time without exposing private booking collections.
- **Priority Waitlist:** Guests can join `/waitlistRequests` when a date or time window is full.

### 4. WhatsApp Integration & Studio Admin Dashboard (`#admin`)
- **Express Backend (`server.ts`):**
  - `GET /api/whatsapp/public-mode` — Reports active WhatsApp mode (`cloud_api` vs. `direct_whatsapp`).
  - `POST /api/whatsapp/booking-notify` — Rate-limited endpoint generating structured `wa.me` messages or dispatching official Meta WhatsApp Cloud API templates on booking, reschedule, or waitlist submission.
  - `GET /api/whatsapp/status`, `POST /api/whatsapp/send`, `POST /api/whatsapp/test` — Admin-protected endpoints authenticated via Firebase ID token verification (`jose` against Google JWKS) for owner confirmations and **24h / 2h** reminders.
- **Owner Console (`#admin`):** Manage live chair occupancy, walk-in bookings, studio slot blocks, waitlist requests, and WhatsApp reminders.

### 5. Brand Identity, SEO & App Assets
- Official **BE BLUSH** metallic gold emblem and monogram across header navigation, opening curtain, and booking pass.
- Complete **OpenGraph**, **Twitter Card**, **Schema.org `BeautySalon` JSON-LD**, Web App Manifest (`public/manifest.webmanifest`), and full icon set (`og-image.png`, `android-chrome-512x512.png`, `android-chrome-192x192.png`, `apple-touch-icon.png`, `favicon.ico`, `favicon-32x32.png`, `favicon-48x48.png`).

### 6. Client Requirements Portal & Review Desk (`#onboarding`, `#review`)
- Preserved 12-section bilingual requirements discovery wizard (`src/onboarding/ClientRequirementsPortal.tsx`) and internal review desk (`src/onboarding/AdminReviewPortal.tsx`) with Markdown, CSV, JSON, and PDF print exports plus optional Supabase SQL migration (`supabase/migrations/001_phase1_requirements.sql`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `motion/react`, `lucide-react` |
| Backend Server | Node.js, Express 4 (`server.ts`), `tsx`, `jose` (Firebase JWT verification) |
| Database & Auth | Firebase Firestore & Firebase Authentication (`firebase` v13) |
| Messaging | Meta WhatsApp Cloud API (with automatic `wa.me` direct-link fallback) |
| Optional SQL Archive | Supabase client (`@supabase/supabase-js`) & SQL schema for Phase 1 onboarding |

---

## Project Structure

```text
├── index.html                        # Root HTML, fonts, SEO meta tags, BeautySalon JSON-LD
├── server.ts                         # Express server (Vite dev middleware, prod SPA, /api/whatsapp/*)
├── firebase-applet-config.json       # Provisioned Firebase client configuration
├── firebase-blueprint.json           # Firestore entity & collection schemas
├── firestore.rules                   # Firestore security rules (dual-chair locks, RBAC, passes)
├── firestore.rules.test.ts           # Security rule verification tests
├── public/
│   ├── manifest.webmanifest          # PWA manifest
│   ├── og-image.png                  # 1200x630 OpenGraph & Twitter share card
│   ├── android-chrome-*.png          # 192x192 & 512x512 app icons
│   ├── apple-touch-icon.png          # iOS home screen icon
│   ├── favicon*.png / favicon.ico    # Browser favicons
│   └── assets/aistudio/              # Official BE BLUSH logo & static media assets
├── src/
│   ├── App.tsx                       # Hash routing, global Bag state, bilingual context, SEO sync
│   ├── index.css                     # Tailwind CSS v4 theme tokens & gold/emerald utility styles
│   ├── data/
│   │   ├── serviceMenuData.ts        # 115+ studio services, pricing, durations & categories
│   │   ├── blushData.ts              # Routes, lookbook entries, bridal/academy metadata
│   │   ├── homepageReineData.ts      # Homepage editorial & 3-step booking copy
│   │   └── siteI18n.ts               # English & Tamil copy dictionaries
│   ├── lib/
│   │   ├── firebase.ts               # Firebase app, Auth, and Firestore initialization
│   │   ├── bookingService.ts         # Atomic dual-chair transactions, slot math, reschedule/cancel
│   │   └── supabaseClient.ts         # Optional Supabase Phase 1 adapter
│   ├── components/
│   │   ├── HomePage.tsx              # Full-screen emerald hero & studio showcase
│   │   ├── LiveSlotsPage.tsx         # 3-step live slot booking engine & self-service pass lookup
│   │   ├── AdminDashboard.tsx        # Studio owner schedule, walk-ins & WhatsApp dispatch
│   │   ├── Header.tsx                # Navigation drawer, language switcher & brand mark
│   │   ├── MobileBottomNav.tsx       # Mobile quick booking / WhatsApp bar (auto-hides with Bag)
│   │   ├── OpeningGlowIntro.tsx      # Branded opening curtain animation
│   │   ├── EditorialMotion.tsx       # Shared Framer Motion primitives
│   │   ├── menu/BookingBagSheet.tsx  # Floating Bag dock & full-screen Bag review modal
│   │   ├── booking/                  # Date picker, chair slot grid, waitlist & pass components
│   │   └── pages/                    # About, Services, Bridal, Academy, Contact pages
│   └── onboarding/                   # Phase 1 Requirements Portal (#onboarding) & Review (#review)
└── supabase/migrations/              # PostgreSQL + RLS schema for Phase 1 onboarding
```

---

## Routes

| Hash Route | View |
| --- | --- |
| `#home` (default) | Public homepage |
| `#services` / `#salon` | 115+ interactive service menu with Booking Bag controls |
| `#bridal` | Bridal makeup, packages & 4:00 AM Muhurtham details |
| `#academy` | Beauty Academy courses & training |
| `#gallery` | Bridal & makeover lookbook |
| `#about` | Studio overview |
| `#contact` / `#inquiry` | Address, hours, phone & map |
| `#slots` / `#book` | Live dual-chair appointment booking & self-service pass management |
| `#admin` | Authenticated salon owner dashboard |
| `#onboarding` | Phase 1 Client Requirements Collection Portal |
| `#review` | Internal Administrator Requirements Review Desk |

---

## Local Development & Scripts

### Prerequisites
- Node.js 20+
- npm (or compatible Node package manager)

### Commands

```bash
# Install dependencies
npm install

# Start Express + Vite dev server on port 3000
npm run dev

# Type-check with TypeScript
npm run lint

# Build production client bundle into dist/
npm run build

# Run production server (serves dist/ and /api/whatsapp/*)
NODE_ENV=production npm start
```

---

## Environment Variables

Copy `.env.example` to `.env` for local runs or configure secrets in deployment settings. Server-only secrets must never be prefixed with `VITE_`.

```env
# Runtime
APP_URL="http://localhost:3000"
GEMINI_API_KEY=""

# Server-Side Meta WhatsApp Cloud API (optional; falls back to wa.me direct links if unset)
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_API_VERSION=v22.0
WHATSAPP_CONFIRMATION_TEMPLATE=beblush_slot_confirmation
WHATSAPP_REMINDER_TEMPLATE=beblush_slot_reminder
WHATSAPP_TEMPLATE_LANGUAGE=en
WHATSAPP_STUDIO_PHONE=918825438080
WHATSAPP_ADMIN_EMAIL=adithyaadhi0805@gmail.com

# Optional Supabase (Phase 1 Requirements Portal)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

---

## Firestore Data Model & Security Rules

Firestore collections are defined in `firebase-blueprint.json` and protected by `firestore.rules`:

- `/slotLocks/{slotKey}` — Anonymous hourly availability locks (`date`, `chairId`, `hour`, `status`, `bookingId`) preventing double-booking across Salon and Bridal chairs.
- `/bookings/{bookingId}` — Full customer booking records, chair assignment, service duration, `startEpochMs` (2-hour cutoff enforcement), and WhatsApp reminder states (owner-readable/manageable).
- `/bookingPasses/{passKey}` — Exact-key guest self-service documents keyed by `{referenceCode}_{customerPhone}` (`allow list: if false` to prevent enumeration).
- `/waitlistRequests/{requestId}` — Priority waitlist submissions for fully booked slots/dates.
- `/admins/{uid}` — Owner/coordinator access allowlist.

---

## Studio Details

- **Brand:** BE BLUSH Beauty Salon & Academy
- **Location:** S.K. Road, Krishnapuram, Ambur, Tamil Nadu
- **Hours:** 9:00 AM – 9:00 PM Daily (Bridal Muhurtham slots from 4:00 AM)
- **Phone / WhatsApp:** `+91 88254 38080`
