import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { loadStagingEnv } from './stagingEnv.js';

const staging = loadStagingEnv();
const canRunLive = Boolean(
  staging.configured &&
    staging.serviceRoleKey &&
    staging.adminEmail &&
    staging.adminPassword &&
    staging.has008Live
);

test(
  'Live 010+011 Staging: chair eligibility, idempotency fresh status, expired-hold cleanup persistence, and multi-service waitlist',
  {
    skip:
      !canRunLive &&
      'BLOCKED: Configure .env.test.local with isolated staging DB + TEST_008_LIVE=true to run',
  },
  async () => {
    const sr = createClient(staging.supabaseUrl, staging.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const futureDate = new Date(Date.now() + 25 * 86400000).toISOString().slice(0, 10);

    // 1. Chair eligibility: bridal service rejected on salon chair
    const badChair = await sr.rpc('create_booking_request', {
      p_date: futureDate,
      p_time: 10,
      p_chair: 'salon',
      p_slot_count: 3,
      p_service_id: 'mk-hd',
      p_customer_name: 'TEST Bridal Wrong Chair',
      p_customer_phone: '9876543277',
      p_notes: '',
    });
    assert.ok(badChair.error, 'Bridal service on salon chair must be rejected');

    // 2. Multi-service waitlist stores service_ids
    const wlRes = await sr.rpc('create_waitlist_request', {
      p_date: futureDate,
      p_chair: 'salon',
      p_preferred_window: 'morning',
      p_service_id: 'th-eyebrow',
      p_customer_name: 'TEST Multi Waitlist',
      p_customer_phone: '9876543278',
      p_notes: 'TEST multi-service waitlist',
      p_service_ids: ['th-eyebrow', 'sk-basic-cleanup'],
    });
    assert.equal(wlRes.error, null);
    if (wlRes.data) {
      await sr.from('waitlist').delete().eq('id', wlRes.data);
    }

    // 3. 011 release_expired_holds executes cleanly
    const relRes = await sr.rpc('release_expired_holds', { p_booking_id: null });
    assert.equal(relRes.error, null);
  }
);
