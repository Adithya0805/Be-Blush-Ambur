import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CatalogServiceRecord } from './serviceCatalogRules';
import {
  captureServiceSnapshot,
  revalidateBookingSelectionAgainstCatalogue,
} from './bookingCatalogueRevalidation';

function makeService(overrides: Partial<CatalogServiceRecord> = {}): CatalogServiceRecord {
  return {
    id: 'sk-facial',
    name: 'Glow Facial',
    nameTa: 'க்ளோ ஃபேஷியல்',
    categoryId: 'skincare',
    categoryLabel: 'Skincare',
    subgroupTitle: 'Facials',
    price: 1200,
    priceDisplay: '₹1,200',
    isOnwards: false,
    bookingServiceId: 'hydrafacial',
    estimatedMinutes: 60,
    isRegularEssential: true,
    isEffectivePick: false,
    published: true,
    sortOrder: 10,
    ...overrides,
  };
}

test('revalidation reports no changes when live catalogue matches acknowledged snapshot', () => {
  const svc = makeService();
  const ack = captureServiceSnapshot([svc]);
  const res = revalidateBookingSelectionAgainstCatalogue([svc.id], ack, [svc]);
  assert.equal(res.hasChanges, false);
  assert.equal(res.requiresSlotReselection, false);
  assert.equal(res.issues.length, 0);
});

test('price change during booking requires customer review without dropping service', () => {
  const initial = makeService({ price: 1200 });
  const updated = makeService({ price: 1600 });
  const ack = captureServiceSnapshot([initial]);
  const res = revalidateBookingSelectionAgainstCatalogue([initial.id], ack, [updated]);
  assert.equal(res.hasChanges, true);
  assert.equal(res.hasUnpublished, false);
  assert.equal(res.requiresSlotReselection, false);
  assert.deepEqual(res.issues[0].kinds, ['price-changed']);
  assert.equal(res.issues[0].previousPrice, 1200);
  assert.equal(res.issues[0].currentPrice, 1600);
});

test('duration change during booking requires slot reselection and flags >360 min limit', () => {
  const initial = makeService({ estimatedMinutes: 60 });
  const updated = makeService({ estimatedMinutes: 120 });
  const ack = captureServiceSnapshot([initial]);
  const res = revalidateBookingSelectionAgainstCatalogue([initial.id], ack, [updated]);
  assert.equal(res.hasChanges, true);
  assert.equal(res.requiresSlotReselection, true);
  assert.deepEqual(res.issues[0].kinds, ['duration-changed']);

  const overLimit = makeService({ estimatedMinutes: 390 });
  const resOver = revalidateBookingSelectionAgainstCatalogue([initial.id], ack, [overLimit]);
  assert.equal(resOver.exceedsOnlineLimit, true);
  assert.equal(resOver.requiresSlotReselection, true);
});

test('unpublished selected service is clearly flagged instead of silently dropped', () => {
  const initial = makeService();
  const unpublished = makeService({ published: false });
  const ack = captureServiceSnapshot([initial]);
  const res = revalidateBookingSelectionAgainstCatalogue([initial.id], ack, [unpublished]);
  assert.equal(res.hasChanges, true);
  assert.equal(res.hasUnpublished, true);
  assert.equal(res.allUnpublished, true);
  assert.equal(res.requiresSlotReselection, true);
  assert.deepEqual(res.issues[0].kinds, ['unpublished']);
});

test('missing acknowledgement snapshot and resource eligibility change are never silently accepted', () => {
  const salon = makeService({ id: 'sk-facial', name: 'Glow Facial', price: 1200 });
  const emptyAck = new Map();
  const missing = revalidateBookingSelectionAgainstCatalogue([salon.id], emptyAck, [salon]);
  assert.equal(missing.hasChanges, true);
  assert.equal(missing.hasMissingSnapshot, true);
  assert.deepEqual(missing.issues[0].kinds, ['missing-snapshot']);

  const ack = captureServiceSnapshot([salon]);
  const changedToBridal = makeService({ id: 'sk-facial', name: 'Bridal Makeover', price: 1200 });
  const resChange = revalidateBookingSelectionAgainstCatalogue([salon.id], ack, [changedToBridal]);
  assert.equal(resChange.hasChanges, true);
  assert.equal(resChange.requiresSlotReselection, true);
  assert.ok(resChange.issues[0].kinds.includes('resource-changed'));
});

test('hardened SQL proposals include capacity lock, revision token, idempotency, and v2 error codes', () => {
  const pubSql = readFileSync(
    resolve(process.cwd(), 'docs/v3/sql/admin_publish_catalogue_changes.proposal.sql'),
    'utf8'
  );
  assert.match(pubSql, /beblush:services:capacity/);
  assert.match(pubSql, /catalogue_publish_requests/);
  assert.match(pubSql, /YYYY-MM-DD"T"HH24:MI:SS\.US"Z"/);
  assert.match(pubSql, /v_required_keys/);

  const bookSql = readFileSync(
    resolve(process.cwd(), 'docs/v3/sql/create_booking_request_price_revalidation.proposal.sql'),
    'utf8'
  );
  assert.match(bookSql, /create_booking_request_v2/);
  assert.match(bookSql, /CATALOGUE_CHANGED:/);
  assert.match(bookSql, /p_expected_services/);
  assert.match(bookSql, /ERRCODE = 'P0001'/);
});

test('migration 002 and 012 protect historical booking snapshots and durable idempotency', () => {
  const schema = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/002_salon_booking_schema.sql'),
    'utf8'
  );
  const mig012 = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/012_phase3_4_idempotency_lock_order.sql'),
    'utf8'
  );
  // Historical bookings reference services with ON DELETE RESTRICT (cannot cascade-delete)
  assert.match(schema, /service_id TEXT NOT NULL REFERENCES public\.services\(id\) ON DELETE RESTRICT/);
  // Bookings store historical snapshots of name, price, duration, slot_count
  assert.match(schema, /service_name TEXT NOT NULL/);
  assert.match(schema, /price_inr INTEGER NOT NULL/);
  assert.match(schema, /estimated_minutes INTEGER NOT NULL/);
  // Migration 012 checks durable idempotency BEFORE reading current service price
  const idemPos = mig012.indexOf('pg_advisory_xact_lock');
  const svcPos = mig012.indexOf('FROM public.services');
  assert.ok(idemPos > 0 && svcPos > idemPos);
});
