import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CatalogServiceRecord } from './serviceCatalogRules';
import {
  buildAtomicPublishPayload,
  executeAtomicCataloguePublish,
  isLiveCataloguePublishingEnabled,
  validateCataloguePublishRecord,
} from './cataloguePublishingService';
import { planCatalogueChanges } from './catalogueChangePlan';
import {
  createCatalogueDraftSession,
  discardCatalogueDraftItem,
  rebaseCatalogueDraftItemToCurrent,
  stageCatalogueDraft,
} from './catalogueDraftSession';

function makeService(overrides: Partial<CatalogServiceRecord> = {}): CatalogServiceRecord {
  return {
    id: 'sk-hydrafacial',
    name: 'Korean Hydra Facial',
    nameTa: 'கொரியன் ஹைட்ரா ஃபேஷியல்',
    categoryId: 'skincare',
    categoryLabel: 'Skincare',
    subgroupTitle: 'Facials',
    price: 1500,
    priceDisplay: '₹1,500',
    isOnwards: false,
    bookingServiceId: 'hydrafacial',
    estimatedMinutes: 60,
    isRegularEssential: true,
    isEffectivePick: false,
    benefitHint: 'Deep hydration glow',
    benefitHintTa: 'ஆழமான ஈரப்பதம்',
    published: true,
    sortOrder: 10,
    ...overrides,
  };
}

test('live atomic catalogue publishing is disabled by default', () => {
  assert.equal(isLiveCataloguePublishingEnabled(), false);
});

test('validateCataloguePublishRecord rejects invalid prices, durations, IDs, categories, and bad unpublish without clamping', () => {
  assert.ok(validateCataloguePublishRecord(makeService({ price: -1 }), 'update').errors.some((e) => e.code === 'invalid-price'));
  assert.ok(validateCataloguePublishRecord(makeService({ price: 99.5 }), 'update').errors.some((e) => e.code === 'invalid-price'));
  assert.ok(validateCataloguePublishRecord(makeService({ price: 500001 }), 'update').errors.some((e) => e.code === 'invalid-price'));
  assert.ok(validateCataloguePublishRecord(makeService({ estimatedMinutes: 4 }), 'update').errors.some((e) => e.code === 'invalid-duration'));
  assert.ok(validateCataloguePublishRecord(makeService({ estimatedMinutes: 481 }), 'update').errors.some((e) => e.code === 'invalid-duration'));
  assert.ok(validateCataloguePublishRecord(makeService({ estimatedMinutes: 45.5 }), 'update').errors.some((e) => e.code === 'invalid-duration'));
  assert.ok(validateCataloguePublishRecord(makeService({ id: 'bad id!' }), 'update').errors.some((e) => e.code === 'invalid-id'));
  assert.ok(validateCataloguePublishRecord(makeService({ published: true }), 'unpublish').errors.some((e) => e.code === 'invalid-unpublish'));
  const enquiry = validateCataloguePublishRecord(makeService({ estimatedMinutes: 420 }), 'update');
  assert.equal(enquiry.errors.length, 0);
  assert.equal(enquiry.enquiryOnly, true);
});

test('buildAtomicPublishPayload emits explicit DB columns and excludes unsupported columns', () => {
  const before = makeService();
  const after = makeService({ price: 1800 });
  const plan = planCatalogueChanges([before], [after], [before]);
  const built = buildAtomicPublishPayload(plan);
  assert.equal(built.errors.length, 0);
  assert.equal(built.entries.length, 1);
  assert.equal(built.entries[0].kind, 'update');
  assert.equal(built.entries[0].expected?.price, 1500);
  assert.equal(built.entries[0].after.price, 1800);
  assert.equal(built.entries[0].after.price_display, '₹1,800');
  assert.equal('description' in built.entries[0].after, false);
});

