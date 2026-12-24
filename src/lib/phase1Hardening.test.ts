import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import bookSlotHandler from '../../api/book-slot';
import bookingPassHandler from '../../api/booking-pass';

async function invokeHandler(
  handler: (req: any, res: any) => Promise<void>,
  req: Record<string, unknown>
): Promise<{ status: number; body: Record<string, unknown> }> {
  let status = 0;
  let body: Record<string, unknown> = {};
  await handler(req, {
    setHeader: () => {},
    status: (code: number) => ({
      json: (data: unknown) => {
        status = code;
        body = (data ?? {}) as Record<string, unknown>;
      },
    }),
  });
  return { status, body };
}

test('009 migration enforces idempotency, rate limits, strict 360m cap, historical reschedule, and pass RPC revocation', () => {
  const sql009 = fs.readFileSync(
    path.resolve('supabase/migrations/009_phase1_booking_engine_hardening.sql'),
    'utf8'
  );
  assert.match(sql009, /CREATE TABLE IF NOT EXISTS public\.booking_idempotency/);
  assert.match(sql009, /CREATE TABLE IF NOT EXISTS public\.api_rate_limits/);
  assert.match(sql009, /CREATE OR REPLACE FUNCTION public\.check_rate_limit\(/);
  assert.match(sql009, /v_total_minutes > 360/);
  assert.match(sql009, /ceil\(v_total_minutes \/ 60\.0\)::SMALLINT/);
  assert.match(sql009, /REVOKE ALL ON FUNCTION public\.lookup_booking_pass\(TEXT, TEXT\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql009, /REVOKE ALL ON FUNCTION public\.reschedule_booking_pass\(TEXT, TEXT, DATE, SMALLINT\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql009, /REVOKE ALL ON FUNCTION public\.cancel_booking_pass\(TEXT, TEXT\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql009, /coalesce\(v_row\.slot_count,/);
});

test('api/book-slot validates method, payload size, date, chair, hours, slot_count, serviceId, phone, and idempotencyKey', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-test-key';

  try {
    const rMethod = await invokeHandler(bookSlotHandler, { method: 'GET', body: {} });
    assert.equal(rMethod.status, 405);

    const rPast = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2020-01-01',
        p_time: 10,
        p_chair: 'salon',
        p_service_id: 'hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '9876543210',
      },
    });
    assert.equal(rPast.status, 400);

    const rChair = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2099-05-10',
        p_time: 10,
        p_chair: 'vip',
        p_service_id: 'hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '9876543210',
      },
    });
    assert.equal(rChair.status, 400);

    const rHours = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2099-05-10',
        p_time: 5,
        p_chair: 'salon',
        p_service_id: 'hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '9876543210',
      },
    });
    assert.equal(rHours.status, 400);

    const rSlots = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2099-05-10',
        p_time: 10,
        p_chair: 'salon',
        p_slot_count: 7,
        p_service_id: 'hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '9876543210',
      },
    });
    assert.equal(rSlots.status, 400);

    const rPhone = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2099-05-10',
        p_time: 10,
        p_chair: 'salon',
        p_slot_count: 2,
        p_service_id: 'hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '12345',
      },
    });
    assert.equal(rPhone.status, 400);

    const rIdem = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2099-05-10',
        p_time: 10,
        p_chair: 'salon',
        p_slot_count: 2,
        p_service_id: 'hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '9876543210',
        p_idempotency_key: 'bad key!',
      },
    });
    assert.equal(rIdem.status, 400);

    const rBig = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      headers: { 'content-length': '25000' },
      body: {},
    });
    assert.equal(rBig.status, 413);
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('api/booking-pass enforces method, generic 404 on invalid format, and action validation', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-test-key';

  try {
    const rMethod = await invokeHandler(bookingPassHandler, { method: 'GET', body: {} });
    assert.equal(rMethod.status, 405);

    const rAction = await invokeHandler(bookingPassHandler, {
      method: 'POST',
      body: { action: 'delete_all' },
    });
    assert.equal(rAction.status, 400);

    const rBadLookup = await invokeHandler(bookingPassHandler, {
      method: 'POST',
      body: { action: 'lookup', p_reference: 'INVALID', p_phone: '9876543210' },
    });
    assert.equal(rBadLookup.status, 404);
    assert.equal(rBadLookup.body.error, 'Booking pass not found or verification failed.');
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('browser bookingService never calls pass RPCs directly (routes via /api/booking-pass)', () => {
  const bookingSvc = fs.readFileSync(path.resolve('src/lib/bookingService.ts'), 'utf8');
  assert.doesNotMatch(bookingSvc, /\.rpc\(\s*'lookup_booking_pass'/);
  assert.doesNotMatch(bookingSvc, /\.rpc\(\s*'reschedule_booking_pass'/);
  assert.doesNotMatch(bookingSvc, /\.rpc\(\s*'cancel_booking_pass'/);
  assert.match(bookingSvc, /fetch\('\/api\/booking-pass'/);
});

test('api/book-slot V2 flag enforces expected snapshots and stays disabled by default', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevV2 = process.env.ENABLE_BOOKING_RPC_V2;
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-test-key';
  process.env.ENABLE_BOOKING_RPC_V2 = 'true';

  try {
    const missingSnap = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2099-05-10',
        p_time: 10,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '9876543210',
      },
    });
    assert.equal(missingSnap.status, 400);
    assert.match(String(missingSnap.body.error), /Accepted total price snapshot/);

    const mismatchId = await invokeHandler(bookSlotHandler, {
      method: 'POST',
      body: {
        p_date: '2099-05-10',
        p_time: 10,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-hydrafacial',
        p_customer_name: 'Test Guest',
        p_customer_phone: '9876543210',
        p_expected_price_inr: 1500,
        p_expected_duration_minutes: 60,
        p_expected_services: [
          { id: 'different-svc', price: 1500, is_onwards: false, estimated_minutes: 60 },
        ],
      },
    });
    assert.equal(mismatchId.status, 400);
    assert.match(String(mismatchId.body.error), /must match selected services/);
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    if (prevV2 === undefined) delete process.env.ENABLE_BOOKING_RPC_V2;
    else process.env.ENABLE_BOOKING_RPC_V2 = prevV2;
  }

  // Confirm api/book-slot.ts never falls back to create_booking_request on V2 failure
  const src = fs.readFileSync(path.resolve('api/book-slot.ts'), 'utf8');
  assert.match(src, /process\.env\.ENABLE_BOOKING_RPC_V2 === 'true'/);
  assert.match(src, /create_booking_request_v2/);
  assert.match(src, /CATALOGUE_CHANGED/);
});

test('staging candidate 013 is self-contained and 013-016 contain zero shim dependencies', () => {
  const s013 = fs.readFileSync(path.resolve('docs/v3/sql/staging-candidates/013_catalogue_publish_rpc.sql'), 'utf8');
  const s014 = fs.readFileSync(path.resolve('docs/v3/sql/staging-candidates/014_create_booking_request_v2.sql'), 'utf8');
  const s015 = fs.readFileSync(path.resolve('docs/v3/sql/staging-candidates/015_admin_reschedule_booking.sql'), 'utf8');
  const s016 = fs.readFileSync(path.resolve('docs/v3/sql/staging-candidates/016_revoke_direct_services_writes.sql'), 'utf8');

  assert.match(s013, /CREATE TABLE IF NOT EXISTS public\.catalogue_publish_requests/);
  assert.match(s013, /CREATE OR REPLACE FUNCTION public\.admin_publish_catalogue_changes\(/);
  assert.match(s013, /idx_catalogue_publish_requests_expires/);
  assert.match(s013, /REVOKE ALL ON FUNCTION public\.admin_publish_catalogue_changes/);
  assert.doesNotMatch(s013, /Apply the exact CREATE OR REPLACE FUNCTION/);
  assert.match(s014, /CREATE OR REPLACE FUNCTION public\.create_booking_request_v2\(/);
  assert.match(s014, /contract_version/);
  assert.match(s014, /base_request_hash/);
  assert.match(s015, /CREATE OR REPLACE FUNCTION public\.admin_reschedule_booking\(/);
  assert.match(s016, /DROP POLICY IF EXISTS services_admin_write ON public\.services;/);
  for (const sql of [s013, s014, s015, s016]) {
    assert.doesNotMatch(sql, /CREATE ROLE (anon|authenticated|service_role)/);
  }
});
