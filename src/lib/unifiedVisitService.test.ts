import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  clearPendingVisitRegistration,
  confirmVisitPayment,
  fetchUnifiedVisits,
  generateVisitRequestId,
  getPendingVisitRegistration,
  lookupOrRegisterVisitCustomer,
  registerUnifiedVisitAtomic,
  transitionVisitLifecycle,
} from './unifiedVisitService';

describe('unifiedVisitService — DR-04 safety & feature-flag gating', () => {
  it('blocks all live operations when VITE_ENABLE_UNIFIED_VISITS is disabled (default)', async () => {
    const lookup = await lookupOrRegisterVisitCustomer({ phone: '9000000001' });
    assert.equal(lookup.status, 'error');

    const reg = await registerUnifiedVisitAtomic({
      requestId: 'visit-flag-off-01',
      sessionEpoch: 0,
      source: 'walkin',
      timing: 'now',
      customerPhone: '9000000001',
      customerName: 'Demo Guest',
      serviceIds: ['svc-1'],
      chair: 'salon',
      date: '2026-12-30',
      time: 10,
      notes: '',
      discountPaise: 0,
      existingBookingId: null,
    });
    assert.equal(reg.ok, false);
    if (!reg.ok) assert.equal(reg.kind, 'disabled');

    const life = await transitionVisitLifecycle({
      visitId: '00000000-0000-0000-0000-000000000001',
      targetStatus: 'completed',
    });
    assert.equal(life.ok, false);
    if (!life.ok) assert.equal(life.kind, 'disabled');

    const pay = await confirmVisitPayment({
      visitId: '00000000-0000-0000-0000-000000000001',
      paymentMethod: 'upi',
      expectedFinalPaise: 10000,
    });
    assert.equal(pay.ok, false);
    if (!pay.ok) assert.equal(pay.kind, 'disabled');

    const list = await fetchUnifiedVisits();
    assert.equal(list.ok, false);
    if (!list.ok) assert.equal(list.kind, 'disabled');
  });

  it('generates valid idempotency request IDs and clears pending state safely', () => {
    const id1 = generateVisitRequestId();
    const id2 = generateVisitRequestId();
    assert.ok(id1.startsWith('visit_') && id1.length >= 12);
    assert.notEqual(id1, id2);
    clearPendingVisitRegistration();
    assert.equal(getPendingVisitRegistration(), null);
  });

  it('uses Candidate 017 RPCs exclusively with zero direct DML or legacy fallbacks', () => {
    const src = fs.readFileSync(path.resolve('src/lib/unifiedVisitService.ts'), 'utf8');
    assert.equal(src.includes('.insert('), false);
    assert.equal(src.includes('.update('), false);
    assert.equal(src.includes('.delete('), false);
    assert.equal(src.includes('.upsert('), false);
    assert.equal(src.includes('admin_create_walkin_booking'), false);
    assert.ok(src.includes("rpc('admin_lookup_or_register_customer'"));
    assert.ok(src.includes("rpc('admin_register_visit_atomic'"));
    assert.ok(src.includes("rpc('admin_transition_visit_lifecycle'"));
    assert.ok(src.includes("rpc('admin_confirm_visit_payment'"));
  });

  it('confirms DR-04 SQL safeguards: no auto-purge of visit_requests & premature completion guard', () => {
    const sql = fs.readFileSync(
      path.resolve('docs/v3/sql/dr-03-candidates/017_unified_customer_visits.candidate.sql'),
      'utf8'
    );
    assert.equal(sql.includes('DELETE FROM public.visit_requests'), false);
    assert.ok(sql.includes('PREMATURE_COMPLETION'));
  });
});