test('executeAtomicCataloguePublish succeeds only when affected IDs match and refresh succeeds', async () => {
  const base = [makeService(), makeService({ id: 'th-eyebrow', name: 'Eyebrow Threading', categoryId: 'threading', price: 100 })];
  const draft = [makeService({ price: 1750 }), base[1]];
  let refreshed = false;
  const result = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (refreshed ? draft : base),
    invokePublishRpc: async (requestId, changes) => {
      assert.equal(changes.length, 1);
      assert.equal(changes[0].id, 'sk-hydrafacial');
      refreshed = true;
      return {
        data: {
          request_id: requestId,
          affected_ids: ['sk-hydrafacial'],
          affected_count: 1,
          services: [],
        },
        error: null,
      };
    },
  });
  assert.equal(result.status, 'success');
  if (result.status === 'success') {
    assert.deepEqual(result.affectedIds, ['sk-hydrafacial']);
    assert.equal(result.authoritativeRows[0].price, 1750);
  }
});

test('executeAtomicCataloguePublish maps unauthorized, conflict, rpc-unavailable, timeout, and refresh-failed accurately', async () => {
  const base = [makeService()];
  const draft = [makeService({ price: 1800 })];

  const unauth = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => base,
    invokePublishRpc: async () => ({ data: null, error: { code: '42501', message: 'Administrator access required.' } }),
  });
  assert.equal(unauth.status, 'unauthorized');

  const conflict = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => base,
    invokePublishRpc: async () => ({ data: null, error: { code: '40001', message: 'CONFLICT: Concurrent modification' } }),
  });
  assert.equal(conflict.status, 'conflict');

  const unavailable = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => base,
    invokePublishRpc: async () => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }),
  });
  assert.equal(unavailable.status, 'rpc-unavailable');

  const timeout = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => base,
    invokePublishRpc: async () => { throw new Error('Request timeout'); },
  });
  assert.equal(timeout.status, 'unknown-outcome');

  const mismatch = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => base,
    invokePublishRpc: async (requestId) => ({
      data: { request_id: requestId, affected_ids: [], affected_count: 0, services: [] },
      error: null,
    }),
  });
  assert.equal(mismatch.status, 'unknown-outcome');

  let fetchCalls = 0;
  const refreshFailed = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => {
      fetchCalls += 1;
      if (fetchCalls > 1) throw new Error('Network lost');
      return base;
    },
    invokePublishRpc: async (requestId) => ({
      data: { request_id: requestId, affected_ids: ['sk-hydrafacial'], affected_count: 1, services: [] },
      error: null,
    }),
  });
  assert.equal(refreshFailed.status, 'refresh-failed');

  // Persisted field mismatch triggers reconciliation-required instead of false success
  let reconCall = 0;
  const recon = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => {
      reconCall += 1;
      if (reconCall > 1) return [makeService({ price: 1600 })]; // differs from approved 1800
      return base;
    },
    invokePublishRpc: async (requestId) => ({
      data: { request_id: requestId, affected_ids: ['sk-hydrafacial'], affected_count: 1, services: [] },
      error: null,
    }),
  });
  assert.equal(recon.status, 'reconciliation-required');

  // Callback failure returns refresh-failed
  let cbCall = 0;
  const callbackFail = await executeAtomicCataloguePublish({
    base,
    draft,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => {
      cbCall += 1;
      return cbCall > 1 ? draft : base;
    },
    invokePublishRpc: async (requestId) => ({
      data: { request_id: requestId, affected_ids: ['sk-hydrafacial'], affected_count: 1, services: [] },
      error: null,
    }),
    onAfterVerifiedPublish: async () => { throw new Error('sync failed'); },
  });
  assert.equal(callbackFail.status, 'refresh-failed');
});

