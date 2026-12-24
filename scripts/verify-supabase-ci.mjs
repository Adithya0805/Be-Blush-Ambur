import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import bookSlotHandler from '../api/book-slot.ts';

const apiUrl = process.env.SUPABASE_LOCAL_URL;
const anonKey = process.env.SUPABASE_LOCAL_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;
const dbUrl = process.env.SUPABASE_LOCAL_DB_URL;

if (!apiUrl || !anonKey || !serviceRoleKey || !dbUrl) {
  throw new Error('Missing ephemeral local CI Supabase environment variables.');
}

// Strict safety guard: refuse anything not pointing to loopback!
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(apiUrl)) {
  throw new Error(`SAFETY ABORT: Refusing non-local API URL: ${apiUrl}`);
}
if (!/(127\.0\.0\.1|localhost)/.test(dbUrl)) {
  throw new Error('SAFETY ABORT: Refusing non-local DB URL.');
}

const results = [];
function record(id, name, passed, detail) {
  results.push({ id, name, status: passed ? 'PASS' : 'FAIL', detail });
  console.log(`[${passed ? 'PASS' : 'FAIL'}] ${id}: ${name} — ${detail}`);
  if (!passed) {
    throw new Error(`Test failed: ${id} (${detail})`);
  }
}

async function invokeBookSlot(body, useV2Flag) {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevV2 = process.env.ENABLE_BOOKING_RPC_V2;
  process.env.SUPABASE_URL = apiUrl;
  process.env.SUPABASE_SERVICE_ROLE_KEY = serviceRoleKey;
  process.env.ENABLE_BOOKING_RPC_V2 = useV2Flag ? 'true' : 'false';

  let status = 0;
  let json = {};
  try {
    await bookSlotHandler(
      {
        method: 'POST',
        headers: { 'x-real-ip': '127.0.0.1' },
        body,
      },
      {
        setHeader: () => {},
        status: (code) => ({
          json: (data) => {
            status = code;
            json = data ?? {};
          },
        }),
      }
    );
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    if (prevV2 === undefined) delete process.env.ENABLE_BOOKING_RPC_V2;
    else process.env.ENABLE_BOOKING_RPC_V2 = prevV2;
  }
  return { status, body: json };
}

function getFutureDateKolkata(daysAhead = 3) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + daysAhead * 86_400_000));
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

const pgVersion = execFileSync('psql', [dbUrl, '-t', '-A', '-c', 'SHOW server_version;'], {
  encoding: 'utf8',
}).trim();

