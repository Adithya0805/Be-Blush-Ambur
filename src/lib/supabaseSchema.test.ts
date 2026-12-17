import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const schemaSql = fs.readFileSync(
  path.resolve('supabase/migrations/002_salon_booking_schema.sql'),
  'utf8'
);
const seedSql = fs.readFileSync(
  path.resolve('supabase/migrations/003_seed_salon_data.sql'),
  'utf8'
);

test('002_salon_booking_schema.sql defines all 11 required tables with RLS enabled', () => {
  const requiredTables = [
    'services',
    'categories',
    'bookings',
    'booking_slots',
    'holidays',
    'blocked_slots',
    'site_settings',
    'offers',
    'gallery',
    'waitlist',
    'admins',
  ];

  for (const tbl of requiredTables) {
    assert.match(
      schemaSql,
      new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${tbl}\\b`),
      `Missing table public.${tbl}`
    );
    assert.match(
      schemaSql,
      new RegExp(`ALTER TABLE public\\.${tbl} ENABLE ROW LEVEL SECURITY;`),
      `RLS not enabled on public.${tbl}`
    );
  }
});

test('booking_slots enforces UNIQUE (date, time, chair) and create_booking_request handles expired holds & DB pricing', () => {
  assert.match(schemaSql, /UNIQUE\s*\(\s*date\s*,\s*time\s*,\s*chair\s*\)/);
  assert.match(schemaSql, /CREATE OR REPLACE FUNCTION public\.create_booking_request\(/);
  assert.match(schemaSql, /expires_at <= now\(\)/);
  assert.match(schemaSql, /SELECT \* INTO v_svc\s+FROM public\.services/);
  assert.match(schemaSql, /CREATE OR REPLACE FUNCTION public\.lookup_booking_pass\(/);
  assert.match(schemaSql, /reference_code = v_ref AND customer_phone = v_phone/);
});

test('public realtime publication excludes PII tables (bookings, waitlist, admins)', () => {
  const pubBlock = schemaSql.slice(schemaSql.indexOf('8. REALTIME PUBLICATION'));
  assert.doesNotMatch(pubBlock, /'bookings'/);
  assert.doesNotMatch(pubBlock, /'waitlist'/);
  assert.doesNotMatch(pubBlock, /'admins'/);
  assert.match(pubBlock, /'services'/);
  assert.match(pubBlock, /'booking_slots'/);
});

test('003_seed_salon_data.sql seeds categories, services, site_settings, offers, and gallery', () => {
  const catCount = (seedSql.match(/INSERT INTO public\.categories /g) || []).length;
  const svcCount = (seedSql.match(/INSERT INTO public\.services /g) || []).length;
  const siteCount = (seedSql.match(/INSERT INTO public\.site_settings /g) || []).length;
  const offerCount = (seedSql.match(/INSERT INTO public\.offers /g) || []).length;
  const galleryCount = (seedSql.match(/INSERT INTO public\.gallery /g) || []).length;

  assert.equal(catCount, 8);
  assert.equal(svcCount, 115);
  assert.equal(siteCount, 1);
  assert.equal(offerCount, 1);
  assert.equal(galleryCount, 9);
});
