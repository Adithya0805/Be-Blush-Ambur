import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import bookSlotHandler from '../../api/book-slot';

test('007 and 008 migrations enforce slot_count, 2-hold cap, RPC revocation, and admin RPCs', () => {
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

test('api/book-slot rejects non-POST and missing server Supabase credentials', async () => {
  let status1 = 0;
  await bookSlotHandler(
    { method: 'GET', body: {} },
    { status: (c) => ({ json: () => { status1 = c; } }) }
  );
  assert.equal(status1, 405);

  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    let status2 = 0;
    await bookSlotHandler(
      { method: 'POST', body: {} },
      { status: (c) => ({ json: () => { status2 = c; } }) }
    );
    assert.equal(status2, 500);
  } finally {
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('browser src/ never references SUPABASE_SERVICE_ROLE_KEY or direct create_booking_request', () => {
  const bookingSvc = fs.readFileSync(path.resolve('src/lib/bookingService.ts'), 'utf8');
  assert.doesNotMatch(bookingSvc, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(bookingSvc, /\.rpc\(\s*'create_booking_request'/);
});
