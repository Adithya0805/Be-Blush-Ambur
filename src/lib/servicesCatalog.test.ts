import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CatalogServiceRecord,
  diffServicesCatalog,
  filterPublishedCatalogServices,
  formatServicePriceDisplay,
  formatServicePriceLocalized,
  generateServiceId,
  getLocalizedCategoryLabel,
  getLocalizedServiceBenefit,
  getLocalizedServiceName,
  sanitizeCatalogServiceItem,
  sanitizePublicServicesList,
  serializeServiceItemForFirestore,
  validateServiceRecordBounds,
} from './serviceCatalogRules.js';

function makeService(overrides: Partial<CatalogServiceRecord> = {}): CatalogServiceRecord {
  return {
    id: 'th-eyebrow',
    name: 'Eyebrow Threading',
    price: 50,
    priceDisplay: '₹50',
    isOnwards: false,
    bookingServiceId: 'hydrafacial',
    categoryId: 'threading',
    categoryLabel: 'Threading',
    subgroupTitle: 'Face & Brow Shaping',
    estimatedMinutes: 10,
    isRegularEssential: true,
    isEffectivePick: false,
    published: true,
    sortOrder: 10,
    ...overrides,
  };
}

test('formatServicePriceDisplay formats INR prices and onwards suffix cleanly', () => {
  assert.equal(formatServicePriceDisplay(4000, false), '₹4,000');
  assert.equal(formatServicePriceDisplay(600, true), '₹600 onwards');
  assert.equal(formatServicePriceDisplay(-10, false), '₹0');
});

test('filterPublishedCatalogServices excludes unpublished drafts and sorts by sortOrder', () => {
  const items = [
    makeService({ id: 'svc-b', name: 'Service B', published: true, sortOrder: 30 }),
    makeService({ id: 'svc-draft', name: 'Draft Item', published: false, sortOrder: 10 }),
    makeService({ id: 'svc-a', name: 'Service A', published: true, sortOrder: 20 }),
  ];
  const visible = filterPublishedCatalogServices(items);
  assert.deepEqual(
    visible.map((s) => s.id),
    ['svc-a', 'svc-b']
  );
});

test('validateServiceRecordBounds enforces ID, category, price, and duration limits', () => {
  assert.equal(validateServiceRecordBounds(makeService()), true);
  assert.equal(validateServiceRecordBounds(makeService({ price: -1 })), false);
  assert.equal(validateServiceRecordBounds(makeService({ estimatedMinutes: 2 })), false);
  assert.equal(validateServiceRecordBounds(makeService({ id: 'bad id with space' })), false);
  const generated = generateServiceId('Korean Glass Facial');
  assert.match(generated, /^svc-korean-glass-facial-[a-z0-9]+$/);
});

test('services and hidden items resolve consistently in both English and Tamil', () => {
  const live = [
    makeService({
      id: 'sk-hydrafacial',
      name: 'Korean Glass Facial',
      nameTa: 'கொரியன் கிளாஸ் ஃபேஷியல்',
      benefitHint: 'Brightening glow',
      benefitHintTa: 'முகம் பொலிவு பெறும்',
      price: 3000,
      isOnwards: true,
      categoryId: 'skincare',
      published: true,
      sortOrder: 10,
    }),
    makeService({
      id: 'svc-hidden-item',
      name: 'Hidden Seasonal Pack',
      nameTa: 'மறைக்கப்பட்ட தொகுப்பு',
      price: 1999,
      published: false,
      sortOrder: 5,
    }),
  ];

  // Hidden items must be excluded before rendering either EN or தமிழ் lists
  const visible = filterPublishedCatalogServices(live);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].id, 'sk-hydrafacial');

  assert.equal(getLocalizedServiceName(visible[0], 'en'), 'Korean Glass Facial');
  assert.equal(getLocalizedServiceName(visible[0], 'ta'), 'கொரியன் கிளாஸ் ஃபேஷியல்');
  assert.equal(getLocalizedServiceBenefit(visible[0], 'en'), 'Brightening glow');
  assert.equal(getLocalizedServiceBenefit(visible[0], 'ta'), 'முகம் பொலிவு பெறும்');
  assert.equal(formatServicePriceLocalized(3000, true, 'en'), '₹3,000 onwards');
  assert.equal(formatServicePriceLocalized(3000, true, 'ta'), '₹3,000 முதல்');
  assert.equal(getLocalizedCategoryLabel('skincare', 'Skin & Wax', 'ta'), 'சருமம் & வாக்ஸ்');

  // Verify draft diff & Firestore payload serialization omits undefined values
  const draft = sanitizePublicServicesList([
    { ...live[0], price: 3500 },
    live[1],
  ]);
  const diff = diffServicesCatalog(draft, live);
  assert.equal(diff.hasChanges, true);
  assert.equal(diff.changedCount, 1);

  const serialized = serializeServiceItemForFirestore(
    sanitizeCatalogServiceItem({
      id: 'svc-new',
      name: 'Organic Glow Facial',
      price: 1800,
      categoryId: 'skincare',
      published: true,
    })!
  );
  for (const val of Object.values(serialized)) {
    assert.notEqual(val, undefined);
  }
});
