import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import bookSlotHandler from '../../api/book-slot';
import { loadStagingEnv } from './stagingEnv.js';

const staging = loadStagingEnv();
const SUPABASE_URL = staging.supabaseUrl;
const SUPABASE_ANON_KEY = staging.supabaseAnonKey;
const SERVICE_ROLE_KEY = staging.serviceRoleKey;
const ADMIN_EMAIL = staging.adminEmail;
const ADMIN_PASSWORD = staging.adminPassword;
const NON_ADMIN_EMAIL = staging.nonAdminEmail;
const NON_ADMIN_PASSWORD = staging.nonAdminPassword;

const hasLiveStaging = staging.configured;

test(
  'Live Supabase RLS: anon reads only public content & cannot read bookings/waitlist/admins',
  { skip: !hasLiveStaging && 'BLOCKED: Configure .env.test.local with isolated staging Supabase keys to run' },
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
      !(hasLiveStaging && NON_ADMIN_EMAIL && NON_ADMIN_PASSWORD) &&
      'BLOCKED: Set TEST_NON_ADMIN_EMAIL and TEST_NON_ADMIN_PASSWORD in .env.test.local to run',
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
  'Live Supabase RLS & Concurrency: admin access + two people booking same (date, time, chair) via /api/book-slot',
  {
    skip:
      !(hasLiveStaging && SERVICE_ROLE_KEY && ADMIN_EMAIL && ADMIN_PASSWORD) &&
      'BLOCKED: Set SUPABASE_SERVICE_ROLE_KEY, TEST_ADMIN_EMAIL, and TEST_ADMIN_PASSWORD in .env.test.local to run',
  },
  async () => {
    const admin = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { error: loginErr } = await admin.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    assert.equal(loginErr, null);

    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_URL = SUPABASE_URL;
    process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE_ROLE_KEY;

    const invokeBook = async (name: string, phone: string, ip: string) => {
      let status = 0;
      let body: Record<string, unknown> = {};
      await bookSlotHandler(
        {
          method: 'POST',
          headers: { 'x-forwarded-for': ip },
          body: {
            p_date: futureDate,
            p_time: 11,
            p_chair: 'salon',
            p_slot_count: 1,
            p_service_id: 'sk-basic-cleanup',
            p_customer_name: name,
            p_customer_phone: phone,
            p_notes: 'TEST Concurrency',
          },
        },
        {
          setHeader: () => {},
          status: (code) => ({
            json: (d) => {
              status = code;
              body = (d ?? {}) as Record<string, unknown>;
            },
          }),
        }
      );
      return { status, body };
    };

    try {
      const [resA, resB] = await Promise.all([
        invokeBook('TEST Guest One', '9876543210', '10.10.1.1'),
        invokeBook('TEST Guest Two', '9876543211', '10.10.1.2'),
      ]);

      const successes = [resA, resB].filter((r) => r.status === 200);
      const failures = [resA, resB].filter((r) => r.status !== 200);
      assert.equal(successes.length, 1, 'Exactly one concurrent booking must succeed');
      assert.equal(failures.length, 1, 'Second concurrent booking must fail');

      const bookingId = String((successes[0].body.data as Record<string, unknown>)?.id || '');
      if (bookingId) {
        await admin.from('booking_slots').delete().eq('booking_id', bookingId);
        await admin.from('bookings').delete().eq('id', bookingId);
      }
    } finally {
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    }
  }
);
