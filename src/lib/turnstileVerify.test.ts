import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { verifyTurnstileTokenServerSide } from './turnstileVerify';
import bookSlotHandler from '../../api/book-slot';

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

test('007 and 008 migrations enforce Turnstile bypass closure, slot_count, 2-hold cap, and admin RPCs', () => {
  const sql007 = fs.readFileSync(
    path.resolve('supabase/migrations/007_harden_booking_and_admin_rpcs.sql'),
    'utf8'
  );
  assert.match(sql007, /v_active_holds >= 2/);
  assert.match(sql007, /p_slot_count < v_db_slot_count/);
  assert.match(sql007, /unknown or unpublished/);
  assert.match(sql007, /CREATE OR REPLACE FUNCTION public\.reschedule_booking_pass\(/);
  assert.match(sql007, /CREATE OR REPLACE FUNCTION public\.admin_confirm_booking\(/);
  assert.match(sql007, /CREATE OR REPLACE FUNCTION public\.admin_reject_booking\(/);

  const sql008 = fs.readFileSync(
    path.resolve('supabase/migrations/008_revoke_direct_booking_rpc.sql'),
    'utf8'
  );
  assert.match(sql008, /REVOKE ALL ON FUNCTION .* FROM PUBLIC/);
  assert.match(sql008, /REVOKE ALL ON FUNCTION .* FROM anon/);
  assert.match(sql008, /REVOKE ALL ON FUNCTION .* FROM authenticated/);
  assert.match(sql008, /GRANT EXECUTE ON FUNCTION .* TO service_role/);
  assert.match(sql008, /CREATE OR REPLACE FUNCTION public\.admin_create_walkin_booking\(/);
  assert.match(sql008, /IF NOT public\.is_studio_admin\(\)/);
});

test('api/book-slot rejects requests when Turnstile secret is missing or token is empty', async () => {
  const prevSecret = process.env.TURNSTILE_SECRET_KEY;
  try {
    delete process.env.TURNSTILE_SECRET_KEY;
    let status1 = 0;
    let body1: unknown = null;
    await bookSlotHandler(
      { method: 'POST', body: {} },
      {
        status: (c) => ({
          json: (d) => {
            status1 = c;
            body1 = d;
          },
        }),
      }
    );
    assert.equal(status1, 503);
    assert.match(JSON.stringify(body1), /not configured/);

    process.env.TURNSTILE_SECRET_KEY = 'dummy-secret';
    let status2 = 0;
    let body2: unknown = null;
    await bookSlotHandler(
      { method: 'POST', body: { turnstileToken: '' } },
      {
        status: (c) => ({
          json: (d) => {
            status2 = c;
            body2 = d;
          },
        }),
      }
    );
    assert.equal(status2, 400);
    assert.match(JSON.stringify(body2), /CAPTCHA verification failed/);
  } finally {
    if (prevSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = prevSecret;
  }
});

test('browser src/ never references SUPABASE_SERVICE_ROLE_KEY or TURNSTILE_SECRET_KEY', () => {
  const bookingSvc = fs.readFileSync(path.resolve('src/lib/bookingService.ts'), 'utf8');
  assert.doesNotMatch(bookingSvc, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(bookingSvc, /TURNSTILE_SECRET_KEY/);
  assert.doesNotMatch(bookingSvc, /\.rpc\(\s*'create_booking_request'/);
});