test('per-item conflict resolution discards or rebases one service without losing unrelated edits', () => {
  const s1 = makeService({ id: 'svc-a', name: 'Service A', price: 1000 });
  const s2 = makeService({ id: 'svc-b', name: 'Service B', price: 500 });
  const session = createCatalogueDraftSession(1, [s1, s2]);
  const staged = stageCatalogueDraft(session, [
    { ...s1, price: 1200 },
    { ...s2, price: 650 },
  ]);
  const withServerEdit = {
    ...staged,
    current: [{ ...s1, price: 1100 }, s2],
  };

  const discarded = discardCatalogueDraftItem(withServerEdit, 'svc-a');
  assert.equal(discarded.draft.find((r) => r.id === 'svc-a')?.price, 1100);
  assert.equal(discarded.base.find((r) => r.id === 'svc-a')?.price, 1100);
  assert.equal(discarded.draft.find((r) => r.id === 'svc-b')?.price, 650);

  const rebased = rebaseCatalogueDraftItemToCurrent(withServerEdit, 'svc-a');
  assert.equal(rebased.base.find((r) => r.id === 'svc-a')?.price, 1100);
  assert.equal(rebased.draft.find((r) => r.id === 'svc-a')?.price, 1200);
  const nextPlan = planCatalogueChanges(rebased.base, rebased.draft, rebased.current);
  assert.equal(nextPlan.issues.length, 0);
  assert.equal(nextPlan.changes.length, 2);
});

test('ServicesModule never imports or invokes legacy publishAdminServicesCatalog or seedDefaultServicesToSupabase', () => {
  const moduleSrc = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/modules/services/ServicesModule.tsx'),
    'utf8'
  );
  assert.equal(moduleSrc.includes('publishAdminServicesCatalog'), false);
  assert.equal(moduleSrc.includes('seedDefaultServicesToSupabase'), false);
});

test('proposed SQL publishing contract enforces auth, locking, validation, and zero deletes', () => {
  const sql = readFileSync(
    resolve(process.cwd(), 'docs/v3/sql/admin_publish_catalogue_changes.proposal.sql'),
    'utf8'
  );
  assert.match(sql, /auth\.uid\(\) IS NULL/);
  assert.match(sql, /public\.is_studio_admin\(\)/);
  assert.match(sql, /SET search_path = public, pg_temp/);
  assert.match(sql, /ORDER BY s\.id ASC\s+FOR UPDATE/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.admin_publish_catalogue_changes/);
  assert.match(sql, /Deletion is prohibited/);
  assert.equal(/\bDELETE FROM public\.services\b/i.test(sql), false);
});

test('local-test SQL contracts exist and publishing recovery preserves stage and requestId', async () => {
  const shim = readFileSync(resolve(process.cwd(), 'docs/v3/sql/local-test/01_supabase_shim.sql'), 'utf8');
  const pubTable = readFileSync(resolve(process.cwd(), 'docs/v3/sql/local-test/02_catalogue_publish_contracts.sql'), 'utf8');
  const bookV2 = readFileSync(resolve(process.cwd(), 'docs/v3/sql/local-test/03_create_booking_request_v2.sql'), 'utf8');
  assert.match(shim, /CREATE OR REPLACE FUNCTION auth\.uid\(\)/);
  assert.match(pubTable, /CREATE TABLE IF NOT EXISTS public\.catalogue_publish_requests/);
  assert.match(bookV2, /CREATE OR REPLACE FUNCTION public\.create_booking_request_v2/);
  assert.match(bookV2, /REVOKE ALL ON FUNCTION public\.create_booking_request_v2/);

  const base = [makeService()];
  const draft = [makeService({ price: 1850 })];
  const preFail = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: 'catpub_test_001',
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => { throw new Error('offline'); },
    invokePublishRpc: async () => { throw new Error('should not be called'); },
  });
  assert.equal(preFail.status, 'network-error');
  assert.equal(preFail.requestId, 'catpub_test_001');
  if (preFail.status === 'network-error') assert.equal(preFail.stage, 'pre-submission');

  const netUnknown = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: 'catpub_test_002',
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => base,
    invokePublishRpc: async () => { throw new Error('connection dropped'); },
  });
  assert.equal(netUnknown.status, 'network-error');
  assert.equal(netUnknown.requestId, 'catpub_test_002');
  if (netUnknown.status === 'network-error') assert.equal(netUnknown.stage, 'unknown');
});
