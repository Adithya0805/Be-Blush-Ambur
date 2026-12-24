import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CatalogServiceRecord } from './serviceCatalogRules';
import {
  executeAtomicCataloguePublish,
  findMismatchedSubmittedEntries,
  isLiveCataloguePublishingEnabled,
  isUncertainPublishOutcome,
  replayExactCataloguePublish,
  type AtomicCatalogueChangeEntry,
} from './cataloguePublishingService';
import {
  acquireCataloguePublishLock,
  clearCatalogueDraftSession,
  isCataloguePublishInFlight,
  readPendingCataloguePublish,
  releaseCataloguePublishLock,
  savePendingCataloguePublish,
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

  assert.match(moduleSrc, /isLiveCataloguePublishingEnabled/);
  assert.match(drawerSrc, /isLiveCataloguePublishingEnabled/);
  assert.match(hookSrc, /isLiveCataloguePublishingEnabled/);
  assert.match(moduleSrc, /if \(mainPublishEnabled\) setReviewOpen\(true\)/);
  assert.match(drawerSrc, /onClick=\{\(\) => \{\s*if \(canPublish\) void onPublish\(\);/);
  assert.match(drawerSrc, /onClick=\{\(\) => void onReconcile\(\)\}/);
  assert.match(hookSrc, /executeAtomicCataloguePublish/);
  assert.match(hookSrc, /replayExactCataloguePublish/);
  assert.match(hookSrc, /beforeRpcSubmit:/);
  assert.match(hookSrc, /readPendingCataloguePublish/);
  assert.match(hookSrc, /savePendingCataloguePublish/);
  assert.match(hookSrc, /acquireCataloguePublishLock/);
  assert.match(hookSrc, /releaseCataloguePublishLock/);
  assert.match(hookSrc, /refreshPublicServicesFromAuthoritativeServer/);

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
  assert.equal(isUncertainPublishOutcome({ status: 'unauthorized', stage: 'pre-submission', requestId: 'r7b', message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'validation-error', stage: 'rejected', requestId: 'r8', errors: [], message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'rpc-unavailable', stage: 'rejected', requestId: 'r9', message: '' }), false);
  assert.equal(isUncertainPublishOutcome({ status: 'success', requestId: 'r10', affectedIds: [], authoritativeRows: [], enquiryOnlyIds: [] }), false);
});

test('isLiveCataloguePublishingEnabled defaults to false', () => {
  assert.equal(isLiveCataloguePublishingEnabled(), false);
});

test('uncertain-outcome reconciliation succeeds for already-committed newly created service (no id-already-exists conflict)', async () => {
  const existing = makeService();
  const created = makeService({
    id: 'sk-new-glow',
    name: 'New Glow Ritual',
    price: 2200,
    priceDisplay: '₹2,200',
    published: false,
    sortOrder: 90,
  });
  let committed = false;
  let rpcCalls = 0;

  const first = await executeAtomicCataloguePublish({
    base: [existing],
    draft: [existing, created],
    requestId: 'catpub_create_001',
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (committed ? [existing, created] : [existing]),
    invokePublishRpc: async () => {
      rpcCalls += 1;
      committed = true; // Server committed the CREATE before response timed out
      throw new Error('Request timed out');
    },
  });

  assert.equal(first.status, 'unknown-outcome');
  assert.equal(first.requestId, 'catpub_create_001');
  assert.ok('submittedEntries' in first && first.submittedEntries?.length === 1);
  assert.equal(first.submittedEntries![0].kind, 'create');
  assert.equal(rpcCalls, 1);

  let publicRefreshed = false;
  const reconciled = await replayExactCataloguePublish({
    requestId: first.requestId,
    entries: first.submittedEntries!,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => [existing, created],
    invokePublishRpc: async () => {
      rpcCalls += 1;
      throw new Error('Should not re-invoke RPC when create already committed cleanly');
    },
    onAfterVerifiedPublish: () => {
      publicRefreshed = true;
    },
  });

  assert.equal(reconciled.status, 'success');
  assert.equal(rpcCalls, 1);
  assert.equal(publicRefreshed, true);
  if (reconciled.status === 'success') {
    assert.deepEqual(reconciled.affectedIds, ['sk-new-glow']);
  }
});

test('mixed create/update/unpublish batch reconciles cleanly when already committed AND replays exact payload when uncommitted', async () => {
  const sUpdate = makeService({ id: 'svc-update', name: 'Service Update', price: 1000 });
  const sHide = makeService({ id: 'svc-hide', name: 'Service Hide', price: 800, published: true });
  const sCreate = makeService({ id: 'svc-new', name: 'Service New', price: 2500, published: false });

  const base = [sUpdate, sHide];
  const draft = [
    { ...sUpdate, price: 1350, priceDisplay: '₹1,350' },
    { ...sHide, published: false },
    sCreate,
  ];

  // Case A: Committed before timeout -> replay detects all 3 match persisted state
  let committedA = false;
  let callsA = 0;
  const firstA = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: 'catpub_mixed_a',
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (committedA ? draft : base),
    invokePublishRpc: async () => {
      callsA += 1;
      committedA = true;
      throw new Error('Request timed out');
    },
  });
  assert.equal(firstA.status, 'unknown-outcome');
  assert.equal(firstA.submittedEntries?.length, 3);
  assert.deepEqual(
    firstA.submittedEntries?.map((e) => `${e.kind}:${e.id}`).sort(),
    ['create:svc-new', 'unpublish:svc-hide', 'update:svc-update']
  );
  assert.deepEqual(findMismatchedSubmittedEntries(draft, firstA.submittedEntries!), []);

  const reconA = await replayExactCataloguePublish({
    requestId: firstA.requestId,
    entries: firstA.submittedEntries!,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => draft,
    invokePublishRpc: async () => {
      callsA += 1;
      throw new Error('Should not re-invoke RPC');
    },
  });
  assert.equal(reconA.status, 'success');
  assert.equal(callsA, 1);

  // Case B: Never committed -> replay submits EXACT original entries & requestId verbatim
  let committedB = false;
  const payloadsSeen: Array<{ requestId: string; entries: AtomicCatalogueChangeEntry[] }> = [];
  const firstB = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: 'catpub_mixed_b',
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (committedB ? draft : base),
    invokePublishRpc: async (requestId, entries) => {
      payloadsSeen.push({ requestId, entries });
      throw new Error('Connection reset');
    },
  });
  assert.equal(firstB.status, 'network-error');
  assert.ok('submittedEntries' in firstB && firstB.submittedEntries?.length === 3);

  const reconB = await replayExactCataloguePublish({
    requestId: firstB.requestId,
    entries: firstB.submittedEntries!,
    allowLiveRpc: true,
    fetchFreshCatalogue: async () => (committedB ? draft : base),
    invokePublishRpc: async (requestId, entries) => {
      payloadsSeen.push({ requestId, entries });
      committedB = true;
      return {
        data: {
          request_id: requestId,
          affected_ids: entries.map((e) => e.id),
          affected_count: entries.length,
          services: [],
        },
        error: null,
      };
    },
  });
  assert.equal(reconB.status, 'success');
  assert.equal(payloadsSeen.length, 2);
  assert.equal(payloadsSeen[0].requestId, payloadsSeen[1].requestId);
  assert.deepEqual(payloadsSeen[0].entries, payloadsSeen[1].entries);
});

