import { createClient } from '@supabase/supabase-js';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const execFileAsync = promisify(execFile);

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

function psql(sql) {
  return execFileSync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

async function psqlAsync(sql) {
  try {
    const { stdout } = await execFileAsync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql], {
      encoding: 'utf8',
    });
    return { ok: true, stdout: stdout.trim(), stderr: '' };
  } catch (err) {
    return {
      ok: false,
      stdout: String(err.stdout ?? '').trim(),
      stderr: String(err.stderr ?? err.message ?? '').trim(),
    };
  }
}

function istOffsetDate(daysAhead) {
  const ist = new Date(Date.now() + 5.5 * 3600_000 + daysAhead * 86400_000);
  return ist.toISOString().slice(0, 10);
}

function istNowDateAndHour() {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  return {
    date: ist.toISOString().slice(0, 10),
    hour: ist.getUTCHours(),
  };
}

function writeReport(status) {
  const outDir = path.resolve('docs/v3/ci-reports');
  fs.mkdirSync(outDir, { recursive: true });
  const pgVersion = psql('SHOW server_version;');
  fs.writeFileSync(
    path.join(outDir, 'dr03-pg17-integration-report.json'),
    JSON.stringify(
      {
        status,
        runId: process.env.CI_RUN_ID || 'local',
        postgresVersion: pgVersion,
        timestamp: new Date().toISOString(),
        total: results.length,
        passed: results.filter((r) => r.status === 'PASS').length,
        failed: results.filter((r) => r.status === 'FAIL').length,
        tests: results,
      },
      null,
      2
    )
  );
}

