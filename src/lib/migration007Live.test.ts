import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = String(process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = String(process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const ADMIN_EMAIL = String(process.env.TEST_ADMIN_EMAIL || '').trim();
const ADMIN_PASSWORD = String(process.env.TEST_ADMIN_PASSWORD || '').trim();
const HAS_007_LIVE = process.env.TEST_007_LIVE === 'true';

const shouldRunLive007 = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && ADMIN_EMAIL && ADMIN_PASSWORD && HAS_007_LIVE);

test(
  'Live 007: rejects unknown/unpublished service, rejects smaller slot_count, enforces 2 active holds per phone, and runs atomic admin confirm/reject',
  {
    skip:
      !shouldRunLive007 &&
      'Apply 007_harden_booking_and_admin_rpcs.sql and set TEST_007_LIVE=true with Supabase + admin creds to run',
  },
  async () => {
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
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
      // 1. Reject unknown service ID
      const unknownRes = await anon.rpc('create_booking_request', {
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

      // 2. Reject smaller slot_count than DB duration (mk-hd is 180 min = 3 slots)
      const smallSlotRes = await anon.rpc('create_booking_request', {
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

      // 3. Enforce max 2 active holds per phone
      const hold1 = await anon.rpc('create_booking_request', {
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

      const hold2 = await anon.rpc('create_booking_request', {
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

      const hold3 = await anon.rpc('create_booking_request', {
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

      // 4. Anon cannot call admin_confirm_booking / admin_reject_booking
      const anonConfirm = await anon.rpc('admin_confirm_booking', { p_booking_id: createdIds[0] });
      assert.ok(anonConfirm.error, 'Anon must not confirm');

      // 5. Atomic admin_confirm_booking & admin_reject_booking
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
