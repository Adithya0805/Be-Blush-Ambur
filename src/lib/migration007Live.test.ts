import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = String(process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = String(process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const ADMIN_EMAIL = String(process.env.TEST_ADMIN_EMAIL || '').trim();
const ADMIN_PASSWORD = String(process.env.TEST_ADMIN_PASSWORD || '').trim();
const HAS_008_LIVE = process.env.TEST_008_LIVE === 'true';

test(
  'Live 008: anon calling create_booking_request or admin_create_walkin_booking directly is refused',
  {
    skip:
      !(SUPABASE_URL && SUPABASE_ANON_KEY && HAS_008_LIVE) &&
      'Apply 008_revoke_direct_booking_rpc.sql and set TEST_008_LIVE=true with Supabase env keys to run',
  },
  async () => {
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const futureDate = new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10);

    const directRes = await anon.rpc('create_booking_request', {
      p_date: futureDate,
      p_time: 10,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'sk-basic-cleanup',
      p_customer_name: 'TEST Direct Bypass',
      p_customer_phone: '9876543288',
      p_notes: 'TEST',
    });
    assert.ok(directRes.error, 'Anon direct call to create_booking_request must be refused');

    const walkinRes = await anon.rpc('admin_create_walkin_booking', {
      p_date: futureDate,
      p_time: 10,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'sk-basic-cleanup',
      p_service_name: 'Basic Clean-Up',
      p_price_label: '₹600',
      p_estimated_minutes: 30,
      p_customer_name: 'TEST Anon Walkin',
      p_customer_phone: '9876543288',
      p_notes: 'TEST',
    });
    assert.ok(walkinRes.error, 'Anon call to admin_create_walkin_booking must be refused');
  }
);

test(
  'Live 007+008 via service_role: rejects unknown/unpublished service, smaller slot_count, 3rd active hold, and runs atomic admin confirm/reject',
  {
    skip:
      !(SUPABASE_URL && SUPABASE_ANON_KEY && SERVICE_ROLE_KEY && ADMIN_EMAIL && ADMIN_PASSWORD && HAS_008_LIVE) &&
      'Set SUPABASE_SERVICE_ROLE_KEY, TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD, and TEST_008_LIVE=true to run',
  },
  async () => {
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const serviceClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const admin = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { error: loginErr } = await admin.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    assert.equal(loginErr, null);

    const testPhone = '9876543299';
    const d1 = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
    const createdIds: string[] = [];

    try {
      const unknownRes = await serviceClient.rpc('create_booking_request', {
        p_date: d1,
        p_time: 10,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'does-not-exist-service',
        p_customer_name: 'TEST 007 Unknown',
        p_customer_phone: testPhone,
        p_notes: 'TEST',
      });
      assert.ok(unknownRes.error, 'Unknown service ID must be rejected');

      const smallSlotRes = await serviceClient.rpc('create_booking_request', {
        p_date: d1,
        p_time: 10,
        p_chair: 'bridal',
        p_slot_count: 1,
        p_service_id: 'mk-hd',
        p_customer_name: 'TEST 007 SmallSlot',
        p_customer_phone: testPhone,
        p_notes: 'TEST',
      });
      assert.ok(smallSlotRes.error, 'Smaller p_slot_count must be rejected');

      const hold1 = await serviceClient.rpc('create_booking_request', {
        p_date: d1,
        p_time: 10,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-basic-cleanup',
        p_customer_name: 'TEST 007 Hold 1',
        p_customer_phone: testPhone,
        p_notes: 'TEST',
      });
      assert.equal(hold1.error, null);
      createdIds.push((hold1.data as { id: string }).id);

      const hold2 = await serviceClient.rpc('create_booking_request', {
        p_date: d1,
        p_time: 12,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-basic-cleanup',
        p_customer_name: 'TEST 007 Hold 2',
        p_customer_phone: testPhone,
        p_notes: 'TEST',
      });
      assert.equal(hold2.error, null);
      createdIds.push((hold2.data as { id: string }).id);

      const hold3 = await serviceClient.rpc('create_booking_request', {
        p_date: d1,
        p_time: 14,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-basic-cleanup',
        p_customer_name: 'TEST 007 Hold 3',
        p_customer_phone: testPhone,
        p_notes: 'TEST',
      });
      assert.ok(hold3.error, '3rd active hold for same phone must be rejected');

      const anonConfirm = await anon.rpc('admin_confirm_booking', { p_booking_id: createdIds[0] });
      assert.ok(anonConfirm.error, 'Anon must not confirm');

      const okConfirm = await admin.rpc('admin_confirm_booking', { p_booking_id: createdIds[0] });
      assert.equal(okConfirm.error, null);

      const okReject = await admin.rpc('admin_reject_booking', { p_booking_id: createdIds[1] });
      assert.equal(okReject.error, null);
    } finally {
      if (createdIds.length > 0) {
        await admin.from('booking_slots').delete().in('booking_id', createdIds);
        await admin.from('bookings').delete().in('id', createdIds);
      }
      await admin.from('customers').delete().eq('phone', testPhone);
    }
  }
);