async function main() {
  const adminDb = createClient(apiUrl, serviceRoleKey, { auth: { persistSession: false } });
  const anonClient = createClient(apiUrl, anonKey, { auth: { persistSession: false } });

  // 0. Create synthetic auth users (Admin 1, Admin 2, Non-Admin)
  const makeUser = async (email, password) => {
    const { data, error } = await adminDb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) throw new Error(`createUser ${email} failed: ${error?.message}`);
    return data.user.id;
  };

  const admin1Id = await makeUser('dr03-admin1@beblush.test', 'Dr03Admin1!Test');
  const admin2Id = await makeUser('dr03-admin2@beblush.test', 'Dr03Admin2!Test');
  const userId = await makeUser('dr03-user@beblush.test', 'Dr03User!Test');

  psql(`
    INSERT INTO public.admins (user_id, email, role) VALUES
      ('${admin1Id}', 'dr03-admin1@beblush.test', 'owner'),
      ('${admin2Id}', 'dr03-admin2@beblush.test', 'manager')
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.categories (id, short_label, title)
    VALUES ('dr03-cat', 'DR03', 'DR03 Integration') ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.services (id, category_id, category_label, name, name_ta, price, price_display, estimated_minutes, published, sort_order)
    VALUES
      ('dr03-facial', 'dr03-cat', 'DR03', 'DR03 Hydra Facial', 'டிஆர்03 ஹைட்ரா', 1800, '₹1,800', 90, TRUE, 1),
      ('dr03-thread', 'dr03-cat', 'DR03', 'DR03 Threading', 'டிஆர்03 த்ரெடிங்', 100, '₹100', 15, TRUE, 2),
      ('dr03-comp', 'dr03-cat', 'DR03', 'DR03 Consultation', 'டிஆர்03 ஆலோசனை', 0, '₹0', 30, TRUE, 3),
      ('mk-dr03-bridal', 'dr03-cat', 'DR03', 'DR03 Bridal Makeup', 'டிஆர்03 மணப்பெண்', 15000, '₹15,000', 180, TRUE, 4)
    ON CONFLICT (id) DO NOTHING;
  `);

  const signIn = async (email, password) => {
    const client = createClient(apiUrl, anonKey, { auth: { persistSession: false } });
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || !data.session) throw new Error(`signIn ${email} failed: ${error?.message}`);
    return client;
  };

  const admin1 = await signIn('dr03-admin1@beblush.test', 'Dr03Admin1!Test');
  const admin2 = await signIn('dr03-admin2@beblush.test', 'Dr03Admin2!Test');
  const nonAdmin = await signIn('dr03-user@beblush.test', 'Dr03User!Test');

  const futureDate = istOffsetDate(12);
  const pastDate = istOffsetDate(-2);
  const holidayDate = istOffsetDate(15);
  const blockedDate = istOffsetDate(16);

  // DR03-01: Schema & PG17 check
  const pgVerNum = Number(psql('SHOW server_version_num;'));
  record('DR03-01', 'PG17 stack & candidate 017 installed', pgVerNum >= 170000 && pgVerNum < 180000, `server_version_num=${pgVerNum}`);

  // DR03-02: Non-destructive sync_booking_customer_link trigger on repeat booking
  psql(`
    INSERT INTO public.customers (phone, name, preferred_chair) VALUES ('9000010001', 'Curated Original Name', 'salon');
    INSERT INTO public.bookings (
      id, reference_code, pass_key, chair, date, time, slot_count, slot_key, slot_keys,
      estimated_minutes, start_epoch_ms, service_id, service_name, price_inr, price_label,
      customer_name, customer_phone, status, source, payment_terms
    ) VALUES (
      'bk_dr03_trig', 'BB-TRIG01', 'BB-TRIG01_9000010001', 'salon', '${futureDate}', 10, 1,
      '${futureDate}_salon_10-00', ARRAY['${futureDate}_salon_10-00'], 60, 1800000000000,
      'dr03-facial', 'DR03 Hydra Facial', 1800, '₹1,800', 'Typo Repeat Name', '9000010001', 'confirmed', 'phone', 'pay_at_studio'
    );
  `);
  const preservedName = psql("SELECT name FROM public.customers WHERE phone = '9000010001';");
  record(
    'DR03-02',
    'sync_booking_customer_link preserves existing customer name',
    preservedName === 'Curated Original Name',
    `name=${preservedName}`
  );

  // DR03-03: Real concurrent duplicate customer registration (2 independent psql sessions)
  const regSql = (name) => `
    BEGIN;
    SELECT set_config('request.jwt.claims', '{"sub":"${admin1Id}","role":"authenticated"}', true);
    SELECT public.admin_lookup_or_register_customer('9000010002', '${name}', 'salon');
    COMMIT;
  `;
  const [c1, c2] = await Promise.all([psqlAsync(regSql('Race Winner A')), psqlAsync(regSql('Race Winner B'))]);
  const custCount = Number(psql("SELECT count(*) FROM public.customers WHERE phone = '9000010002';"));
  record(
    'DR03-03',
    'Concurrent customer registration creates exactly 1 row without overwrite',
    c1.ok && c2.ok && custCount === 1,
    `c1=${c1.ok} c2=${c2.ok} count=${custCount}`
  );

  // DR03-04: Anon & non-admin rejected on RPCs + 0 rows via RLS
  const { error: anonRpcErr } = await anonClient.rpc('admin_lookup_or_register_customer', { p_phone: '9000010001' });
  const { error: userRpcErr } = await nonAdmin.rpc('admin_lookup_or_register_customer', { p_phone: '9000010001' });
  const { data: userVisits } = await nonAdmin.from('visits').select('id');
  const { data: userItems } = await nonAdmin.from('visit_items').select('id');
  const { data: anonVisits, error: anonVisitsErr } = await anonClient.from('visits').select('id');
  record(
    'DR03-04',
    'Anon & non-admin rejected on RPCs and blocked by RLS',
    Boolean(anonRpcErr) && Boolean(userRpcErr) && (userVisits?.length ?? 0) === 0 && (userItems?.length ?? 0) === 0 && ((anonVisits?.length ?? 0) === 0 || Boolean(anonVisitsErr)),
    `anonRpc=${anonRpcErr?.code} userRpc=${userRpcErr?.code} userVisits=${userVisits?.length ?? 0}`
  );

  // DR03-05: Direct table mutations rejected for authenticated admin
  const { error: directInsertErr } = await admin1.from('visits').insert({
    customer_phone: '9000010001',
    source: 'walkin',
    timing: 'now',
    subtotal_paise: 0,
    discount_paise: 0,
    final_amount_paise: 0,
    paid_amount_paise: 0,
    total_duration_minutes: 30,
    registered_by: admin1Id,
  });
  const { error: reqTableErr } = await admin1.from('visit_requests').select('request_id');
  record(
    'DR03-05',
    'Direct DML on visits & read on visit_requests blocked for admin',
    Boolean(directInsertErr) && Boolean(reqTableErr),
    `directInsert=${directInsertErr?.code} visitRequests=${reqTableErr?.code}`
  );

  // DR03-06: Asia/Kolkata past date, holiday, blocked slot, and bad immediate walk-in hour rejected
  psql(`
    INSERT INTO public.holidays (date, chair_scope, label, published) VALUES ('${holidayDate}', 'all', 'DR03 Holiday', TRUE);
    INSERT INTO public.blocked_slots (date, time, chair, reason) VALUES ('${blockedDate}', 11, 'salon', 'Maintenance');
  `);
  const { error: pastErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-past-001', p_source: 'whatsapp', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial'], p_chair: 'salon', p_date: pastDate, p_time: 10,
  });
  const { error: holErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-hol-001', p_source: 'phone', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial'], p_chair: 'salon', p_date: holidayDate, p_time: 10,
  });
  const { error: blkErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-blk-001', p_source: 'phone', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial'], p_chair: 'salon', p_date: blockedDate, p_time: 10,
  });
  const istNow = istNowDateAndHour();
  const { error: badNowErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-now-bad-001', p_source: 'walkin', p_timing: 'now',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-thread'], p_chair: 'salon', p_date: futureDate, p_time: istNow.hour,
  });
  record(
    'DR03-06',
    'IST past date, holiday, blocked slot, and future walk-in rejected',
    Boolean(pastErr) && Boolean(holErr) && Boolean(blkErr) && Boolean(badNowErr),
    `past=${Boolean(pastErr)} hol=${Boolean(holErr)} blk=${Boolean(blkErr)} badNow=${Boolean(badNowErr)}`
  );

  // DR03-07: Mixed salon + bridal rejected
  const { error: mixedErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-mixed-001', p_source: 'walkin', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial', 'mk-dr03-bridal'], p_chair: 'salon', p_date: futureDate, p_time: 13,
  });
  record(
    'DR03-07',
    'Mixed salon + bridal selection rejected cleanly',
    Boolean(mixedErr && mixedErr.message.includes('MIXED_RESOURCE_NOT_SUPPORTED')),
    `msg=${mixedErr?.message}`
  );

  // DR03-08: Multi-service scheduled visit (unpaid, exact paise, slot_count=2) + snapshot preservation
  const { data: multiVisit, error: multiErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-multi-001', p_source: 'whatsapp', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial', 'dr03-thread'], p_chair: 'salon',
    p_date: futureDate, p_time: 12, p_notes: 'CI note', p_discount_paise: 12550,
  });
  assert.equal(multiErr, null, `multiVisit failed: ${multiErr?.message}`);
  assert.equal(multiVisit.payment_status, 'unpaid');
  assert.equal(multiVisit.subtotal_paise, 190000);
  assert.equal(multiVisit.discount_paise, 12550);
  assert.equal(multiVisit.final_amount_paise, 177450);
  assert.equal(multiVisit.slot_count, 2);

  // Price change afterward must NOT affect snapshotted visit_items
  psql("UPDATE public.services SET price = 2500 WHERE id = 'dr03-facial';");
  const snapPrice = Number(psql(`SELECT unit_price_paise FROM public.visit_items WHERE visit_id = '${multiVisit.visit_id}' AND service_id = 'dr03-facial';`));
  record(
    'DR03-08',
    'Multi-service visit exact paise & immutable historical snapshot',
    snapPrice === 180000,
    `visitId=${multiVisit.visit_id} snapPrice=${snapPrice}`
  );

  // DR03-09: Concurrent overlapping booking (2 independent psql sessions)
  const raceDate = istOffsetDate(18);
  const slotSql = (reqId) => `
    BEGIN;
    SELECT set_config('request.jwt.claims', '{"sub":"${admin1Id}","role":"authenticated"}', true);
    SELECT public.admin_register_visit_atomic(
      '${reqId}', 'phone', 'scheduled', '9000010001', 'Curated Original Name',
      ARRAY['dr03-thread']::TEXT[], 'salon', '${raceDate}'::DATE, 14::SMALLINT, 'race', 0::BIGINT
    );
    COMMIT;
  `;
  const [s1, s2] = await Promise.all([psqlAsync(slotSql('dr03-race-slot-A')), psqlAsync(slotSql('dr03-race-slot-B'))]);
  const slotWins = [s1, s2].filter((x) => x.ok).length;
  const slotRows = Number(psql(`SELECT count(*) FROM public.booking_slots WHERE date = '${raceDate}' AND time = 14 AND chair = 'salon';`));
  const loserErr = [s1, s2].find((x) => !x.ok)?.stderr?.split('\n')[0] || 'none';
  record(
    'DR03-09',
    'Concurrent overlapping slot bookings allow exactly 1 winner',
    slotWins === 1 && slotRows === 1,
    `wins=${slotWins} slotRows=${slotRows} loserErr=${loserErr}`
  );

  // DR03-10: Idempotency replay, payload mismatch (notes), and cross-admin replay rejection
  const { data: replayVisit, error: replayErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-multi-001', p_source: 'whatsapp', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial', 'dr03-thread'], p_chair: 'salon',
    p_date: futureDate, p_time: 12, p_notes: 'CI note', p_discount_paise: 12550,
  });
  const { error: mismatchErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-multi-001', p_source: 'whatsapp', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial', 'dr03-thread'], p_chair: 'salon',
    p_date: futureDate, p_time: 12, p_notes: 'TAMPERED note', p_discount_paise: 12550,
  });
  const { error: crossAdminErr } = await admin2.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-multi-001', p_source: 'whatsapp', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial', 'dr03-thread'], p_chair: 'salon',
    p_date: futureDate, p_time: 12, p_notes: 'CI note', p_discount_paise: 12550,
  });
  record(
    'DR03-10',
    'Durable idempotency replay, mismatch rejection & cross-admin isolation',
    !replayErr && replayVisit.visit_id === multiVisit.visit_id && Boolean(mismatchErr) && Boolean(crossAdminErr),
    `sameId=${replayVisit?.visit_id === multiVisit.visit_id} mismatch=${mismatchErr?.code} crossAdmin=${crossAdminErr?.code}`
  );

  // DR03-11: Historical single-service booking uses HISTORICAL price (1800, NOT new 2500!)
  // + multi-service legacy booking requires explicit reconciliation
  const { data: linkedSingle, error: linkSingleErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-link-single-001', p_source: 'online', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial'], p_chair: 'salon', p_date: futureDate, p_time: 10,
    p_existing_booking_id: 'bk_dr03_trig',
  });
  const multiHistDate = istOffsetDate(19);
  psql(`
    INSERT INTO public.bookings (
      id, reference_code, pass_key, chair, date, time, slot_count, slot_key, slot_keys,
      estimated_minutes, start_epoch_ms, service_id, service_name, price_inr, price_label,
      customer_name, customer_phone, status, source, payment_terms
    ) VALUES (
      'bk_dr03_multi_hist', 'BB-MHIST1', 'BB-MHIST1_9000010001', 'salon', '${multiHistDate}', 10, 2,
      '${multiHistDate}_salon_10-00', ARRAY['${multiHistDate}_salon_10-00', '${multiHistDate}_salon_11-00'], 105, 1800000000000,
      'dr03-facial', 'DR03 Hydra Facial + DR03 Threading', 1900, '₹1,900', 'Curated Original Name', '9000010001', 'confirmed', 'online', 'pay_at_studio'
    );
  `);
  const { error: recReqErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-link-mh-fail-001', p_source: 'online', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial', 'dr03-thread'], p_chair: 'salon', p_date: multiHistDate, p_time: 10,
    p_existing_booking_id: 'bk_dr03_multi_hist',
  });
  const { data: recOk, error: recOkErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-link-mh-ok-001', p_source: 'online', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-facial', 'dr03-thread'], p_chair: 'salon', p_date: multiHistDate, p_time: 10,
    p_existing_booking_id: 'bk_dr03_multi_hist',
    p_reconciled_items: [
      { service_id: 'dr03-facial', service_name_en: 'DR03 Hydra Facial', unit_price_paise: 180000, duration_minutes: 90 },
      { service_id: 'dr03-thread', service_name_en: 'DR03 Threading', unit_price_paise: 10000, duration_minutes: 15 },
    ],
  });
  record(
    'DR03-11',
    'Historical booking preserves old price & enforces reconciliation',
    !linkSingleErr && linkedSingle.subtotal_paise === 180000 && Boolean(recReqErr?.message.includes('RECONCILIATION_REQUIRED')) && !recOkErr && recOk.subtotal_paise === 190000,
    `singleSubtotal=${linkedSingle?.subtotal_paise} recErr=${recReqErr?.message?.slice(0, 30)} recOk=${recOk?.subtotal_paise}`
  );

  // DR03-12: Lifecycle & payment guards + retry conflict + ₹0 complimentary
  const { error: earlyPayErr } = await admin1.rpc('admin_confirm_visit_payment', {
    p_visit_id: multiVisit.visit_id, p_payment_method: 'upi', p_expected_final_paise: 177450,
  });
  // Advance appointment time to past (realistic due appointment) so completion guard allows it
  psql(`UPDATE public.bookings SET date = '${pastDate}', time = 10 WHERE id = '${multiVisit.booking_id}';`);
  const { error: completeErr } = await admin1.rpc('admin_transition_visit_lifecycle', {
    p_visit_id: multiVisit.visit_id, p_target_status: 'completed',
  });
  const { data: paidOk, error: paidErr } = await admin1.rpc('admin_confirm_visit_payment', {
    p_visit_id: multiVisit.visit_id, p_payment_method: 'upi', p_expected_final_paise: 177450,
  });
  const { error: conflictPayErr } = await admin1.rpc('admin_confirm_visit_payment', {
    p_visit_id: multiVisit.visit_id, p_payment_method: 'cash', p_expected_final_paise: 177450,
  });
  const compDate = istOffsetDate(20);
  const { data: compVisit } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-comp-001', p_source: 'walkin', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-comp'], p_chair: 'salon', p_date: compDate, p_time: 10,
  });
  psql(`UPDATE public.bookings SET date = '${pastDate}', time = 11 WHERE id = '${compVisit.booking_id}';`);
  await admin1.rpc('admin_transition_visit_lifecycle', { p_visit_id: compVisit.visit_id, p_target_status: 'completed' });
  const { error: compBadErr } = await admin1.rpc('admin_confirm_visit_payment', {
    p_visit_id: compVisit.visit_id, p_payment_method: 'upi', p_expected_final_paise: 0,
  });
  const { data: compPaid, error: compPaidErr } = await admin1.rpc('admin_confirm_visit_payment', {
    p_visit_id: compVisit.visit_id, p_payment_method: 'complimentary', p_expected_final_paise: 0,
  });
  record(
    'DR03-12',
    'Completion-gated payment, retry conflict & ₹0 complimentary',
    Boolean(earlyPayErr?.message.includes('PAYMENT_REQUIRES_COMPLETION')) && !completeErr && !paidErr && paidOk.payment_status === 'paid' && Boolean(conflictPayErr?.message.includes('PAYMENT_RETRY_CONFLICT')) && Boolean(compBadErr) && !compPaidErr && compPaid.payment_method === 'complimentary',
    `earlyPay=${Boolean(earlyPayErr)} paid=${paidOk?.payment_status} conflict=${Boolean(conflictPayErr)} comp=${compPaid?.payment_method}`
  );

  // DR03-13: Reverse booking sync trigger (cancel unpaid voids visit; cancel paid rejected)
  const paidCancelRes = await psqlAsync(`UPDATE public.bookings SET status = 'cancelled' WHERE id = '${multiVisit.booking_id}';`);
  psql(`UPDATE public.bookings SET status = 'cancelled' WHERE id = 'bk_dr03_trig';`);
  const trigVisitState = psql(`SELECT lifecycle_status || ':' || payment_status FROM public.visits WHERE id = '${linkedSingle.visit_id}';`);
  record(
    'DR03-13',
    'Reverse booking sync trigger protects paid visits & voids unpaid',
    !paidCancelRes.ok && trigVisitState === 'cancelled:voided',
    `paidCancelBlocked=${!paidCancelRes.ok} unpaidState=${trigVisitState}`
  );

  // DR03-14: Compatibility with Migration 016 (revoke direct services writes)
  const mig016 = fs.readFileSync(path.resolve('docs/v3/sql/staging-candidates/016_revoke_direct_services_writes.sql'), 'utf8');
  execFileSync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1'], { input: mig016, encoding: 'utf8' });
  const { error: directSvcErr } = await admin1.from('services').update({ price: 9999 }).eq('id', 'dr03-thread');
  const post016Date = istOffsetDate(21);
  const { data: post016Visit, error: post016Err } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-post016-001', p_source: 'phone', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-thread'], p_chair: 'salon', p_date: post016Date, p_time: 10,
  });
  record(
    'DR03-14',
    'Migration 016 blocks direct services writes while DR-03 RPC works',
    Boolean(directSvcErr) && !post016Err && Boolean(post016Visit?.visit_id),
    `directSvcErr=${directSvcErr?.code} post016Visit=${Boolean(post016Visit?.visit_id)}`
  );

  // DR03-15: PII tables excluded from supabase_realtime publication
  const rtTables = psql(`
    SELECT coalesce(string_agg(tablename, ',' ORDER BY tablename), '')
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename IN ('visits', 'visit_items', 'visit_requests', 'customers');
  `);
  record(
    'DR03-15',
    'PII tables excluded from supabase_realtime publication',
    rtTables === '',
    `exposed=${rtTables || 'none'}`
  );

  // DR03-16: Premature completion of future booking rejected via BOTH RPC and trigger
  const futCompDate = istOffsetDate(25);
  const { data: futVisit } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-fut-comp-001', p_source: 'whatsapp', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-thread'], p_chair: 'salon', p_date: futCompDate, p_time: 10,
  });
  const { error: futRpcErr } = await admin1.rpc('admin_transition_visit_lifecycle', {
    p_visit_id: futVisit.visit_id, p_target_status: 'completed',
  });
  const futTrigRes = await psqlAsync(`UPDATE public.bookings SET status = 'completed' WHERE id = '${futVisit.booking_id}';`);
  record(
    'DR03-16',
    'Premature completion of future appointment rejected by RPC & trigger',
    Boolean(futRpcErr?.message.includes('PREMATURE_COMPLETION')) && !futTrigRes.ok && futTrigRes.stderr.includes('PREMATURE_COMPLETION'),
    `rpcBlocked=${Boolean(futRpcErr)} trigBlocked=${!futTrigRes.ok}`
  );

  // DR03-17: Durable idempotency retains request_id beyond expires_at (no auto-purge)
  psql(`UPDATE public.visit_requests SET expires_at = now() - interval '2 days' WHERE request_id = 'dr03-fut-comp-001';`);
  const { data: delayedReplay, error: delayedErr } = await admin1.rpc('admin_register_visit_atomic', {
    p_request_id: 'dr03-fut-comp-001', p_source: 'whatsapp', p_timing: 'scheduled',
    p_customer_phone: '9000010001', p_customer_name: 'Curated Original Name',
    p_service_ids: ['dr03-thread'], p_chair: 'salon', p_date: futCompDate, p_time: 10,
  });
  record(
    'DR03-17',
    'Idempotency record retained beyond 24h prevents duplicate booking on retry',
    !delayedErr && delayedReplay.visit_id === futVisit.visit_id,
    `sameId=${delayedReplay?.visit_id === futVisit.visit_id}`
  );

  writeReport('PASS');
  console.log(`\nALL ${results.length} DR-03.1 REAL PG17 INTEGRATION TESTS PASSED.`);
}

main().catch((err) => {
  console.error('\nDR-03.1 CI FAILED:', err.message);
  try {
    writeReport('FAIL');
  } catch {
    // ignore report error
  }
  process.exit(1);
});
