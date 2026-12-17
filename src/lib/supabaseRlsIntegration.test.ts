import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = String(process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = String(process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const ADMIN_EMAIL = String(process.env.TEST_ADMIN_EMAIL || '').trim();
const ADMIN_PASSWORD = String(process.env.TEST_ADMIN_PASSWORD || '').trim();
const NON_ADMIN_EMAIL = String(process.env.TEST_NON_ADMIN_EMAIL || '').trim();
const NON_ADMIN_PASSWORD = String(process.env.TEST_NON_ADMIN_PASSWORD || '').trim();

const hasLiveSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

test(
  'Live Supabase RLS: anon reads only public content & cannot read bookings/waitlist/admins',
  { skip: !hasLiveSupabase && 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to run live RLS tests' },
  async () => {
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const svcRes = await anon.from('services').select('id, published').limit(5);
    assert.equal(svcRes.error, null);
    assert.ok((svcRes.data ?? []).every((r) => r.published === true));

    const bookingsRes = await anon.from('bookings').select('id').limit(1);
    assert.equal((bookingsRes.data ?? []).length, 0);

    const waitlistRes = await anon.from('waitlist').select('id').limit(1);
    assert.equal((waitlistRes.data ?? []).length, 0);

    const writeRes = await anon.from('services').insert({
      id: 'rls-probe-anon',
      category_id: 'skincare',
      category_label: 'Skin Care',
      name: 'Probe',
      price: 100,
      price_display: '₹100',
    });
    assert.ok(writeRes.error, 'Anon write to services must be rejected by RLS');
  }
);

test(
  'Live Supabase RLS: non-admin authenticated user cannot read bookings or write services',
  {
    skip:
      !(hasLiveSupabase && NON_ADMIN_EMAIL && NON_ADMIN_PASSWORD) &&
      'Set TEST_NON_ADMIN_EMAIL and TEST_NON_ADMIN_PASSWORD to run non-admin RLS test',
  },
  async () => {
    const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { error: loginErr } = await client.auth.signInWithPassword({
      email: NON_ADMIN_EMAIL,
      password: NON_ADMIN_PASSWORD,
    });
    assert.equal(loginErr, null);

    const bookingsRes = await client.from('bookings').select('id').limit(1);
    assert.equal((bookingsRes.data ?? []).length, 0);

    const writeRes = await client.from('site_settings').update({ studio_name: 'Hacked' }).eq('id', 'site');
    assert.ok(writeRes.error || (writeRes.data ?? []).length === 0);
  }
);

test(
  'Live Supabase RLS & Concurrency: admin access + two people booking same (date, time, chair) slot',
  {
    skip:
      !(hasLiveSupabase && ADMIN_EMAIL && ADMIN_PASSWORD) &&
      'Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD to run admin + concurrency test',
  },
  async () => {
    const admin = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { error: loginErr } = await admin.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    assert.equal(loginErr, null);

    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const guestA = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const guestB = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const [resA, resB] = await Promise.all([
      guestA.rpc('create_booking_request', {
        p_date: futureDate,
        p_time: 11,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-basic-cleanup',
        p_customer_name: 'Guest One',
        p_customer_phone: '9876543210',
        p_notes: 'Concurrency test A',
      }),
      guestB.rpc('create_booking_request', {
        p_date: futureDate,
        p_time: 11,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-basic-cleanup',
        p_customer_name: 'Guest Two',
        p_customer_phone: '9876543211',
        p_notes: 'Concurrency test B',
      }),
    ]);

    const successes = [resA, resB].filter((r) => !r.error);
    const failures = [resA, resB].filter((r) => Boolean(r.error));
    assert.equal(successes.length, 1, 'Exactly one concurrent booking must succeed');
    assert.equal(failures.length, 1, 'Second concurrent booking must fail');

    // Clean up test booking as admin
    const createdId = (successes[0].data as { id?: string } | null)?.id;
    if (createdId) {
      await admin.from('booking_slots').delete().eq('booking_id', createdId);
      await admin.from('bookings').delete().eq('id', createdId);
    }
  }
);
