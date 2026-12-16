import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_STUDIO_SETTINGS,
  findHolidayForDate,
  formatChairWindowLabel,
  getActivePrimaryOffer,
  getChairHoursFromSettings,
  getLocalizedHolidayLabel,
  getLocalizedOfferCopy,
  PUBLIC_SITE_DOC_ID,
  sanitizeStudioSettings,
  serializeSiteForCompare,
  toTelHref,
} from './studioSettingsRules';

test('sanitizeStudioSettings enforces safe hour bounds, dedupes holidays, and normalizes WhatsApp', () => {
  const sanitized = sanitizeStudioSettings({
    published: false,
    studioName: '  BE BLUSH Studio  ',
    whatsappNumber: '+91 88254-38080',
    phonePrimary: '  +91 88254 38080  ',
    phoneSecondary: '',
    salonOpenHour: 5, // clamped to >= 9
    salonCloseHour: 8, // bumped above salonOpenHour (>= 10)
    bridalOpenHour: 2, // clamped to >= 4
    bridalCloseHour: 23, // clamped to <= 21
    holidays: [
      { date: '2026-11-08', label: 'Diwali Studio Holiday', chairScope: 'all' },
      { date: '2026-11-08', label: 'Duplicate Same Scope', chairScope: 'all' },
      { date: '2026-09-14', label: 'Bridal Team Away', chairScope: 'bridal' },
      { date: 'invalid-date', label: 'Ignore Me', chairScope: 'all' },
      { date: '2026-12-25', label: 'X', chairScope: 'all' }, // label < 2 chars ignored
    ],
  });

  assert.equal(sanitized.id, PUBLIC_SITE_DOC_ID);
  assert.equal(sanitized.published, false);
  assert.equal(sanitized.studioName, 'BE BLUSH Studio');
  assert.equal(sanitized.whatsappNumber, '918825438080');
  assert.equal(sanitized.phoneSecondary, '');
  assert.equal(sanitized.salonOpenHour, 9);
  assert.equal(sanitized.salonCloseHour, 10);
  assert.equal(sanitized.bridalOpenHour, 4);
  assert.equal(sanitized.bridalCloseHour, 21);

  assert.deepEqual(sanitized.holidays, [
    { date: '2026-09-14', label: 'Bridal Team Away', chairScope: 'bridal' },
    { date: '2026-11-08', label: 'Duplicate Same Scope', chairScope: 'all' },
  ]);
});

test('getChairHoursFromSettings computes half-open hourly windows for salon and bridal chairs', () => {
  const salonHours = getChairHoursFromSettings(
    {
      salonOpenHour: 10,
      salonCloseHour: 19,
      bridalOpenHour: 5,
      bridalCloseHour: 20,
    },
    'salon'
  );
  assert.deepEqual(salonHours, [10, 11, 12, 13, 14, 15, 16, 17, 18]);

  const bridalHours = getChairHoursFromSettings(
    {
      salonOpenHour: 10,
      salonCloseHour: 19,
      bridalOpenHour: 5,
      bridalCloseHour: 8,
    },
    'bridal'
  );
  assert.deepEqual(bridalHours, [5, 6, 7]);
});

test('findHolidayForDate matches all-chair and chair-specific holidays cleanly', () => {
  const settings = {
    holidays: [
      { date: '2026-08-15', label: 'Independence Day', chairScope: 'all' as const },
      { date: '2026-09-20', label: 'Salon Maintenance', chairScope: 'salon' as const },
      { date: '2026-09-21', label: 'Bridal Event Day', chairScope: 'bridal' as const },
    ],
  };

  assert.equal(findHolidayForDate(settings, '2026-08-15', 'salon')?.label, 'Independence Day');
  assert.equal(findHolidayForDate(settings, '2026-08-15', 'bridal')?.label, 'Independence Day');
  assert.equal(findHolidayForDate(settings, '2026-09-20', 'salon')?.label, 'Salon Maintenance');
  assert.equal(findHolidayForDate(settings, '2026-09-20', 'bridal'), null);
  assert.equal(findHolidayForDate(settings, '2026-09-21', 'bridal')?.label, 'Bridal Event Day');
  assert.equal(findHolidayForDate(settings, '2026-09-21', 'salon'), null);
  assert.equal(findHolidayForDate(settings, '2026-10-01', 'salon'), null);
});

test('formatChairWindowLabel and toTelHref format defaults accurately', () => {
  assert.equal(
    formatChairWindowLabel(
      DEFAULT_STUDIO_SETTINGS.salonOpenHour,
      DEFAULT_STUDIO_SETTINGS.salonCloseHour
    ),
    '9:00 AM – 9:00 PM'
  );
  assert.equal(toTelHref('+91 88254 38080'), 'tel:+918825438080');
  assert.equal(toTelHref('9344348207'), 'tel:+9344348207');
  assert.equal(toTelHref(''), 'tel:+918825438080');
});

test('public/site offers, localized holidays, and draft comparison work in EN and Tamil', () => {
  const site = sanitizeStudioSettings({
    holidays: [
      {
        date: '2026-01-14',
        label: 'Pongal Holiday',
        labelTa: 'பொங்கல் விடுமுறை',
        chairScope: 'all',
      },
    ],
    offers: [
      {
        id: 'festive-offer',
        enabled: true,
        kickerEn: 'FESTIVE GLOW',
        kickerTa: 'பண்டிகை சலுகை',
        titleEn: 'Bridal Glow Package',
        titleTa: 'மணப்பெண் பொலிவு தொகுப்பு',
        highlightEn: 'Flat ₹2,000 Off',
        highlightTa: '₹2,000 தள்ளுபடி',
        subtitleEn: 'Book online with zero advance.',
        subtitleTa: 'முன்பணம் இன்றி பதிவு செய்க.',
        ctaEn: 'Book Now',
        ctaTa: 'இப்போதே பதிவு செய்',
        bookingServiceId: 'mk-hd',
      },
    ],
  });

  const offer = getActivePrimaryOffer(site);
  assert.ok(offer);
  assert.equal(getLocalizedOfferCopy(offer, 'en').title, 'Bridal Glow Package');
  assert.equal(getLocalizedOfferCopy(offer, 'ta').title, 'மணப்பெண் பொலிவு தொகுப்பு');
  assert.equal(getLocalizedHolidayLabel(site.holidays[0], 'ta'), 'பொங்கல் விடுமுறை');

  const modifiedDraft = { ...site, phonePrimary: '+91 90000 11111' };
  assert.notEqual(serializeSiteForCompare(modifiedDraft), serializeSiteForCompare(site));
});
