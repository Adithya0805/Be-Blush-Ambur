import {
  BRIDAL_HOURS,
  ChairId,
  formatHourLabel,
  normalizeIndianPhone,
  SALON_HOURS,
  SALON_WHATSAPP_NUMBER,
} from './bookingRules';

export type HolidayChairScope = 'all' | ChairId;

export interface StudioHoliday {
  date: string; // YYYY-MM-DD
  label: string;
  labelTa?: string;
  chairScope: HolidayChairScope;
}

export interface StudioOffer {
  id: string;
  enabled: boolean;
  kickerEn: string;
  kickerTa: string;
  titleEn: string;
  titleTa: string;
  highlightEn: string;
  highlightTa: string;
  subtitleEn: string;
  subtitleTa: string;
  ctaEn: string;
  ctaTa: string;
  bookingServiceId: string;
}

export interface StudioSettingsRecord {
  id: string;
  published: boolean;
  studioName: string;
  taglineEn: string;
  taglineTa: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappNumber: string;
  addressLine: string;
  cityShort: string;
  instagramHandle: string;
  instagramUrl: string;
  mapsUrl: string;
  salonOpenHour: number;
  salonCloseHour: number;
  bridalOpenHour: number;
  bridalCloseHour: number;
  holidays: StudioHoliday[];
  offers: StudioOffer[];
  createdAtMs?: number;
  updatedAtMs?: number;
}

export const PUBLIC_SITE_DOC_ID = 'site';
export const STUDIO_SETTINGS_DOC_ID = PUBLIC_SITE_DOC_ID;

export const DEFAULT_STUDIO_OFFERS: StudioOffer[] = [
  {
    id: 'wedding-season-combo',
    enabled: true,
    kickerEn: 'WEDDING SEASON · AMBUR',
    kickerTa: 'திருமண காலம் · ஆம்பூர்',
    titleEn: 'Bridal & Pre-Bridal Combos',
    titleTa: 'மணப்பெண் & முன்பதிவு சிறப்பு தொகுப்புகள்',
    highlightEn: 'Starting ₹1,750',
    highlightTa: 'தொடக்கம் ₹1,750',
    subtitleEn: 'Reserve your live slot online with ₹0 advance.',
    subtitleTa: 'முன்பணம் ₹0 இன்றி உங்கள் நேரத்தை உடனே பதிவு செய்யுங்கள்.',
    ctaEn: 'Book An Appointment',
    ctaTa: 'நேரம் முன்பதிவு செய்க',
    bookingServiceId: 'mk-hd',
  },
];

export const DEFAULT_STUDIO_SETTINGS: StudioSettingsRecord = {
  id: PUBLIC_SITE_DOC_ID,
  published: true,
  studioName: 'BE BLUSH Beauty Salon & Academy',
  taglineEn:
    'South Indian bridal artistry, Korean glass-skin facials, Keratin hair care, and certified beauty education in the heart of Ambur.',
  taglineTa:
    'ஆம்பூரின் மையத்தில் தென்னிந்திய மணப்பெண் ஒப்பனை, கொரியன் சருமப் பராமரிப்பு, கெராட்டின் கூந்தல் சிகிச்சை மற்றும் அழகுக்கலை கல்வி.',
  phonePrimary: '+91 88254 38080',
  phoneSecondary: '+91 93443 48207',
  whatsappNumber: SALON_WHATSAPP_NUMBER,
  addressLine: 'S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802',
  cityShort: 'Krishnapuram, Ambur',
  instagramHandle: '@beblush_ambur',
  instagramUrl: 'https://www.instagram.com/beblush_ambur/',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802',
  salonOpenHour: SALON_HOURS[0], // 9 AM
  salonCloseHour: 21, // 9 PM
  bridalOpenHour: BRIDAL_HOURS[0], // 4 AM
  bridalCloseHour: 21, // 9 PM
  holidays: [],
  offers: DEFAULT_STUDIO_OFFERS,
};

