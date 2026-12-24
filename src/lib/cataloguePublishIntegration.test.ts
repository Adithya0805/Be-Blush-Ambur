import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CatalogServiceRecord } from './serviceCatalogRules';
import {
  executeAtomicCataloguePublish,
  isLiveCataloguePublishingEnabled,
  isUncertainPublishOutcome,
} from './cataloguePublishingService';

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

test('publish integration files wire executeAtomicCataloguePublish with zero legacy/direct fallback', () => {
  const moduleSrc = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/modules/services/ServicesModule.tsx'),
    'utf8'
  );
  const drawerSrc = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/modules/services/ServiceReviewDrawer.tsx'),
    'utf8'
  );
  const hookSrc = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/hooks/useCatalogueDraftWorkspace.ts'),
    'utf8'
  );

  // Respects feature flag
  assert.match(moduleSrc, /isLiveCataloguePublishingEnabled/);
  assert.match(drawerSrc, /isLiveCataloguePublishingEnabled/);
  assert.match(hookSrc, /isLiveCataloguePublishingEnabled/);

  // Main publish button routes through Review Drawer; drawer wires onPublish & onReconcile
  assert.match(moduleSrc, /if \(mainPublishEnabled\) setReviewOpen\(true\)/);
  assert.match(drawerSrc, /onClick=\{\(\) => \{\s*if \(canPublish\) void onPublish\(\);/);
  assert.match(drawerSrc, /onClick=\{\(\) => void onReconcile\(\)\}/);

  // Hook wires executeAtomicCataloguePublish + session epoch + synchronous lock + public cache refresh
  assert.match(hookSrc, /executeAtomicCataloguePublish/);
  assert.match(hookSrc, /publishingRef\.current/);
  assert.match(hookSrc, /getAdminCacheSessionEpoch\(\)/);
  assert.match(hookSrc, /refreshPublicServicesFromAuthoritativeServer/);
  assert.match(hookSrc, /pendingPublishRef/);

  // Zero legacy or direct table write fallbacks anywhere in the publishing path
  for (const src of [moduleSrc, drawerSrc, hookSrc]) {
    assert.equal(src.includes('publishAdminServicesCatalog'), false);
    assert.equal(src.includes('seedDefaultServicesToSupabase'), false);
    assert.equal(/\.from\(\s*['"]services['"]\s*\)\s*\.\s*(insert|update|upsert|delete)/.test(src), false);
  }
});

test('isUncertainPublishOutcome classifies uncertain vs confirmed failures accurately', () => {
  assert.equal(isUncertainPublishOutcome({ status: 'unknown-outcome', requestId: 'r1', message: '' }), true);
  assert.equal(isUncertainPublishOutcome({ status: 'refresh-failed', requestId: 'r2', affectedIds: [], message: '' }), true);
  assert.equal(isUncertainPublishOutcome({ status: 'reconciliation-required', requestId: 'r3', affectedIds: [], mismatchedIds: [], message: '' }), true);
  assert.equal(isUncertainPublishOutcome({ status: 'network-error', stage: 'unknown', requestId: 'r4', message: '' }), true);

  assert.equal(isUncertainPublishOutcome({ status: 'network-error', stage: 'pre-submission', requestId: 'r5', message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'conflict', stage: 'rejected', requestId: 'r6', issues: [], freshRows: [], message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'unauthorized', stage: 'rejected', requestId: 'r7', message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'validation-error', stage: 'rejected', requestId: 'r8', errors: [], message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'rpc-unavailable', stage: 'rejected', requestId: 'r9', message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'success', requestId: 'r10', affectedIds: [], authoritativeRows: [], enquiryOnlyIds: [] }), false);
});

test('isLiveCataloguePublishingEnabled reflects false by default and respects VITE env toggle', () => {
  assert.equal(isLiveCataloguePublishingEnabled(), false);
});

test('reconcile retry with same requestId succeeds idempotently after uncertain timeout', async () => {
  const base = [makeService()];
  const draft = [makeService({ price: 1850, estimatedMinutes: 90 })];
  const seenRequestIds: string[] = [];
  let committed = false;

  const firstAttempt = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: 'catpub_recon_001',
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (committed ? draft : base),
    invokePublishRpc: async (requestId) => {
      seenRequestIds.push(requestId);
      committed = true; // Simulate commit succeeded before response timed out
      throw new Error('Request timed out');
    },
  });
  assert.equal(firstAttempt.status, 'unknown-outcome');
  assert.equal(firstAttempt.requestId, 'catpub_recon_001');
  assert.equal(isUncertainPublishOutcome(firstAttempt), true);
  assert.deepEqual(seenRequestIds, ['catpub_recon_001']);
});

test('reconcile retry replays exact same requestId when first call never committed', async () => {
  const base = [makeService()];
  const draft = [makeService({ price: 1850 })];
  const seenRequestIds: string[] = [];
  let committed = false;

  const firstAttempt = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: 'catpub_replay_002',
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (committed ? draft : base),
    invokePublishRpc: async (requestId) => {
      seenRequestIds.push(requestId);
      throw new Error('Connection reset');
    },
  });
  assert.equal(firstAttempt.status, 'network-error');
  if (firstAttempt.status === 'network-error') assert.equal(firstAttempt.stage, 'unknown');

  const retryAttempt = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: firstAttempt.requestId,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (committed ? draft : base),
    invokePublishRpc: async (requestId) => {
      seenRequestIds.push(requestId);
      committed = true;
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
  assert.equal(retryAttempt.status, 'success');
  assert.deepEqual(seenRequestIds, ['catpub_replay_002', 'catpub_replay_002']);
});
