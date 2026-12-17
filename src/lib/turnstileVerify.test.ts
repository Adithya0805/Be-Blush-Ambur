import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { verifyTurnstileTokenServerSide } from './turnstileVerify';

test('verifyTurnstileTokenServerSide rejects missing secret or missing token', async () => {
  const noSecret = await verifyTurnstileTokenServerSide('tok', '');
  assert.equal(noSecret.ok, false);
  assert.deepEqual(noSecret.errorCodes, ['missing-secret-key']);

  const noToken = await verifyTurnstileTokenServerSide('', 'sec');
  assert.equal(noToken.ok, false);
  assert.deepEqual(noToken.errorCodes, ['missing-input-response']);
});

test('verifyTurnstileTokenServerSide validates Cloudflare siteverify response', async () => {
  const failFetch = (async () =>
    new Response(JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }), {
      status: 200,
    })) as typeof fetch;

  const failRes = await verifyTurnstileTokenServerSide('bad-token', 'secret', '1.2.3.4', failFetch);
  assert.equal(failRes.ok, false);
  assert.deepEqual(failRes.errorCodes, ['invalid-input-response']);

  const okFetch = (async () =>
    new Response(JSON.stringify({ success: true }), { status: 200 })) as typeof fetch;
  const okRes = await verifyTurnstileTokenServerSide('good-token', 'secret', '1.2.3.4', okFetch);
  assert.equal(okRes.ok, true);
  assert.deepEqual(okRes.errorCodes, []);
});

test('007_harden_booking_and_admin_rpcs.sql enforces slot_count, 2-hold cap, reschedule checks, and atomic admin RPCs', () => {
  const sql = fs.readFileSync(
    path.resolve('supabase/migrations/007_harden_booking_and_admin_rpcs.sql'),
    'utf8'
  );
  assert.match(sql, /v_active_holds >= 2/);
  assert.match(sql, /p_slot_count < v_db_slot_count/);
  assert.match(sql, /unknown or unpublished/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.reschedule_booking_pass\(/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.admin_confirm_booking\(/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.admin_reject_booking\(/);
  assert.match(sql, /IF NOT public\.is_studio_admin\(\)/);
});
