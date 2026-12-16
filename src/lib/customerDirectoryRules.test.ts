import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aggregateCustomersFromBookings,
  buildCustomerFollowUpWhatsAppUrl,
  CustomerBookingSummaryInput,
  CustomerProfileRecord,
  formatCustomerPhoneDisplay,
  normalizeCustomerPhoneKey,
  parsePriceAmountInr,
  sanitizeCustomerProfileInput,
  shiftLocalDateStr,
} from './customerDirectoryRules.js';

test('parsePriceAmountInr and phone helpers format Indian numbers and prices accurately', () => {
  assert.equal(parsePriceAmountInr('₹4,000'), 4000);
  assert.equal(parsePriceAmountInr('₹10,000+'), 10000);
  assert.equal(parsePriceAmountInr('Pay at Studio'), 0);

  assert.equal(normalizeCustomerPhoneKey('98765 43210'), '919876543210');
  assert.equal(normalizeCustomerPhoneKey('+91-98765-43210'), '919876543210');
  assert.equal(normalizeCustomerPhoneKey('12345'), '');

  assert.equal(formatCustomerPhoneDisplay('9876543210'), '+91 98765 43210');
});

test('sanitizeCustomerProfileInput enforces valid phone ID, name length, tags cap, and chair', () => {
  assert.equal(sanitizeCustomerProfileInput({ name: 'A', phoneDigits: '9876543210' }), null);
  assert.equal(sanitizeCustomerProfileInput({ name: 'Priya', phoneDigits: '12345' }), null);

  const profile = sanitizeCustomerProfileInput({
    name: '  Divya Karthik  ',
    phoneDigits: '98765 43210',
    vip: true,
    preferredChair: 'bridal',
    tags: ['Bridal', 'bridal', '  Sensitive Skin  ', '', 'VIP'],
    notes: '  Prefers matte base  ',
  });

  assert.ok(profile);
  assert.equal(profile.id, '919876543210');
  assert.equal(profile.phoneDisplay, '+91 98765 43210');
  assert.equal(profile.name, 'Divya Karthik');
  assert.equal(profile.vip, true);
  assert.equal(profile.preferredChair, 'bridal');
  assert.deepEqual(profile.tags, ['Bridal', 'Sensitive Skin', 'VIP']);
  assert.equal(profile.notes, 'Prefers matte base');
});

test('aggregateCustomersFromBookings groups by phone, computes visits/spend, and merges CRM profiles', () => {
  const bookings: CustomerBookingSummaryInput[] = [
    {
      id: 'b1',
      referenceCode: 'BB-1',
      chairId: 'salon',
      date: '2026-12-01',
      hour: 11,
      slotCount: 1,
      estimatedMinutes: 60,
      serviceId: 'hydrafacial',
      serviceName: 'Hydra Facial',
      priceLabel: '₹4,000',
      customerName: 'Ananya S',
      customerPhone: '9876543210',
      notes: '',
      status: 'completed',
      source: 'online',
    },
    {
      id: 'b2',
      referenceCode: 'BB-2',
      chairId: 'bridal',
      date: '2026-12-10',
      hour: 6,
      slotCount: 3,
      estimatedMinutes: 180,
      serviceId: 'muhurtham-bridal',
      serviceName: 'Muhurtham Bridal',
      priceLabel: '₹25,000',
      customerName: 'Ananya S',
      customerPhone: '+91 98765 43210',
      notes: '',
      status: 'confirmed',
      source: 'online',
    },
    {
      id: 'b3',
      referenceCode: 'BB-3',
      chairId: 'salon',
      date: '2026-12-12',
      hour: 15,
      slotCount: 1,
      estimatedMinutes: 45,
      serviceId: 'haircut',
      serviceName: 'Haircut',
      priceLabel: '₹500+',
      customerName: 'Ananya S',
      customerPhone: '919876543210',
      notes: '',
      status: 'cancelled',
      source: 'walkin',
    },
    {
      id: 'b4',
      referenceCode: 'BB-4',
      chairId: 'salon',
      date: '2026-12-15',
      hour: 12,
      slotCount: 1,
      estimatedMinutes: 60,
      serviceId: 'keratin',
      serviceName: 'Keratin',
      priceLabel: '₹4,300',
      customerName: 'Meera R',
      customerPhone: '9988776655',
      notes: '',
      status: 'held',
      source: 'online',
    },
  ];

  const savedProfiles: CustomerProfileRecord[] = [
    {
      id: '919111222333',
      phoneDigits: '919111222333',
      phoneDisplay: '+91 91112 22333',
      name: 'Kavya VIP',
      vip: true,
      preferredChair: 'bridal',
      tags: ['VIP', 'Bridal'],
      notes: 'Bridal enquiry in Jan',
    },
  ];

  const directory = aggregateCustomersFromBookings(bookings, savedProfiles);
  assert.equal(directory.length, 3);

  // VIP profile with no bookings in range still appears first
  assert.equal(directory[0].name, 'Kavya VIP');
  assert.equal(directory[0].vip, true);
  assert.equal(directory[0].hasSavedProfile, true);
  assert.equal(directory[0].totalVisits, 0);

  // Meera (2026-12-15 held) vs Ananya (2026-12-12 latest date)
  assert.equal(directory[1].name, 'Meera R');
  assert.equal(directory[1].pendingHolds, 1);
  assert.equal(directory[1].totalVisits, 0);

  const ananya = directory[2];
  assert.equal(ananya.phoneKey, '919876543210');
  assert.equal(ananya.totalVisits, 2);
  assert.equal(ananya.completedVisits, 1);
  assert.equal(ananya.cancelledCount, 1);
  assert.equal(ananya.estimatedValueInr, 29000);
  assert.equal(ananya.isRepeat, true);
  assert.equal(ananya.hasBridalHistory, true);
  assert.equal(ananya.lastBookingDate, '2026-12-12');
  assert.equal(ananya.recentBookings.length, 3);
});

test('shiftLocalDateStr and buildCustomerFollowUpWhatsAppUrl produce clean dates and URLs', () => {
  assert.equal(shiftLocalDateStr('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftLocalDateStr('2026-12-16', 30), '2027-01-15');

  const urlTa = buildCustomerFollowUpWhatsAppUrl({
    customerName: 'பிரியா',
    phoneKey: '9876543210',
    lang: 'ta',
  });
  assert.match(urlTa, /^https:\/\/wa\.me\/919876543210\?text=/);
});