function sanitizeOffersList(rawOffers: unknown): StudioOffer[] {
  if (!Array.isArray(rawOffers)) {
    return DEFAULT_STUDIO_OFFERS.map((o) => ({ ...o }));
  }
  const map = new Map<string, StudioOffer>();
  rawOffers.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object') return;
    const o = raw as Partial<StudioOffer>;
    const id =
      String(o.id || `offer-${idx + 1}`)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .slice(0, 48) || `offer-${idx + 1}`;
    const titleEn = String(o.titleEn || '').trim().slice(0, 90);
    const titleTa = String(o.titleTa || '').trim().slice(0, 110);
    if (titleEn.length < 2 && titleTa.length < 2) return;
    map.set(id, {
      id,
      enabled: o.enabled !== false,
      kickerEn: String(o.kickerEn ?? '').trim().slice(0, 60),
      kickerTa: String(o.kickerTa ?? '').trim().slice(0, 80),
      titleEn: titleEn || titleTa,
      titleTa: titleTa || titleEn,
      highlightEn: String(o.highlightEn ?? '').trim().slice(0, 60),
      highlightTa: String(o.highlightTa ?? '').trim().slice(0, 80),
      subtitleEn: String(o.subtitleEn ?? '').trim().slice(0, 180),
      subtitleTa: String(o.subtitleTa ?? '').trim().slice(0, 200),
      ctaEn: String(o.ctaEn || 'Book An Appointment').trim().slice(0, 48),
      ctaTa: String(o.ctaTa || 'நேரம் முன்பதிவு செய்க').trim().slice(0, 60),
      bookingServiceId: String(o.bookingServiceId || 'mk-hd').trim().slice(0, 48) || 'mk-hd',
    });
  });
  return Array.from(map.values()).slice(0, 20);
}

export function sanitizeStudioSettings(
  raw: Partial<StudioSettingsRecord> & { id?: string }
): StudioSettingsRecord {
  const salonOpenHour = Math.min(20, Math.max(9, Math.round(Number(raw.salonOpenHour ?? 9))));
  const salonCloseHour = Math.min(
    21,
    Math.max(salonOpenHour + 1, Math.round(Number(raw.salonCloseHour ?? 21)))
  );
  const bridalOpenHour = Math.min(20, Math.max(4, Math.round(Number(raw.bridalOpenHour ?? 4))));
  const bridalCloseHour = Math.min(
    21,
    Math.max(bridalOpenHour + 1, Math.round(Number(raw.bridalCloseHour ?? 21)))
  );

  const normalizedWa = normalizeIndianPhone(String(raw.whatsappNumber || '')) || SALON_WHATSAPP_NUMBER;

  const rawHolidays = Array.isArray(raw.holidays) ? raw.holidays : [];
  const holidayMap = new Map<string, StudioHoliday>();
  for (const h of rawHolidays) {
    if (!h || typeof h !== 'object') continue;
    const date = String(h.date || '').trim();
    const label = String(h.label || '').trim().slice(0, 60);
    const labelTa = String(h.labelTa || '').trim().slice(0, 80);
    const chairScope: HolidayChairScope =
      h.chairScope === 'salon' || h.chairScope === 'bridal' ? h.chairScope : 'all';
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) || label.length < 2) continue;
    const entry: StudioHoliday = { date, label, chairScope };
    if (labelTa) entry.labelTa = labelTa;
    holidayMap.set(`${date}_${chairScope}`, entry);
  }
  const holidays = Array.from(holidayMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 100);

  const phonePrimary = String(raw.phonePrimary || DEFAULT_STUDIO_SETTINGS.phonePrimary)
    .trim()
    .slice(0, 24);
  const phoneSecondary = String(raw.phoneSecondary ?? DEFAULT_STUDIO_SETTINGS.phoneSecondary)
    .trim()
    .slice(0, 24);

  const sanitized: StudioSettingsRecord = {
    id: PUBLIC_SITE_DOC_ID,
    published: raw.published !== false,
    studioName:
      String(raw.studioName || DEFAULT_STUDIO_SETTINGS.studioName).trim().slice(0, 100) ||
      DEFAULT_STUDIO_SETTINGS.studioName,
    taglineEn: String(raw.taglineEn ?? DEFAULT_STUDIO_SETTINGS.taglineEn).trim().slice(0, 280),
    taglineTa: String(raw.taglineTa ?? DEFAULT_STUDIO_SETTINGS.taglineTa).trim().slice(0, 280),
    phonePrimary: phonePrimary.length >= 7 ? phonePrimary : DEFAULT_STUDIO_SETTINGS.phonePrimary,
    phoneSecondary,
    whatsappNumber: normalizedWa,
    addressLine:
      String(raw.addressLine || DEFAULT_STUDIO_SETTINGS.addressLine).trim().slice(0, 200) ||
      DEFAULT_STUDIO_SETTINGS.addressLine,
    cityShort:
      String(raw.cityShort || DEFAULT_STUDIO_SETTINGS.cityShort).trim().slice(0, 80) ||
      DEFAULT_STUDIO_SETTINGS.cityShort,
    instagramHandle: String(raw.instagramHandle ?? DEFAULT_STUDIO_SETTINGS.instagramHandle)
      .trim()
      .slice(0, 64),
    instagramUrl: String(raw.instagramUrl ?? DEFAULT_STUDIO_SETTINGS.instagramUrl)
      .trim()
      .slice(0, 200),
    mapsUrl: String(raw.mapsUrl ?? DEFAULT_STUDIO_SETTINGS.mapsUrl).trim().slice(0, 300),
    salonOpenHour,
    salonCloseHour,
    bridalOpenHour,
    bridalCloseHour,
    holidays,
    offers: sanitizeOffersList(raw.offers),
  };

  if (typeof raw.createdAtMs === 'number') sanitized.createdAtMs = raw.createdAtMs;
  if (typeof raw.updatedAtMs === 'number') sanitized.updatedAtMs = raw.updatedAtMs;
  return sanitized;
}

