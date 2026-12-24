import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CatalogServiceRecord } from './serviceCatalogRules';
import { createCatalogueDraftSession, stageCatalogueDraft, refreshCatalogueDraft, discardCatalogueDraft, saveCatalogueDraftSession, readCatalogueDraftSession, clearCatalogueDraftSession } from './catalogueDraftSession.js';
import { planCatalogueChanges } from './catalogueChangePlan.js';

const row = (id: string, price = 100): CatalogServiceRecord => ({
  id, name: id, price, priceDisplay: '₹' + price, published: true, estimatedMinutes: 60,
  categoryId: 'skincare', categoryLabel: 'Skin', subgroupTitle: 'Facials', bookingServiceId: 'hydrafacial',
  isRegularEssential: false, isEffectivePick: false, sortOrder: 10,
});
test('staging never changes base or current; refresh preserves draft and identifies conflict', () => {
  const original = createCatalogueDraftSession(1, [row('aa')]);
  const staged = stageCatalogueDraft(original, [row('aa', 200)]);
  const refreshed = refreshCatalogueDraft(staged, [row('aa', 300), row('bb')]);
  assert.equal(original.draft[0].price, 100);
  assert.equal(refreshed.base[0].price, 100);
  assert.equal(refreshed.current[0].price, 300);
  assert.equal(refreshed.draft[0].price, 200);
  assert.equal(planCatalogueChanges(refreshed.base, refreshed.draft, refreshed.current).canPublish, false);
});
test('clean workspace rebases; discard resets to latest verified server state', () => {
  const initial = createCatalogueDraftSession(1, [row('aa')]);
  const fresh = refreshCatalogueDraft(initial, [row('aa', 300), row('bb')]);
  assert.equal(fresh.draft.length, 2);
  const staged = stageCatalogueDraft(fresh, [row('aa', 400), row('bb')]);
  const discarded = discardCatalogueDraft(staged);
  assert.deepEqual(discarded.draft, fresh.current);
});
test('missing original or duplicate IDs cannot be staged; reversible hide is permitted', () => {
  const original = createCatalogueDraftSession(1, [row('aa')]);
  assert.throws(() => stageCatalogueDraft(original, []));
  assert.throws(() => stageCatalogueDraft(original, [row('aa'), row('aa')]));
  assert.equal(stageCatalogueDraft(original, [{ ...row('aa'), published: false }]).draft[0].published, false);
});
test('workspace is session-bound and stale async saves are rejected', () => {
  clearCatalogueDraftSession();
  const original = createCatalogueDraftSession(10, [row('aa')]);
  assert.equal(saveCatalogueDraftSession(original, 10), true);
  assert.equal(readCatalogueDraftSession(10), original);
  assert.equal(readCatalogueDraftSession(11), null);
  clearCatalogueDraftSession();
  assert.equal(saveCatalogueDraftSession(original, 11), false);
  assert.equal(readCatalogueDraftSession(11), null);
});