test('beforeRpcSubmit session-epoch check aborts BEFORE invoking RPC', async () => {
  const base = [makeService()];
  const draft = [makeService({ price: 1850 })];
  let activeEpoch = 1;
  let rpcInvoked = false;

  const outcome = await executeAtomicCataloguePublish({
    base,
    draft,
    requestId: 'catpub_epoch_abort',
    allowLiveRpc: true,
    beforeRpcSubmit: () => activeEpoch === 1,
    fetchFreshCatalogue: async () => {
      activeEpoch = 2; // Session changed while fetching fresh snapshot!
      return base;
    },
    invokePublishRpc: async () => {
      rpcInvoked = true;
      throw new Error('RPC must NOT be called after session epoch changed');
    },
  });

  assert.equal(rpcInvoked, false);
  assert.equal(outcome.status, 'unauthorized');
  if (outcome.status === 'unauthorized') {
    assert.equal(outcome.stage, 'pre-submission');
  }
});

test('pending publish state and locks survive remount within same epoch and isolate across epoch change', () => {
  clearCatalogueDraftSession();
  const base = [makeService()];
  const draft = [makeService({ price: 1999 })];
  const entry: AtomicCatalogueChangeEntry = {
    kind: 'update',
    id: base[0].id,
    expected: {
      id: base[0].id,
      category_id: base[0].categoryId,
      category_label: base[0].categoryLabel,
      subgroup_title: base[0].subgroupTitle,
      name: base[0].name,
      name_ta: base[0].nameTa ?? null,
      price: base[0].price,
      price_display: base[0].priceDisplay,
      is_onwards: Boolean(base[0].isOnwards),
      qualifier: null,
      waxing_variant: null,
      booking_service_id: base[0].bookingServiceId,
      estimated_minutes: base[0].estimatedMinutes,
      is_regular_essential: Boolean(base[0].isRegularEssential),
      is_effective_pick: Boolean(base[0].isEffectivePick),
      benefit_hint: base[0].benefitHint ?? null,
      benefit_hint_ta: base[0].benefitHintTa ?? null,
      published: base[0].published,
      sort_order: base[0].sortOrder,
    },
    after: {
      id: draft[0].id,
      category_id: draft[0].categoryId,
      category_label: draft[0].categoryLabel,
      subgroup_title: draft[0].subgroupTitle,
      name: draft[0].name,
      name_ta: draft[0].nameTa ?? null,
      price: draft[0].price,
      price_display: draft[0].priceDisplay,
      is_onwards: Boolean(draft[0].isOnwards),
      qualifier: null,
      waxing_variant: null,
      booking_service_id: draft[0].bookingServiceId,
      estimated_minutes: draft[0].estimatedMinutes,
      is_regular_essential: Boolean(draft[0].isRegularEssential),
      is_effective_pick: Boolean(draft[0].isEffectivePick),
      benefit_hint: draft[0].benefitHint ?? null,
      benefit_hint_ta: draft[0].benefitHintTa ?? null,
      published: draft[0].published,
      sort_order: draft[0].sortOrder,
    },
  };

  assert.equal(
    savePendingCataloguePublish(
      {
        epoch: 10,
        requestId: 'catpub_nav_persist',
        approvedBase: base,
        approvedDraft: draft,
        submittedEntries: [entry],
        status: 'unknown-outcome',
        message: 'Timeout',
      },
      10
    ),
    true
  );

  // Same session epoch sees pending publish & exact submittedEntries
  const readSame = readPendingCataloguePublish(10);
  assert.equal(readSame?.requestId, 'catpub_nav_persist');
  assert.equal(readSame?.submittedEntries.length, 1);

  // Different session epoch cannot see or overwrite it
  assert.equal(readPendingCataloguePublish(11), null);
  assert.equal(
    savePendingCataloguePublish(
      {
        epoch: 10,
        requestId: 'catpub_stale_write',
        approvedBase: base,
        approvedDraft: draft,
        submittedEntries: [entry],
        status: 'unknown-outcome',
        message: 'Stale',
      },
      11
    ),
    false
  );

  // Per-epoch locks prevent overlapping publish in same epoch without blocking new epoch, and release cleanly
  assert.equal(acquireCataloguePublishLock(10), true);
  assert.equal(acquireCataloguePublishLock(10), false);
  assert.equal(isCataloguePublishInFlight(10), true);
  assert.equal(acquireCataloguePublishLock(11), true);
  releaseCataloguePublishLock(10);
  assert.equal(isCataloguePublishInFlight(10), false);
  assert.equal(isCataloguePublishInFlight(11), true);
  releaseCataloguePublishLock(11);
  assert.equal(isCataloguePublishInFlight(11), false);

  clearCatalogueDraftSession();
  assert.equal(readPendingCataloguePublish(10), null);
});
