import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SYNTHETIC_VISIT_CATALOGUE,
  buildDemoReceiptPreview,
  computeVisitTotalsPaise,
  createInitialVisitDraft,
  filterSyntheticServices,
  formatPaiseInr,
  lookupSyntheticCustomer,
  parseRupeesToPaise,
  validateVisitStep,
} from './visitReceiptRules';

describe('visitReceiptRules — integer paise money calculations', () => {
  it('parses valid INR strings into exact integer paise', () => {
    assert.equal(parseRupeesToPaise('0'), 0);
    assert.equal(parseRupeesToPaise('0.00'), 0);
    assert.equal(parseRupeesToPaise('100'), 10000);
    assert.equal(parseRupeesToPaise('125.5'), 12550);
    assert.equal(parseRupeesToPaise('125.50'), 12550);
    assert.equal(parseRupeesToPaise('  19.99  '), 1999);
    assert.equal(parseRupeesToPaise('0.05'), 5);
  });

  it('rejects negative, scientific, NaN, empty, and >2 decimal discount strings', () => {
    assert.equal(parseRupeesToPaise(''), null);
    assert.equal(parseRupeesToPaise('   '), null);
    assert.equal(parseRupeesToPaise('-10'), null);
    assert.equal(parseRupeesToPaise('10.123'), null);
    assert.equal(parseRupeesToPaise('1e2'), null);
    assert.equal(parseRupeesToPaise('abc'), null);
    assert.equal(parseRupeesToPaise('100.'), null);
    assert.equal(parseRupeesToPaise('.50'), null);
    assert.equal(parseRupeesToPaise('1,000'), null);
  });

  it('formats paise accurately as INR without floating-point artifacts', () => {
    assert.equal(formatPaiseInr(0), '₹0');
    assert.equal(formatPaiseInr(180000), '₹1,800');
    assert.equal(formatPaiseInr(167450), '₹1,674.50');
    assert.equal(formatPaiseInr(100005), '₹1,000.05');
  });

  it('computes multi-service subtotal, decimal discount, total, and duration in integer paise', () => {
    // Hydra Facial (₹1,800 / 120m) + Eyebrow Threading (₹100 / 15m) + Hair Wash (₹300 / 30m) = ₹2,200 / 165m
    const ids = ['demo-hydra-facial', 'demo-eyebrow-threading', 'demo-hair-wash'];
    const exact = computeVisitTotalsPaise(ids, '125.50');
    assert.equal(exact.subtotalPaise, 220000);
    assert.equal(exact.discountPaise, 12550);
    assert.equal(exact.totalPaise, 207450);
    assert.equal(exact.totalMinutes, 165);
    assert.equal(exact.discountValid, true);

    // Classic float trap check: ₹0.10 + ₹0.20 style arithmetic stays integer-exact
    const fullDiscount = computeVisitTotalsPaise(['demo-eyebrow-threading'], '100.00');
    assert.equal(fullDiscount.totalPaise, 0);
    assert.equal(fullDiscount.discountValid, true);

    // Over-subtotal discount is flagged invalid and never applied
    const tooHigh = computeVisitTotalsPaise(['demo-eyebrow-threading'], '100.01');
    assert.equal(tooHigh.discountValid, false);
    assert.equal(tooHigh.totalPaise, 10000);

    // Negative / malformed discount is invalid and never applied
    const malformed = computeVisitTotalsPaise(['demo-haircut'], '-5');
    assert.equal(malformed.discountValid, false);
    assert.equal(malformed.totalPaise, 50000);
  });
});

