import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCanonicalVisitRequestPayload,
  canIssueReceiptForVisit,
  canTransitionVisitLifecycle,
  canTransitionVisitPayment,
  isPaymentRetryConsistent,
  isUnifiedVisitsEnabled,
  toCustomerPhone10,
  validateSingleResourceChair,
} from './unifiedVisitContracts';

describe('unifiedVisitContracts — domain rules & state machines (DR-03.1)', () => {
  it('keeps VITE_ENABLE_UNIFIED_VISITS disabled by default', () => {
    assert.equal(isUnifiedVisitsEnabled(), false);
  });

  it('standardizes Indian mobile numbers to 10-digit customer PK format', () => {
    assert.equal(toCustomerPhone10('9000000001'), '9000000001');
    assert.equal(toCustomerPhone10('+91 90000 00001'), '9000000001');
    assert.equal(toCustomerPhone10('09000000001'), null);
    assert.equal(toCustomerPhone10('12345'), null);
    assert.equal(toCustomerPhone10('5000000001'), null);
  });

  it('enforces valid lifecycle transitions and blocks terminal/paid cancellations', () => {
    assert.equal(canTransitionVisitLifecycle('registered', 'in_service', 'unpaid').allowed, true);
    assert.equal(canTransitionVisitLifecycle('registered', 'completed', 'unpaid').allowed, true);
    assert.equal(canTransitionVisitLifecycle('registered', 'cancelled', 'unpaid').allowed, true);
    assert.equal(canTransitionVisitLifecycle('registered', 'cancelled', 'paid').allowed, false);
    assert.equal(canTransitionVisitLifecycle('completed', 'cancelled', 'paid').allowed, false);
    assert.equal(canTransitionVisitLifecycle('cancelled', 'registered', 'unpaid').allowed, false);
    assert.equal(canTransitionVisitLifecycle('cancelled', 'completed', 'voided').allowed, false);
  });

  it('requires completed service before confirming payment and blocks invalid transitions', () => {
    assert.equal(canTransitionVisitPayment('unpaid', 'paid', 'registered').allowed, false);
    assert.equal(canTransitionVisitPayment('unpaid', 'paid', 'in_service').allowed, false);
    assert.equal(canTransitionVisitPayment('unpaid', 'paid', 'cancelled').allowed, false);
    assert.equal(canTransitionVisitPayment('unpaid', 'paid', 'completed').allowed, true);
    assert.equal(canTransitionVisitPayment('unpaid', 'voided', 'cancelled').allowed, true);
    assert.equal(canTransitionVisitPayment('unpaid', 'voided', 'registered').allowed, false);
    assert.equal(canTransitionVisitPayment('voided', 'paid', 'cancelled').allowed, false);
  });

  it('detects conflicting payment retry method or amount', () => {
    assert.equal(
      isPaymentRetryConsistent(
        { paymentMethod: 'upi', paidAmountPaise: 177450 },
        { paymentMethod: 'upi', expectedFinalPaise: 177450 }
      ),
      true
    );
    assert.equal(
      isPaymentRetryConsistent(
        { paymentMethod: 'upi', paidAmountPaise: 177450 },
        { paymentMethod: 'cash', expectedFinalPaise: 177450 }
      ),
      false
    );
    assert.equal(
      isPaymentRetryConsistent(
        { paymentMethod: 'upi', paidAmountPaise: 177450 },
        { paymentMethod: 'upi', expectedFinalPaise: 180000 }
      ),
      false
    );
  });

  it('permits receipt eligibility strictly for completed, paid, non-cancelled, exact visits', () => {
    assert.equal(
      canIssueReceiptForVisit({
        lifecycleStatus: 'completed',
        paymentStatus: 'paid',
        paymentMethod: 'upi',
        financials: {
          subtotalPaise: 190000,
          discountPaise: 12550,
          finalAmountPaise: 177450,
          paidAmountPaise: 177450,
        },
      }),
      true
    );

    // Zero-value complimentary service
    assert.equal(
      canIssueReceiptForVisit({
        lifecycleStatus: 'completed',
        paymentStatus: 'paid',
        paymentMethod: 'complimentary',
        financials: {
          subtotalPaise: 10000,
          discountPaise: 10000,
          finalAmountPaise: 0,
          paidAmountPaise: 0,
        },
      }),
      true
    );

    // Zero-value with non-complimentary method -> rejected
    assert.equal(
      canIssueReceiptForVisit({
        lifecycleStatus: 'completed',
        paymentStatus: 'paid',
        paymentMethod: 'upi',
        financials: {
          subtotalPaise: 10000,
          discountPaise: 10000,
          finalAmountPaise: 0,
          paidAmountPaise: 0,
        },
      }),
      false
    );

    // Non-zero complimentary -> rejected
    assert.equal(
      canIssueReceiptForVisit({
        lifecycleStatus: 'completed',
        paymentStatus: 'paid',
        paymentMethod: 'complimentary',
        financials: {
          subtotalPaise: 10000,
          discountPaise: 0,
          finalAmountPaise: 10000,
          paidAmountPaise: 10000,
        },
      }),
      false
    );

    // Incomplete or cancelled visit -> NEVER eligible
    assert.equal(
      canIssueReceiptForVisit({
        lifecycleStatus: 'in_service',
        paymentStatus: 'paid',
        paymentMethod: 'cash',
        financials: {
          subtotalPaise: 190000,
          discountPaise: 0,
          finalAmountPaise: 190000,
          paidAmountPaise: 190000,
        },
      }),
      false
    );
    assert.equal(
      canIssueReceiptForVisit({
        lifecycleStatus: 'cancelled',
        paymentStatus: 'paid',
        paymentMethod: 'cash',
        financials: {
          subtotalPaise: 190000,
          discountPaise: 0,
          finalAmountPaise: 190000,
          paidAmountPaise: 190000,
        },
      }),
      false
    );
  });

  it('rejects mixed salon + bridal service selections cleanly', () => {
    assert.deepEqual(
      validateSingleResourceChair(
        [
          { serviceId: 'hydra', resourceChair: 'salon' },
          { serviceId: 'threading', resourceChair: 'salon' },
        ],
        'salon'
      ),
      { valid: true, chair: 'salon' }
    );

    assert.deepEqual(
      validateSingleResourceChair(
        [
          { serviceId: 'hydra', resourceChair: 'salon' },
          { serviceId: 'mk-hd', resourceChair: 'bridal' },
        ],
        'salon'
      ),
      { valid: false, code: 'MIXED_RESOURCE_NOT_SUPPORTED' }
    );
  });

  it('canonicalizes visit registration payloads without client prices or durations', () => {
    const res = buildCanonicalVisitRequestPayload({
      requestId: '  req-dr03-0001  ',
      sessionEpoch: 7,
      source: 'whatsapp',
      timing: 'scheduled',
      customerPhone: '+91 90000 00001',
      customerName: '  Sample Customer  ',
      serviceIds: ['svc-b', 'svc-a', 'svc-b', '  '],
      chair: 'salon',
      date: '2026-12-30',
      time: 11,
      notes: '  note  ',
      discountPaise: 12550,
      existingBookingId: '',
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.payload.requestId, 'req-dr03-0001');
      assert.equal(res.payload.customerPhone, '9000000001');
      assert.deepEqual(res.payload.serviceIds, ['svc-a', 'svc-b']);
      assert.equal('pricePaise' in res.payload, false);
      assert.equal('durationMinutes' in res.payload, false);
    }
  });

  it('verifies DR-03.1 candidate SQL hardening invariants', () => {
    const candidatePath = path.resolve(
      'docs/v3/sql/dr-03-candidates/017_unified_customer_visits.candidate.sql'
    );
    const sql = fs.readFileSync(candidatePath, 'utf8');

    const migrationFiles = fs.readdirSync(path.resolve('supabase/migrations'));
    assert.equal(
      migrationFiles.some((f) => f.includes('017') || f.includes('visits')),
      false
    );

    // Non-destructive trigger fix & reverse sync trigger
    assert.ok(sql.includes('CREATE OR REPLACE FUNCTION public.sync_booking_customer_link()'));
    assert.ok(sql.includes('ON CONFLICT (phone) DO NOTHING'));
    assert.equal(sql.includes('DO UPDATE SET name'), false);
    assert.ok(sql.includes('sync_booking_status_to_visit'));

    // Historical reconciliation, completion-gated payment, complimentary, retry conflict
    assert.ok(sql.includes('RECONCILIATION_REQUIRED'));
    assert.ok(sql.includes('PAYMENT_REQUIRES_COMPLETION'));
    assert.ok(sql.includes('PAYMENT_RETRY_CONFLICT'));
    assert.ok(sql.includes('chk_visits_paid_requires_completed'));
    assert.ok(sql.includes('chk_visits_complimentary_zero'));
    assert.ok(sql.includes('chk_visits_no_paid_cancelled'));
    assert.ok(sql.includes('MIXED_RESOURCE_NOT_SUPPORTED'));
    assert.ok(sql.includes("AT TIME ZONE 'Asia/Kolkata'"));

    // Security & isolation
    assert.ok(sql.includes('SET search_path = public, pg_temp'));
    assert.ok(sql.includes('REVOKE ALL ON TABLE public.visits FROM PUBLIC, anon, authenticated;'));
    assert.ok(sql.includes('REVOKE ALL ON TABLE public.visit_requests FROM PUBLIC, anon, authenticated;'));
    assert.ok(sql.includes('v_idem.actor_user_id <> v_actor'));
    assert.ok(sql.includes('FOR SHARE'));
    assert.ok(sql.includes('ON DELETE RESTRICT'));
    assert.equal(sql.includes('ALTER PUBLICATION supabase_realtime ADD TABLE public.visits'), false);
  });
});
