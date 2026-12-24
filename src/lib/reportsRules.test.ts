import assert from 'node:assert/strict';
import test from 'node:test';
import { CustomerBookingSummaryInput } from './customerDirectoryRules.js';
import {
  buildBookingsReportCsv,
  buildReportSummaryWhatsAppUrl,
  computeStudioReport,
} from './reportsRules.js';

const SAMPLE_BOOKINGS: CustomerBookingSummaryInput[] = [
  {
    id: 'bk1',
    referenceCode: 'BB-101',
    chairId: 'salon',
    date: '2026-12-10',
    hour: 11,
    slotCount: 1,
    estimatedMinutes: 60,
    serviceId: 'hydrafacial',
    serviceName: 'Hydra Facial',
    priceLabel: '₹4,000',
    customerName: 'Ananya',
    customerPhone: '9876543210',
    notes: '',
    status: 'completed',
    source: 'online',
  },
  {
    id: 'bk2',
    referenceCode: 'BB-102',
    chairId: 'bridal',
    date: '2026-12-12',
    hour: 5,
    slotCount: 3,
    estimatedMinutes: 180,
    serviceId: 'muhurtham',
    serviceName: 'Muhurtham Bridal',
    priceLabel: '₹25,000',
    customerName: 'Kavya',
    customerPhone: '9988776655',
    notes: 'Silk saree drape',
    status: 'confirmed',
    source: 'online',
  },
  {
    id: 'bk3',
    referenceCode: 'BB-103',
    chairId: 'salon',
    date: '2026-12-12',
    hour: 11,
    slotCount: 1,
    estimatedMinutes: 45,
    serviceId: 'haircut',
    serviceName: 'Layer Haircut',
    priceLabel: '₹700+',
    customerName: 'Meera',
    customerPhone: '9111222333',
    notes: '',
    status: 'completed',
    source: 'walkin',
  },
  {
    id: 'bk4',
    referenceCode: 'BB-104',
    chairId: 'salon',
    date: '2026-12-14',
    hour: 16,
    slotCount: 1,
    estimatedMinutes: 60,
    serviceId: 'keratin',
    serviceName: 'Keratin Smoothing',
    priceLabel: '₹4,300',
    customerName: 'Divya',
    customerPhone: '9444555666',
    notes: '',
    status: 'cancelled',
    source: 'waitlist',
  },
  {
    id: 'bk5',
    referenceCode: 'BB-105',
    chairId: 'salon',
    date: '2026-12-15',
    hour: 15,
    slotCount: 1,
    estimatedMinutes: 45,
    serviceId: 'cleanup',
    serviceName: 'Skin Cleanup',
    priceLabel: '₹600',
    customerName: 'Nisha',
    customerPhone: '9555666777',
    notes: '',
    status: 'held',
    source: 'online',
  },
  {
    id: 'bk_out_of_range',
    referenceCode: 'BB-999',
    chairId: 'bridal',
    date: '2026-11-28',
    hour: 6,
    slotCount: 3,
    estimatedMinutes: 180,
    serviceId: 'bridal-old',
    serviceName: 'Old November Bridal',
    priceLabel: '₹20,000',
    customerName: 'Old Client',
    customerPhone: '9000011111',
    notes: '',
    status: 'completed',
    source: 'online',
  },
];

test('computeStudioReport aggregates date-bounded totals, chair split, top services, and peak hours', () => {
  const report = computeStudioReport(SAMPLE_BOOKINGS, '2026-12-01', '2026-12-31');

  assert.equal(report.totalBookings, 5);
  assert.equal(report.activeBookings, 3);
  assert.equal(report.completedBookings, 2);
  assert.equal(report.confirmedUpcomingBookings, 1);
  assert.equal(report.pendingHoldBookings, 1);
  assert.equal(report.cancelledOrRejectedBookings, 1);

  assert.equal(report.estimatedRevenueInr, 29700);
  assert.equal(report.completedRevenueInr, 4700);
  assert.equal(report.salonCount, 2);
  assert.equal(report.salonRevenueInr, 4700);
  assert.equal(report.bridalCount, 1);
  assert.equal(report.bridalRevenueInr, 25000);
  assert.equal(report.averageTicketInr, 9900);

  assert.deepEqual(report.sources, { online: 3, walkin: 1, phone: 0, whatsapp: 0, waitlist: 1 });
  assert.equal(report.topServices[0].serviceName, 'Muhurtham Bridal');
  assert.equal(report.topServices[0].estimatedRevenueInr, 25000);
  assert.equal(report.peakHours[0].hour, 11);
  assert.equal(report.peakHours[0].count, 2);
  assert.equal(report.dailyBreakdown[0].date, '2026-12-15');
});

test('buildBookingsReportCsv escapes formula injection and buildReportSummaryWhatsAppUrl encodes text', () => {
  const csv = buildBookingsReportCsv([
    {
      date: '2026-12-12',
      hour: 11,
      slotCount: 1,
      referenceCode: 'BB-103',
      chairId: 'salon',
      serviceName: 'Layer Haircut',
      priceLabel: '₹700+',
      status: 'completed',
      source: 'walkin',
      customerName: '=CMD()',
      customerPhone: '+91 91112 22333',
      notes: 'Likes "natural" look',
    },
  ]);

  assert.match(csv, /^"Date","Time Slot","Reference"/);
  assert.match(csv, /"'=CMD\(\)"/);
  assert.match(csv, /"'\+91 91112 22333"/);
  assert.match(csv, /"Likes ""natural"" look"/);

  const report = computeStudioReport(SAMPLE_BOOKINGS, '2026-12-01', '2026-12-31');
  const waUrl = buildReportSummaryWhatsAppUrl({
    report,
    whatsappNumber: '+91 88254 38080',
    lang: 'ta',
  });
  assert.match(waUrl, /^https:\/\/wa\.me\/918825438080\?text=/);
});
