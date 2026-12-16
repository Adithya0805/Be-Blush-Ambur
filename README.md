# BE BLUSH Beauty Salon & Academy — Ambur

Official bilingual (English & Tamil) studio web application and real-time dual-chair appointment system for **BE BLUSH Beauty Salon & Academy**, Krishnapuram, Ambur, Tamil Nadu.

The application runs **100% on free Firebase Spark services** (Firebase Hosting, Cloud Firestore, Firebase Authentication, and Firebase App Check) with zero backend servers, zero cron jobs, and zero automatic WhatsApp API dependencies.

---

## Architecture Highlights (100% Free Spark Tier)

- **Atomic Dual-Chair Slot Locking (`Salon Chair` 9 AM–9 PM & `Bridal Suite` 4 AM–9 PM Muhurtham):**
  - Submitting a customer request writes `/bookings/{bookingId}`, `/bookingPasses/{passKey}`, and 1–6 `/slotLocks/{slotKey}` inside **one Firestore `runTransaction`**.
  - New requests start in status `held` (shown to guests as **"Request received"** / **"கோரிக்கை பெறப்பட்டது"**) with `expiresAt` set **3 hours ahead**.
  - An expired hold (`status == 'held' && expiresAt <= request.time`) can be claimed/overwritten directly by a new booking, enforced atomically in **Firestore Security Rules using server time (`request.time`)**.
- **Privacy-First Customer Booking Pass:**
  - Customer PII (`customerPhone` inside `/bookings`) is strictly readable only by the verified owner (`adithyaadhi0805@gmail.com`).
  - Guests receive a private `/bookingPasses/{referenceCode}_{phone}` pass key (`allow list: if false`) with live status updates via `onSnapshot`, **"Send to salon on WhatsApp"**, **"Add to Calendar"** (client `.ics` file with a **2-hour `VALARM` alert**), and self-service reschedule/cancel (until 2 hours before the slot).
- **Owner Studio Console (`#admin`):**
  - Google Sign-In protected (`OWNER_ADMIN_EMAIL`).
  - Orders bookings with **New Requests (`held`) first**.
  - One-tap **Confirm**, **Reject**, and **Completed** actions inside `runTransaction`:
    - **Confirm fails cleanly** (and is blocked by Firestore Rules) if the hold expired and another customer already took the slot.
    - Displays a one-tap prefilled `wa.me` confirmation or rejection message banner immediately after Confirm or Reject.
- **Security & Performance:**
  - Hardened `firestore.rules` audited with `@firebase/eslint-plugin-security-rules` and tested via `firestore.rules.test.ts`.
  - Firebase App Check initialized with `ReCaptchaV3Provider` when a site key is configured.
  - Route-level lazy loading (`React.lazy` + `Suspense`) for `#admin`, `#onboarding`, and `#review` so public visitors never download owner chunks.
  - All editorial photography and brand graphics compressed to WebP under 200 KB.

---

## Local Development & Verification

```bash
npm install
npm run dev          # Starts Vite on http://localhost:3000
npm run lint         # TypeScript check
npm run test:rules   # Firestore security rule tests
npx tsx --test src/lib/bookingRules.test.ts   # Pure transaction/hold/ICS logic tests
npx eslint firestore.rules                    # Firebase security rule static audit
npm run build        # Production build into ./dist
```

---

## Firebase Spark Deployment Guide

### 1. Authenticate Firebase CLI
```bash
npm install -g firebase-tools
firebase login
firebase use arav-assistant
```

### 2. Optional: Enable Firebase App Check (Recommended)
1. In **Firebase Console → Build → App Check → Apps**, register your web app with **reCAPTCHA v3** (or reCAPTCHA Enterprise) and copy your public **Site Key**.
2. Set the public key either in `firebase-applet-config.json` (`"recaptchaSiteKey": "YOUR_SITE_KEY"`) or in `.env.local` as:
   ```bash
   VITE_FIREBASE_APPCHECK_SITE_KEY=YOUR_RECAPTCHA_V3_SITE_KEY
   ```
   *(For local development testing, optionally set `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=true` in `.env.local` and register the printed debug token in Firebase App Check.)*
3. Rebuild before deploying (`npm run build`).

### 3. Verify Authorized Domains for Owner Sign-In (`#admin`)
In **Firebase Console → Authentication → Settings → Authorized domains**, ensure your Firebase Hosting domains (`arav-assistant.web.app`, `arav-assistant.firebaseapp.com`, and any custom domain) are listed so Google Sign-In works on `#admin`.

### 4. Build and Deploy Rules + Hosting
```bash
npm run lint
npm run build
firebase deploy --only firestore:rules,hosting
```

- Live site will be served at `https://arav-assistant.web.app` (and `https://arav-assistant.firebaseapp.com`).
- Owner desk URL: `https://arav-assistant.web.app/#admin`.
