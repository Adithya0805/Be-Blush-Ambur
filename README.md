# BE BLUSH Beauty Salon & Academy — Ambur

Official bilingual (English & Tamil) studio web application and real-time dual-chair appointment system for **BE BLUSH Beauty Salon & Academy**, Krishnapuram, Ambur, Tamil Nadu.

The application runs on **Supabase** (PostgreSQL, Row Level Security, RPC functions, Auth, Realtime, and Storage) and is hosted on **Vercel**.

---

## Local Development & Verification

```bash
npm install
npm run dev     # Starts Vite on http://localhost:3000
npm run lint    # TypeScript check
npm run test    # Unit tests
npm run build   # Production build into ./dist
```

---

## Environment Variables

Configure only the public client keys (never put `service_role` in the frontend):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```
