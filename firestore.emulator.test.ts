/**
 * Firestore Security Rules Emulator Test Suite (`@firebase/rules-unit-testing`).
 * Verifies against the real Firebase Firestore Emulator:
 * - Public users can read/list ONLY `published == true` services (unpublished drafts denied)
 * - Only verified owner (`adithyaadhi0805@gmail.com`, `email_verified: true`) can write/delete services
 * - Non-owner and unverified owner writes are rejected
 * - Date-range `bookings` queries work only for verified owner and fail for guests
 *
 * Run with: npm run test:emulator
 * (Requires Java 11+ installed locally to boot the Firestore Emulator.)
 */
import test, { after, before, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

const PROJECT_ID = 'arav-assistant';
const OWNER_EMAIL = 'adithyaadhi0805@gmail.com';

let testEnv: RulesTestEnvironment;

function buildValidServicePayload(id: string, published: boolean) {
  return {
    id,
    name: 'Korean Glass Facial',
    categoryId: 'skincare',
    categoryLabel: 'Skin Care & Waxing',
    subgroupTitle: 'Advanced Clinical Facials',
    price: 3000,
    priceDisplay: '₹3,000',
    isOnwards: false,
    bookingServiceId: 'hydrafacial',
    estimatedMinutes: 75,
    isRegularEssential: false,
    isEffectivePick: true,
    published,
    sortOrder: 100,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildValidSettingsPayload(id: string, published: boolean) {
  return {
    id,
    published,
    studioName: 'BE BLUSH Beauty Salon & Academy',
    taglineEn: 'Bridal artistry and Korean facials in Ambur.',
    taglineTa: 'ஆம்பூரில் மணப்பெண் ஒப்பனை மற்றும் சருமப் பராமரிப்பு.',
    phonePrimary: '+91 88254 38080',
    phoneSecondary: '+91 93443 48207',
    whatsappNumber: '918825438080',
    addressLine: 'S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802',
    cityShort: 'Krishnapuram, Ambur',
    instagramHandle: '@beblush_ambur',
    instagramUrl: 'https://www.instagram.com/beblush_ambur/',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur',
    salonOpenHour: 9,
    salonCloseHour: 21,
    bridalOpenHour: 4,
    bridalCloseHour: 21,
    holidays: [{ date: '2026-11-08', label: 'Diwali Studio Holiday', chairScope: 'all' }],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildValidPublicServicesPayload() {
  return {
    id: 'services',
    items: [
      {
        id: 'th-eyebrow',
        name: 'Eyebrow Threading',
        nameTa: 'ஐப்ரோ த்ரெடிங்',
        price: 50,
        priceDisplay: '₹50',
        isOnwards: false,
        bookingServiceId: 'hydrafacial',
        categoryId: 'threading',
        categoryLabel: 'Threading',
        subgroupTitle: 'Threading',
        estimatedMinutes: 10,
        isRegularEssential: true,
        isEffectivePick: false,
        published: true,
        sortOrder: 10,
      },
    ],
    publishedCount: 1,
    hiddenCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildValidPublicSitePayload() {
  return {
    ...buildValidSettingsPayload('site', true),
    id: 'site',
    offers: [
      {
        id: 'bridal-combo',
        enabled: true,
        kickerEn: 'WEDDING SEASON · AMBUR',
        kickerTa: 'திருமண காலம் · ஆம்பூர்',
        titleEn: 'Bridal Combos',
        titleTa: 'மணப்பெண் தொகுப்பு',
        highlightEn: 'Starting ₹1,750',
        highlightTa: 'தொடக்கம் ₹1,750',
        subtitleEn: 'Reserve online with ₹0 advance.',
        subtitleTa: 'முன்பணம் இன்றி பதிவு செய்க.',
        ctaEn: 'Book Now',
        ctaTa: 'முன்பதிவு செய்க',
        bookingServiceId: 'mk-hd',
      },
    ],
  };
}

function buildValidCustomerPayload(phoneDigits: string) {
  return {
    id: phoneDigits,
    phoneDigits,
    phoneDisplay: '+91 98765 43210',
    name: 'Priya S',
    vip: true,
    preferredChair: 'bridal',
    tags: ['VIP', 'Bridal'],
    notes: 'Prefers subtle matte finish',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

before(async () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

test('Public users can read published services, but cannot read unpublished drafts or write', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'services', 'svc-pub'), buildValidServicePayload('svc-pub', true));
    await setDoc(doc(db, 'services', 'svc-draft'), buildValidServicePayload('svc-draft', false));
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anonDb, 'services', 'svc-pub')));
  await assertSucceeds(
    getDocs(query(collection(anonDb, 'services'), where('published', '==', true)))
  );

  // Unpublished draft reads and unfiltered list queries must fail for public users
  await assertFails(getDoc(doc(anonDb, 'services', 'svc-draft')));
  await assertFails(getDocs(collection(anonDb, 'services')));

  // Unauthenticated writes must fail
  await assertFails(setDoc(doc(anonDb, 'services', 'svc-hack'), buildValidServicePayload('svc-hack', true)));
  await assertFails(deleteDoc(doc(anonDb, 'services', 'svc-pub')));
});

test('Only verified owner can read drafts, create, update, and delete services', async () => {
  const strangerDb = testEnv
    .authenticatedContext('stranger_uid', {
      email: 'stranger@example.com',
      email_verified: true,
    })
    .firestore();

  const unverifiedOwnerDb = testEnv
    .authenticatedContext('owner_unverified', {
      email: OWNER_EMAIL,
      email_verified: false,
    })
    .firestore();

  const ownerDb = testEnv
    .authenticatedContext('owner_uid', {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();

  await assertFails(
    setDoc(doc(strangerDb, 'services', 'svc-stranger'), buildValidServicePayload('svc-stranger', true))
  );
  await assertFails(
    setDoc(
      doc(unverifiedOwnerDb, 'services', 'svc-unverified'),
      buildValidServicePayload('svc-unverified', true)
    )
  );

  await assertSucceeds(
    setDoc(doc(ownerDb, 'services', 'svc-draft-1'), buildValidServicePayload('svc-draft-1', false))
  );
  await assertSucceeds(getDoc(doc(ownerDb, 'services', 'svc-draft-1')));
  await assertSucceeds(getDocs(collection(ownerDb, 'services')));
  await assertSucceeds(deleteDoc(doc(ownerDb, 'services', 'svc-draft-1')));
});

test('Invalid service schema payloads are rejected even for verified owner', async () => {
  const ownerDb = testEnv
    .authenticatedContext('owner_uid', {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();

  await assertFails(
    setDoc(doc(ownerDb, 'services', 'svc-bad-price'), {
      ...buildValidServicePayload('svc-bad-price', true),
      price: -50,
    })
  );

  await assertFails(
    setDoc(doc(ownerDb, 'services', 'svc-extra-field'), {
      ...buildValidServicePayload('svc-extra-field', true),
      injectedAdminFlag: true,
    })
  );
});

test('Public users can read published studio settings only, while only verified owner can write/update', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'settings', 'studio'), buildValidSettingsPayload('studio', true));
    await setDoc(doc(db, 'settings', 'studio_draft'), buildValidSettingsPayload('studio_draft', false));
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anonDb, 'settings', 'studio')));
  await assertSucceeds(
    getDocs(query(collection(anonDb, 'settings'), where('published', '==', true)))
  );

  // Unpublished settings draft reads, unfiltered queries, and public writes must fail
  await assertFails(getDoc(doc(anonDb, 'settings', 'studio_draft')));
  await assertFails(getDocs(collection(anonDb, 'settings')));
  await assertFails(setDoc(doc(anonDb, 'settings', 'studio'), buildValidSettingsPayload('studio', true)));

  const strangerDb = testEnv
    .authenticatedContext('stranger_settings_uid', {
      email: 'stranger@example.com',
      email_verified: true,
    })
    .firestore();
  await assertFails(
    setDoc(doc(strangerDb, 'settings', 'studio_hack'), buildValidSettingsPayload('studio_hack', true))
  );

  const ownerDb = testEnv
    .authenticatedContext('owner_uid', {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();

  await assertSucceeds(getDoc(doc(ownerDb, 'settings', 'studio_draft')));
  await assertSucceeds(
    updateDoc(doc(ownerDb, 'settings', 'studio'), {
      salonOpenHour: 10,
      salonCloseHour: 20,
      updatedAt: serverTimestamp(),
    })
  );

  // Invalid hours (close <= open) must fail even for verified owner
  await assertFails(
    setDoc(doc(ownerDb, 'settings', 'studio_bad_hours'), {
      ...buildValidSettingsPayload('studio_bad_hours', true),
      salonOpenHour: 18,
      salonCloseHour: 18,
    })
  );
});

test('Customers (/customers) denies all public and stranger access; only verified owner can read and write', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'customers', '919876543210'), buildValidCustomerPayload('919876543210'));
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anonDb, 'customers', '919876543210')));
  await assertFails(getDocs(collection(anonDb, 'customers')));
  await assertFails(
    setDoc(doc(anonDb, 'customers', '919999988888'), buildValidCustomerPayload('919999988888'))
  );

  const strangerDb = testEnv
    .authenticatedContext('stranger_customer_uid', {
      email: 'stranger@example.com',
      email_verified: true,
    })
    .firestore();
  await assertFails(getDoc(doc(strangerDb, 'customers', '919876543210')));
  await assertFails(getDocs(collection(strangerDb, 'customers')));
  await assertFails(
    setDoc(doc(strangerDb, 'customers', '919999988888'), buildValidCustomerPayload('919999988888'))
  );

  const ownerDb = testEnv
    .authenticatedContext('owner_uid', {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();

  await assertSucceeds(getDoc(doc(ownerDb, 'customers', '919876543210')));
  await assertSucceeds(getDocs(collection(ownerDb, 'customers')));
  await assertSucceeds(
    setDoc(doc(ownerDb, 'customers', '919111222333'), buildValidCustomerPayload('919111222333'))
  );
  await assertSucceeds(
    updateDoc(doc(ownerDb, 'customers', '919111222333'), {
      notes: 'Updated keratin aftercare note',
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(deleteDoc(doc(ownerDb, 'customers', '919111222333')));

  // Invalid customer doc ID or extra injected fields must fail
  await assertFails(
    setDoc(doc(ownerDb, 'customers', 'bad-id'), buildValidCustomerPayload('bad-id'))
  );
  await assertFails(
    setDoc(doc(ownerDb, 'customers', '919222333444'), {
      ...buildValidCustomerPayload('919222333444'),
      unexpectedRole: 'admin',
    })
  );
});

test('Date-range bookings queries succeed only for verified owner and fail for guests or strangers', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'bookings', 'bk_20261216_11_test'), {
      referenceCode: 'BB-20261216-ABCD',
      chairId: 'salon',
      slotKey: '2026-12-16_salon_11-00',
      date: '2026-12-16',
      hour: 11,
      serviceId: 'hydrafacial',
      serviceName: 'Hydra Facial',
      priceLabel: '₹4,000',
      customerName: 'Ananya S',
      customerPhone: '919876543210',
      notes: '',
      status: 'completed',
      source: 'online',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  const rangeQueryForAnon = query(
    collection(anonDb, 'bookings'),
    where('date', '>=', '2026-12-01'),
    where('date', '<=', '2026-12-31')
  );
  await assertFails(getDocs(rangeQueryForAnon));

  const strangerDb = testEnv
    .authenticatedContext('stranger_bookings_uid', {
      email: 'stranger@example.com',
      email_verified: true,
    })
    .firestore();
  await assertFails(
    getDocs(
      query(
        collection(strangerDb, 'bookings'),
        where('date', '>=', '2026-12-01'),
        where('date', '<=', '2026-12-31')
      )
    )
  );

  const ownerDb = testEnv
    .authenticatedContext('owner_uid', {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();
  await assertSucceeds(
    getDocs(
      query(
        collection(ownerDb, 'bookings'),
        where('date', '>=', '2026-12-01'),
        where('date', '<=', '2026-12-31')
      )
    )
  );
});

test('public/services and public/site are readable by anyone, writable only by verified owner', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'public', 'services'), buildValidPublicServicesPayload());
    await setDoc(doc(db, 'public', 'site'), buildValidPublicSitePayload());
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anonDb, 'public', 'services')));
  await assertSucceeds(getDoc(doc(anonDb, 'public', 'site')));
  await assertSucceeds(getDocs(collection(anonDb, 'public')));

  // Random doc IDs under /public must not be readable or writable by anyone
  await assertFails(getDoc(doc(anonDb, 'public', 'secret')));
  await assertFails(setDoc(doc(anonDb, 'public', 'services'), buildValidPublicServicesPayload()));
  await assertFails(setDoc(doc(anonDb, 'public', 'site'), buildValidPublicSitePayload()));
  await assertFails(deleteDoc(doc(anonDb, 'public', 'site')));

  const strangerDb = testEnv
    .authenticatedContext('stranger_public_uid', {
      email: 'stranger@example.com',
      email_verified: true,
    })
    .firestore();
  await assertFails(
    setDoc(doc(strangerDb, 'public', 'services'), buildValidPublicServicesPayload())
  );
  await assertFails(
    updateDoc(doc(strangerDb, 'public', 'site'), {
      phonePrimary: '+91 00000 00000',
      updatedAt: serverTimestamp(),
    })
  );

  const ownerDb = testEnv
    .authenticatedContext('owner_uid', {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();

  await assertSucceeds(
    updateDoc(doc(ownerDb, 'public', 'services'), {
      publishedCount: 2,
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    updateDoc(doc(ownerDb, 'public', 'site'), {
      salonOpenHour: 10,
      salonCloseHour: 20,
      updatedAt: serverTimestamp(),
    })
  );

  // Invalid doc IDs or invalid schema bounds must fail even for verified owner
  await assertFails(setDoc(doc(ownerDb, 'public', 'other'), buildValidPublicSitePayload()));
  await assertFails(
    setDoc(doc(ownerDb, 'public', 'site'), {
      ...buildValidPublicSitePayload(),
      salonOpenHour: 20,
      salonCloseHour: 19,
    })
  );
});

test('Verified owner can confirm legacy pre-Dec-16 bookings, slotLocks, and bookingPasses without weakening create', async () => {
  const legacySlotKey = '2026-12-02_10-00';
  const legacyBookingId = 'bk_20261202_10_legacy01';
  const dec14SlotKey = '2026-12-15_salon_11-00';
  const dec14BookingId = 'bk_20261215_11_dec14pass';
  const dec14PassKey = 'BB-261215-PASS_919876543210';

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'slotLocks', legacySlotKey), {
      date: '2026-12-02',
      hour: 10,
      status: 'held',
      bookingId: legacyBookingId,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'bookings', legacyBookingId), {
      referenceCode: 'BB-261202-SUPR',
      slotKey: legacySlotKey,
      date: '2026-12-02',
      hour: 10,
      serviceId: 'cleanup',
      serviceName: 'Fruit Clean Up',
      priceLabel: '₹499',
      customerName: 'Supritha',
      customerPhone: '919876543210',
      notes: '',
      status: 'held',
      confirmationChannel: 'none',
      reminder24hStatus: 'pending',
      reminder2hStatus: 'pending',
      reminder24hDueAt: '2026-12-01T10:00:00',
      reminder2hDueAt: '2026-12-02T08:00:00',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'slotLocks', dec14SlotKey), {
      date: '2026-12-15',
      chairId: 'salon',
      hour: 11,
      status: 'held',
      bookingId: dec14BookingId,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'bookings', dec14BookingId), {
      referenceCode: 'BB-261215-PASS',
      passKey: dec14PassKey,
      chairId: 'salon',
      slotKey: dec14SlotKey,
      slotCount: 1,
      slotKeys: [dec14SlotKey],
      estimatedMinutes: 60,
      date: '2026-12-15',
      hour: 11,
      serviceId: 'cleanup',
      serviceName: 'Fruit Clean Up',
      priceLabel: '₹499',
      customerName: 'Asha',
      customerPhone: '919876543210',
      notes: '',
      status: 'held',
      source: 'online',
      paymentTerms: 'pay_at_studio',
      confirmationChannel: 'none',
      reminder24hStatus: 'pending',
      reminder2hStatus: 'pending',
      reminder24hDueAt: '2026-12-14T11:00:00',
      reminder2hDueAt: '2026-12-15T09:00:00',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'bookingPasses', dec14PassKey), {
      bookingId: dec14BookingId,
      referenceCode: 'BB-261215-PASS',
      chairId: 'salon',
      date: '2026-12-15',
      hour: 11,
      slotKey: dec14SlotKey,
      slotCount: 1,
      slotKeys: [dec14SlotKey],
      estimatedMinutes: 60,
      startEpochMs: 1797312600000,
      serviceName: 'Fruit Clean Up',
      priceLabel: '₹499',
      customerName: 'Asha',
      notes: '',
      status: 'held',
      paymentTerms: 'pay_at_studio',
      updatedAt: serverTimestamp(),
    });
  });

  const ownerDb = testEnv
    .authenticatedContext('owner_uid', {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();

  await assertSucceeds(
    runTransaction(ownerDb, async (tx) => {
      tx.update(doc(ownerDb, 'slotLocks', legacySlotKey), {
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
      tx.update(doc(ownerDb, 'bookings', legacyBookingId), {
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
    })
  );

  await assertSucceeds(
    runTransaction(ownerDb, async (tx) => {
      tx.update(doc(ownerDb, 'slotLocks', dec14SlotKey), {
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
      tx.update(doc(ownerDb, 'bookings', dec14BookingId), {
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
      tx.update(doc(ownerDb, 'bookingPasses', dec14PassKey), {
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
    })
  );
});