export function getChairHoursFromSettings(
  settings: Pick<
    StudioSettingsRecord,
    'salonOpenHour' | 'salonCloseHour' | 'bridalOpenHour' | 'bridalCloseHour'
  >,
  chairId: ChairId
): number[] {
  const open = chairId === 'bridal' ? settings.bridalOpenHour : settings.salonOpenHour;
  const close = chairId === 'bridal' ? settings.bridalCloseHour : settings.salonCloseHour;
  const hours: number[] = [];
  for (let hr = open; hr < close; hr++) {
    hours.push(hr);
  }
  return hours;
}

export function findHolidayForDate(
  settings: Pick<StudioSettingsRecord, 'holidays'>,
  dateStr: string,
  chairId?: ChairId
): StudioHoliday | null {
  for (const h of settings.holidays) {
    if (h.date !== dateStr) continue;
    if (h.chairScope === 'all' || !chairId || h.chairScope === chairId) {
      return h;
    }
  }
  return null;
}

export function getLocalizedHolidayLabel(
  holiday: Pick<StudioHoliday, 'label' | 'labelTa'>,
  lang: 'en' | 'ta'
): string {
  if (lang === 'ta' && holiday.labelTa?.trim()) {
    return holiday.labelTa.trim();
  }
  return holiday.label;
}

export function getActivePrimaryOffer(
  settings: Pick<StudioSettingsRecord, 'offers'>
): StudioOffer | null {
  return settings.offers.find((o) => o.enabled) ?? null;
}

export function getLocalizedOfferCopy(
  offer: StudioOffer,
  lang: 'en' | 'ta'
): {
  kicker: string;
  title: string;
  highlight: string;
  subtitle: string;
  cta: string;
} {
  if (lang === 'ta') {
    return {
      kicker: offer.kickerTa || offer.kickerEn,
      title: offer.titleTa || offer.titleEn,
      highlight: offer.highlightTa || offer.highlightEn,
      subtitle: offer.subtitleTa || offer.subtitleEn,
      cta: offer.ctaTa || offer.ctaEn,
    };
  }
  return {
    kicker: offer.kickerEn,
    title: offer.titleEn,
    highlight: offer.highlightEn,
    subtitle: offer.subtitleEn,
    cta: offer.ctaEn,
  };
}

export function serializeSiteForCompare(settings: StudioSettingsRecord): string {
  const clean = sanitizeStudioSettings({ ...settings, createdAtMs: undefined, updatedAtMs: undefined });
  return JSON.stringify({
    ...clean,
    createdAtMs: undefined,
    updatedAtMs: undefined,
  });
}

export function formatChairWindowLabel(
  openHour: number,
  closeHour: number
): string {
  return `${formatHourLabel(openHour)} – ${formatHourLabel(closeHour)}`;
}

export function toTelHref(displayPhone: string): string {
  const digits = displayPhone.replace(/[^\d+]/g, '');
  if (!digits) return `tel:+${SALON_WHATSAPP_NUMBER}`;
  return digits.startsWith('+') ? `tel:${digits}` : `tel:+${digits}`;
}