describe('visitReceiptRules — lookup, bilingual filtering, validation, and preview safety', () => {
  it('normalizes +91 and whitespace for synthetic customer lookup', () => {
    const known = lookupSyntheticCustomer('+91 90000 00001');
    assert.equal(known.validPhone, true);
    assert.equal(known.normalizedPhone, '9000000001');
    assert.ok(known.customer);
    assert.equal(known.customer.visitCount, 4);

    const unknown = lookupSyntheticCustomer('9876543210');
    assert.equal(unknown.validPhone, true);
    assert.equal(unknown.customer, null);

    const invalid = lookupSyntheticCustomer('12345');
    assert.equal(invalid.validPhone, false);
    assert.equal(invalid.customer, null);
  });

  it('filters synthetic services in both English and Tamil', () => {
    assert.equal(filterSyntheticServices('').length, SYNTHETIC_VISIT_CATALOGUE.length);
    assert.deepEqual(
      filterSyntheticServices('hydra').map((s) => s.id),
      ['demo-hydra-facial']
    );
    assert.deepEqual(
      filterSyntheticServices('புருவம்').map((s) => s.id),
      ['demo-eyebrow-threading']
    );
    assert.equal(filterSyntheticServices('nonexistent-xyz').length, 0);
  });

  it('validates all workflow steps including scheduled date and payment confirmation safeguard', () => {
    const draft = createInitialVisitDraft();
    assert.equal(validateVisitStep(0, draft), 'invalidPhone');

    draft.phone = '9000000001';
    assert.equal(validateVisitStep(0, draft), 'invalidName');

    draft.name = 'Sample Customer';
    draft.timing = 'scheduled';
    assert.equal(validateVisitStep(0, draft), 'invalidDate');

    draft.scheduledDate = '2026-12-30';
    assert.equal(validateVisitStep(0, draft), null);

    assert.equal(validateVisitStep(1, draft), 'chooseService');
    draft.selectedServiceIds = ['demo-hydra-facial', 'demo-hair-spa'];
    assert.equal(validateVisitStep(1, draft), null);

    draft.discountInput = '5000';
    assert.equal(validateVisitStep(2, draft), 'invalidDiscount');

    draft.discountInput = '200.50';
    assert.equal(validateVisitStep(2, draft), 'confirmPayment');

    draft.paymentConfirmed = true;
    assert.equal(validateVisitStep(2, draft), null);
  });

  it('marks generated receipt strictly as non-official preview', () => {
    const draft = createInitialVisitDraft();
    draft.phone = '+91 90000 00001';
    draft.name = '  Sample Customer  ';
    draft.source = 'whatsapp';
    draft.selectedServiceIds = ['demo-hydra-facial', 'demo-eyebrow-threading'];
    draft.discountInput = '100.50';
    draft.paymentConfirmed = true;

    const preview = buildDemoReceiptPreview(draft, '2026-12-24T12:00:00.000Z');
    assert.equal(preview.isOfficialReceipt, false);
    assert.equal(preview.receiptNumber, 'PREVIEW-DEMO-001');
    assert.equal(preview.customerName, 'Sample Customer');
    assert.equal(preview.customerPhone, '9000000001');
    assert.equal(preview.source, 'whatsapp');
    assert.equal(preview.subtotalPaise, 190000);
    assert.equal(preview.discountPaise, 10050);
    assert.equal(preview.totalPaise, 179950);
    assert.equal(preview.totalMinutes, 135);
    assert.equal(preview.generatedAtIso, '2026-12-24T12:00:00.000Z');
  });

  it('keeps prototype modules completely isolated from Supabase and browser storage', () => {
    const rulesSrc = fs.readFileSync(path.resolve('src/lib/visitReceiptRules.ts'), 'utf8');
    const drawerSrc = fs.readFileSync(
      path.resolve('src/features/studio-os/modules/visits/NewVisitDrawer.tsx'),
      'utf8'
    );
    for (const [label, src] of [
      ['visitReceiptRules.ts', rulesSrc],
      ['NewVisitDrawer.tsx', drawerSrc],
    ] as const) {
      assert.equal(src.includes('supabase'), false, `${label} must not reference supabase`);
      assert.equal(src.includes('localStorage'), false, `${label} must not touch localStorage`);
      assert.equal(src.includes('sessionStorage'), false, `${label} must not touch sessionStorage`);
      assert.equal(/\bfetch\s*\(/.test(src), false, `${label} must not call fetch()`);
    }
  });
});