const adminSvc = createClient(apiUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anonClient = createClient(apiUrl, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const summary = {
  runId: process.env.CI_RUN_ID || 'local',
  timestamp: new Date().toISOString(),
  postgresVersion: pgVersion,
  tests: results,
};

try {
  // 1. Real GoTrue Auth: create synthetic admin + non-admin users & sign in
  const adminEmail = 'ci-admin@beblush.test';
  const userEmail = 'ci-user@beblush.test';
  const tempPassword = `CiTemp!${Date.now()}`;

  const { data: adminCreated, error: aErr } = await adminSvc.auth.admin.createUser({
    email: adminEmail,
    password: tempPassword,
    email_confirm: true,
  });
  if (aErr || !adminCreated?.user?.id) throw aErr ?? new Error('Failed to create admin user');

  const { data: userCreated, error: uErr } = await adminSvc.auth.admin.createUser({
    email: userEmail,
    password: tempPassword,
    email_confirm: true,
  });
  if (uErr || !userCreated?.user?.id) throw uErr ?? new Error('Failed to create non-admin user');

  const { error: promoteErr } = await adminSvc
    .from('admins')
    .insert({ user_id: adminCreated.user.id, email: adminEmail, role: 'owner' });
  if (promoteErr) throw promoteErr;

  const adminClient = createClient(apiUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: adminLoginErr } = await adminClient.auth.signInWithPassword({
    email: adminEmail,
    password: tempPassword,
  });
  if (adminLoginErr) throw adminLoginErr;

  const userClient = createClient(apiUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: userLoginErr } = await userClient.auth.signInWithPassword({
    email: userEmail,
    password: tempPassword,
  });
  if (userLoginErr) throw userLoginErr;

  record('CI-01', 'GoTrue Auth signup, login & admin mapping', true, 'admin + non-admin JWT sessions issued');

  // 2. Real Realtime WebSocket subscription check (verify publication + wait for Postgres subscription ready)
  const pubCheck = execFileSync(
    'psql',
    [
      dbUrl,
      '-t',
      '-A',
      '-c',
      "SELECT count(*) FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'services';",
    ],
    { encoding: 'utf8' }
  ).trim();
  const walLevel = execFileSync('psql', [dbUrl, '-t', '-A', '-c', 'SHOW wal_level;'], {
    encoding: 'utf8',
  }).trim();
  console.log(`Realtime DB check: wal_level=${walLevel}, services_in_publication=${pubCheck}`);

  let realtimeReceived = false;
  let realtimeSubStatus = 'pending';
  const realtimeSubHistory = [];
  const realtimeSystemMessages = [];
  let resolveRt;
  let resolveSub;
  let resolvePgReady;
  const rtPromise = new Promise((resolve) => {
    resolveRt = resolve;
  });
  const subPromise = new Promise((resolve) => {
    resolveSub = resolve;
  });
  const pgReadyPromise = new Promise((resolve) => {
    resolvePgReady = resolve;
  });
  const rtChannel = anonClient
    .channel('ci-services-watch')
    .on('system', {}, (payload) => {
      const msg = `${payload?.status ?? 'unknown'}:${payload?.message ?? ''}`;
      realtimeSystemMessages.push(msg);
      console.log(`Realtime system event: ${JSON.stringify(payload)}`);
      if (
        payload?.status === 'ok' &&
        typeof payload?.message === 'string' &&
        payload.message.toLowerCase().includes('subscribed')
      ) {
        resolvePgReady(true);
      }
    })
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'services' },
      (payload) => {
        if (payload?.new?.id === 'ci-hydra-ta') {
          realtimeReceived = true;
          resolveRt(true);
        }
      }
    )
    .subscribe((status, err) => {
      realtimeSubStatus = status;
      realtimeSubHistory.push(err ? `${status}(${err.message})` : status);
      if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        resolveSub(status);
      }
    });

  await Promise.race([subPromise, new Promise((r) => setTimeout(r, 15000))]);
  if (realtimeSubStatus === 'SUBSCRIBED') {
    await Promise.race([pgReadyPromise, new Promise((r) => setTimeout(r, 5000))]);
  }
  console.log(
    `Realtime channel before INSERT: status=${realtimeSubStatus}, history=${realtimeSubHistory.join('->')}, system=${realtimeSystemMessages.join('|') || 'none'}`
  );

  // 3. Anonymous & non-admin RPC rejections via actual PostgREST
  const { error: anonPubErr } = await anonClient.rpc('admin_publish_catalogue_changes', {
    p_request_id: 'ci_anon_pub',
    p_changes: [],
  });
  record('CI-02', 'PostgREST anon publish rejection', Boolean(anonPubErr), `code=${anonPubErr?.code ?? 'none'}`);

  const { error: nonAdminPubErr } = await userClient.rpc('admin_publish_catalogue_changes', {
    p_request_id: 'ci_user_pub',
    p_changes: [],
  });
  record(
    'CI-03',
    'PostgREST non-admin publish rejection',
    Boolean(nonAdminPubErr && nonAdminPubErr.code === '42501'),
    `code=${nonAdminPubErr?.code ?? 'none'}`
  );

  const { error: directV2Err } = await userClient.rpc('create_booking_request_v2', {
    p_date: getFutureDateKolkata(3),
    p_time: 11,
    p_chair: 'salon',
    p_slot_count: 1,
    p_service_id: 'sk-hydrafacial',
    p_customer_name: 'Bad Direct',
    p_customer_phone: '9000011111',
    p_expected_price_inr: 1500,
    p_expected_duration_minutes: 60,
    p_expected_services: [],
  });
  record(
    'CI-04',
    'PostgREST authenticated blocked from direct create_booking_request_v2',
    Boolean(directV2Err),
    `code=${directV2Err?.code ?? 'none'}`
  );

  // 4. Atomic catalogue publish (create Tamil service) + durable idempotency + Realtime propagation
  const createChanges = [
    {
      kind: 'create',
      id: 'ci-hydra-ta',
      after: {
        id: 'ci-hydra-ta',
        category_id: 'skincare',
        category_label: 'Skincare',
        subgroup_title: 'Facials',
        name: 'CI Hydra Glow',
        name_ta: 'சிஐ ஹைட்ரா ஃபேஷியல்',
        price: 1500,
        is_onwards: false,
        booking_service_id: 'hydrafacial',
        estimated_minutes: 60,
        is_regular_essential: true,
        is_effective_pick: false,
        published: true,
        sort_order: 15,
      },
    },
  ];
  const { data: pub1, error: pub1Err } = await adminClient.rpc('admin_publish_catalogue_changes', {
    p_request_id: 'ci_pub_create_001',
    p_changes: createChanges,
  });
  assert.ifError(pub1Err);
  assert.equal(pub1.affected_count, 1);
  assert.equal(pub1.services[0].name_ta, 'சிஐ ஹைட்ரா ஃபேஷியல்');

  const { data: pub2, error: pub2Err } = await adminClient.rpc('admin_publish_catalogue_changes', {
    p_request_id: 'ci_pub_create_001',
    p_changes: createChanges,
  });
  assert.ifError(pub2Err);
  record(
    'CI-05',
    'Atomic publish + Tamil UTF-8 + durable idempotency via PostgREST',
    deepEqual(pub1, pub2),
    `affected=${pub1.affected_count}, exactEqual=${deepEqual(pub1, pub2)}`
  );

  await Promise.race([rtPromise, new Promise((r) => setTimeout(r, 10000))]);
  const statusBeforeRemove = realtimeSubStatus;
  const historyBeforeRemove = realtimeSubHistory.join('->');
  const systemBeforeRemove = realtimeSystemMessages.join('|') || 'none';
  await anonClient.removeChannel(rtChannel);
  record(
    'CI-06',
    'Realtime postgres_changes propagation on services INSERT',
    realtimeReceived,
    `status=${statusBeforeRemove}, history=${historyBeforeRemove}, pubCount=${pubCheck}, wal=${walLevel}, system=${systemBeforeRemove}, eventReceived=${realtimeReceived}`
  );

  // 5. Real /api/book-slot V1 legacy compatibility & V2 snapshot enforcement + recovery
  const bookDate = getFutureDateKolkata(4);
  const v1Res = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 10,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI Legacy Guest',
      p_customer_phone: '9111100001',
      p_notes: '',
      p_idempotency_key: 'ci_legacy_idem_001',
    },
    false
  );
  record(
    'CI-07',
    'api/book-slot legacy mode (ENABLE_BOOKING_RPC_V2=false)',
    v1Res.status === 200 && Boolean(v1Res.body?.data?.id),
    `http=${v1Res.status}`
  );

  // V2 rejects missing snapshot with HTTP 400
  const v2Missing = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 12,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI V2 Guest',
      p_customer_phone: '9222200002',
      p_notes: '',
      p_idempotency_key: 'ci_v2_missing_001',
    },
    true
  );
  record('CI-08', 'api/book-slot V2 rejects missing snapshot (HTTP 400)', v2Missing.status === 400, `http=${v2Missing.status}`);

  // V2 rejects stale price snapshot with HTTP 409 CATALOGUE_CHANGED
  const v2Stale = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 12,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI V2 Guest',
      p_customer_phone: '9222200002',
      p_notes: '',
      p_idempotency_key: 'ci_v2_stale_001',
      p_expected_price_inr: 999,
      p_expected_duration_minutes: 60,
      p_expected_services: [{ id: 'ci-hydra-ta', price: 999, is_onwards: false, estimated_minutes: 60 }],
    },
    true
  );
  record(
    'CI-09',
    'api/book-slot V2 rejects stale price (HTTP 409 CATALOGUE_CHANGED)',
    v2Stale.status === 409 && v2Stale.body?.code === 'CATALOGUE_CHANGED',
    `http=${v2Stale.status}, code=${v2Stale.body?.code ?? 'none'}`
  );

  // V2 succeeds with accepted snapshot and recovers original booking after price increase
  const v2Payload = {
    p_date: bookDate,
    p_time: 12,
    p_chair: 'salon',
    p_slot_count: 1,
    p_service_id: 'ci-hydra-ta',
    p_customer_name: 'CI V2 Guest',
    p_customer_phone: '9222200002',
    p_notes: '',
    p_idempotency_key: 'ci_v2_ok_001',
    p_expected_price_inr: 1500,
    p_expected_duration_minutes: 60,
    p_expected_services: [{ id: 'ci-hydra-ta', price: 1500, is_onwards: false, estimated_minutes: 60 }],
  };
  const v2Ok = await invokeBookSlot(v2Payload, true);
  assert.equal(v2Ok.status, 200);

  // Raise service price via atomic RPC
  const rev = pub1.services[0].revision_token;
  const { error: bumpErr } = await adminClient.rpc('admin_publish_catalogue_changes', {
    p_request_id: 'ci_pub_bump_002',
    p_changes: [
      {
        kind: 'update',
        id: 'ci-hydra-ta',
        expected: { ...createChanges[0].after, revision_token: rev },
        after: { ...createChanges[0].after, price: 2100 },
      },
    ],
  });
  assert.ifError(bumpErr);

  // Retry original V2 request after price changed -> must recover exact original booking at ₹1,500
  const v2Retry = await invokeBookSlot(v2Payload, true);
  record(
    'CI-10',
    'api/book-slot V2 lost-response recovery after price increase',
    v2Retry.status === 200 &&
      v2Retry.body?.data?.id === v2Ok.body?.data?.id &&
      v2Retry.body?.data?.price_label === '₹1,500',
    `http=${v2Retry.status}, sameId=${v2Retry.body?.data?.id === v2Ok.body?.data?.id}, label=${v2Retry.body?.data?.price_label}`
  );

  // Feature-flag rollback check: legacy attempt still recovers cleanly when V2 flag flips back to false
  const v1RetryAfterFlip = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 10,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI Legacy Guest',
      p_customer_phone: '9111100001',
      p_notes: '',
      p_idempotency_key: 'ci_legacy_idem_001',
    },
    false
  );
  record(
    'CI-11',
    'Legacy booking idempotency survives V2 flag rollback (V1 -> V1)',
    v1RetryAfterFlip.status === 200 && v1RetryAfterFlip.body?.data?.id === v1Res.body?.data?.id,
    `http=${v1RetryAfterFlip.status}, sameId=${v1RetryAfterFlip.body?.data?.id === v1Res.body?.data?.id}`
  );

  // CI-14: Cross-version recovery — V1 booking created before activation, retried after V2 activation
  // (after price was already raised from ₹1,500 to ₹2,100; must recover original ₹1,500 booking!)
  const v1ToV2WithSnap = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 10,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI Legacy Guest',
      p_customer_phone: '9111100001',
      p_notes: '',
      p_idempotency_key: 'ci_legacy_idem_001',
      p_expected_price_inr: 2100,
      p_expected_duration_minutes: 60,
      p_expected_services: [{ id: 'ci-hydra-ta', price: 2100, is_onwards: false, estimated_minutes: 60 }],
    },
    true
  );
  const v1ToV2NoSnap = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 10,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI Legacy Guest',
      p_customer_phone: '9111100001',
      p_notes: '',
      p_idempotency_key: 'ci_legacy_idem_001',
    },
    true
  );
  record(
    'CI-14',
    'Cross-version recovery: V1 booking recovered after V2 activation (with & without snapshot)',
    v1ToV2WithSnap.status === 200 &&
      v1ToV2WithSnap.body?.data?.id === v1Res.body?.data?.id &&
      v1ToV2WithSnap.body?.data?.price_label === '₹1,500' &&
      v1ToV2NoSnap.status === 200 &&
      v1ToV2NoSnap.body?.data?.id === v1Res.body?.data?.id &&
      v1ToV2NoSnap.body?.data?.price_label === '₹1,500',
    `withSnapHttp=${v1ToV2WithSnap.status}, noSnapHttp=${v1ToV2NoSnap.status}, sameId=${v1ToV2WithSnap.body?.data?.id === v1Res.body?.data?.id && v1ToV2NoSnap.body?.data?.id === v1Res.body?.data?.id}, price=${v1ToV2WithSnap.body?.data?.price_label}`
  );

  // CI-15: Cross-version recovery — V2 booking created before rollback, retried after V2 deactivation
  const v2ToV1WithSnap = await invokeBookSlot(v2Payload, false);
  const v2ToV1NoSnap = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 12,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI V2 Guest',
      p_customer_phone: '9222200002',
      p_notes: '',
      p_idempotency_key: 'ci_v2_ok_001',
    },
    false
  );
  record(
    'CI-15',
    'Cross-version recovery: V2 booking recovered after V2 deactivation (with & without snapshot)',
    v2ToV1WithSnap.status === 200 &&
      v2ToV1WithSnap.body?.data?.id === v2Ok.body?.data?.id &&
      v2ToV1WithSnap.body?.data?.price_label === '₹1,500' &&
      v2ToV1NoSnap.status === 200 &&
      v2ToV1NoSnap.body?.data?.id === v2Ok.body?.data?.id &&
      v2ToV1NoSnap.body?.data?.price_label === '₹1,500',
    `withSnapHttp=${v2ToV1WithSnap.status}, noSnapHttp=${v2ToV1NoSnap.status}, sameId=${v2ToV1WithSnap.body?.data?.id === v2Ok.body?.data?.id && v2ToV1NoSnap.body?.data?.id === v2Ok.body?.data?.id}, price=${v2ToV1NoSnap.body?.data?.price_label}`
  );

  // CI-16: Different payload reusing an existing idempotency key MUST be rejected (HTTP 409) across transitions
  const conflictV1ToV2 = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 14,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI Legacy Guest',
      p_customer_phone: '9111100001',
      p_notes: '',
      p_idempotency_key: 'ci_legacy_idem_001',
      p_expected_price_inr: 2100,
      p_expected_duration_minutes: 60,
      p_expected_services: [{ id: 'ci-hydra-ta', price: 2100, is_onwards: false, estimated_minutes: 60 }],
    },
    true
  );
  const conflictV2ToV1Base = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 15,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI V2 Guest',
      p_customer_phone: '9222200002',
      p_notes: '',
      p_idempotency_key: 'ci_v2_ok_001',
    },
    false
  );
  const conflictV2ToV1Snap = await invokeBookSlot(
    {
      ...v2Payload,
      p_expected_price_inr: 2100,
      p_expected_services: [{ id: 'ci-hydra-ta', price: 2100, is_onwards: false, estimated_minutes: 60 }],
    },
    false
  );
  const newNoSnapUnderV2 = await invokeBookSlot(
    {
      p_date: bookDate,
      p_time: 17,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'ci-hydra-ta',
      p_customer_name: 'CI Brand New Guest',
      p_customer_phone: '9333300003',
      p_notes: '',
      p_idempotency_key: 'ci_brand_new_no_snap_001',
    },
    true
  );
  record(
    'CI-16',
    'Conflicting payload rejected across V1/V2 transitions & new V2 still requires snapshot',
    conflictV1ToV2.status === 409 &&
      conflictV2ToV1Base.status === 409 &&
      conflictV2ToV1Snap.status === 409 &&
      newNoSnapUnderV2.status === 400,
    `v1ToV2Conflict=${conflictV1ToV2.status}, v2ToV1BaseConflict=${conflictV2ToV1Base.status}, v2ToV1SnapConflict=${conflictV2ToV1Snap.status}, newV2NoSnap=${newNoSnapUnderV2.status}`
  );

  // CI-17: New V1 booking created WITH V2 snapshot fields supplied (flag disabled)
  // must store baseRequestHash and recover cleanly both while flag is off and
  // after V2 activation (HTTP 200, same ID, preserved historical price, 1 row).
  const ci17PayloadWithSnap = {
    p_date: bookDate,
    p_time: 18,
    p_chair: 'salon',
    p_slot_count: 1,
    p_service_id: 'ci-hydra-ta',
    p_customer_name: 'CI Snap V1 Guest',
    p_customer_phone: '9444400004',
    p_notes: '',
    p_idempotency_key: 'ci_v1_with_snap_001',
    p_expected_price_inr: 2100,
    p_expected_duration_minutes: 60,
    p_expected_services: [{ id: 'ci-hydra-ta', price: 2100, is_onwards: false, estimated_minutes: 60 }],
  };
  const ci17PayloadNoSnap = {
    p_date: bookDate,
    p_time: 18,
    p_chair: 'salon',
    p_slot_count: 1,
    p_service_id: 'ci-hydra-ta',
    p_customer_name: 'CI Snap V1 Guest',
    p_customer_phone: '9444400004',
    p_notes: '',
    p_idempotency_key: 'ci_v1_with_snap_001',
  };
  // Use a dedicated test IP header so CI-17 tests idempotency rather than hitting
  // the 15/15m IP rate limit already consumed by CI-07..CI-16 on 127.0.0.1.
  const invokeWithIp = async (body, useV2Flag, ip) => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevV2 = process.env.ENABLE_BOOKING_RPC_V2;
    process.env.SUPABASE_URL = apiUrl;
    process.env.SUPABASE_SERVICE_ROLE_KEY = serviceRoleKey;
    process.env.ENABLE_BOOKING_RPC_V2 = useV2Flag ? 'true' : 'false';
    let status = 0;
    let json = {};
    try {
      await bookSlotHandler(
        { method: 'POST', headers: { 'x-real-ip': ip }, body },
        {
          setHeader: () => {},
          status: (code) => ({
            json: (data) => {
              status = code;
              json = data ?? {};
            },
          }),
        }
      );
    } finally {
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
      if (prevV2 === undefined) delete process.env.ENABLE_BOOKING_RPC_V2;
      else process.env.ENABLE_BOOKING_RPC_V2 = prevV2;
    }
    return { status, body: json };
  };

  const ci17Created = await invokeWithIp(ci17PayloadWithSnap, false, '127.0.0.2');
  const ci17RetryV1NoSnap = await invokeWithIp(ci17PayloadNoSnap, false, '127.0.0.2');
  const ci17RetryV2WithSnap = await invokeWithIp(ci17PayloadWithSnap, true, '127.0.0.2');
  const ci17RetryV2NoSnap = await invokeWithIp(ci17PayloadNoSnap, true, '127.0.0.2');

  const ci17BookingCount = Number(
    execFileSync(
      'psql',
      [
        dbUrl,
        '-t',
        '-A',
        '-c',
        "SELECT count(*) FROM public.bookings WHERE customer_phone = public.normalize_indian_phone('9444400004');",
      ],
      { encoding: 'utf8' }
    ).trim()
  );
  const ci17StoredContract = execFileSync(
    'psql',
    [
      dbUrl,
      '-t',
      '-A',
      '-c',
      "SELECT contract_version FROM public.booking_idempotency WHERE idempotency_key = 'ci_v1_with_snap_001';",
    ],
    { encoding: 'utf8' }
  ).trim();

  record(
    'CI-17',
    'New V1 booking with snapshots stores baseRequestHash & recovers under V1 and V2',
    ci17Created.status === 200 &&
      ci17RetryV1NoSnap.status === 200 &&
      ci17RetryV2WithSnap.status === 200 &&
      ci17RetryV2NoSnap.status === 200 &&
      ci17RetryV1NoSnap.body?.data?.id === ci17Created.body?.data?.id &&
      ci17RetryV2WithSnap.body?.data?.id === ci17Created.body?.data?.id &&
      ci17RetryV2NoSnap.body?.data?.id === ci17Created.body?.data?.id &&
      ci17Created.body?.data?.price_label === '₹2,100' &&
      ci17RetryV1NoSnap.body?.data?.price_label === '₹2,100' &&
      ci17RetryV2WithSnap.body?.data?.price_label === '₹2,100' &&
      ci17RetryV2NoSnap.body?.data?.price_label === '₹2,100' &&
      ci17BookingCount === 1 &&
      ci17StoredContract === 'v1',
    `statuses=${ci17Created.status}/${ci17RetryV1NoSnap.status}/${ci17RetryV2WithSnap.status}/${ci17RetryV2NoSnap.status}, bookingCount=${ci17BookingCount}, contract=${ci17StoredContract}, price=${ci17RetryV2WithSnap.body?.data?.price_label}`
  );

  // 6. Atomic admin reschedule via PostgREST + failure preservation
  const bookingId = v2Ok.body.data.id;
  const { data: reschOk, error: reschErr } = await adminClient.rpc('admin_reschedule_booking', {
    p_booking_id: bookingId,
    p_new_date: bookDate,
    p_new_time: 16,
    p_new_chair: 'salon',
  });
  assert.ifError(reschErr);
  const { error: reschBadErr } = await adminClient.rpc('admin_reschedule_booking', {
    p_booking_id: bookingId,
    p_new_date: bookDate,
    p_new_time: 22,
    p_new_chair: 'salon',
  });
  const { data: preservedSlots } = await adminClient
    .from('booking_slots')
    .select('time')
    .eq('booking_id', bookingId);
  record(
    'CI-12',
    'Atomic admin reschedule + failed move preservation via PostgREST',
    reschOk?.time === 16 && Boolean(reschBadErr) && preservedSlots?.[0]?.time === 16,
    `movedTo=${reschOk?.time}, preserved=${preservedSlots?.[0]?.time}`
  );

  // 7. Apply candidate 016 and verify direct admin table writes are denied while RPC succeeds
  const sql016 = fs.readFileSync(
    path.resolve('docs/v3/sql/staging-candidates/016_revoke_direct_services_writes.sql'),
    'utf8'
  );
  execFileSync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1', '-c', sql016], { stdio: 'inherit' });

  const { error: directUpdateErr } = await adminClient
    .from('services')
    .update({ price: 1 })
    .eq('id', 'ci-hydra-ta');

  const { data: svcAfterBump } = await adminClient
    .from('services')
    .select('price, updated_at')
    .eq('id', 'ci-hydra-ta')
    .single();
  const revTokenRaw = execFileSync(
    'psql',
    [
      dbUrl,
      '-t',
      '-A',
      '-c',
      `SELECT to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') FROM public.services WHERE id = 'ci-hydra-ta';`,
    ],
    { encoding: 'utf8' }
  ).trim();

  const { data: rpcAfter016, error: rpcAfter016Err } = await adminClient.rpc(
    'admin_publish_catalogue_changes',
    {
      p_request_id: 'ci_pub_after_016_003',
      p_changes: [
        {
          kind: 'update',
          id: 'ci-hydra-ta',
          expected: { ...createChanges[0].after, price: 2100, revision_token: revTokenRaw },
          after: { ...createChanges[0].after, price: 2250 },
        },
      ],
    }
  );
  record(
    'CI-13',
    'Candidate 016 blocks direct admin writes while RPC publish succeeds',
    Boolean(directUpdateErr) && !rpcAfter016Err && rpcAfter016?.affected_count === 1,
    `directErrCode=${directUpdateErr?.code ?? 'none'}, rpcPrice=${rpcAfter016?.services?.[0]?.price}`
  );

  summary.status = 'PASS';
  summary.passed = results.filter((r) => r.status === 'PASS').length;
  summary.failed = results.filter((r) => r.status === 'FAIL').length;
} catch (err) {
  summary.status = 'FAIL';
  summary.error = err instanceof Error ? err.message : String(err);
  summary.passed = results.filter((r) => r.status === 'PASS').length;
  summary.failed = results.filter((r) => r.status === 'FAIL').length;
  throw err;
} finally {
  fs.writeFileSync('supabase-ci-report.json', JSON.stringify(summary, null, 2));
}
