import {
  BookingSource,
  BookingStatus,
  ChairId,
  formatLocalDate,
  normalizeIndianPhone,
  SALON_WHATSAPP_NUMBER,
} from './bookingRules.js';

export interface CustomerProfileRecord {
  id: string; // normalized 10-15 phone digits, e.g. '919876543210'
  phoneDigits: string;
  phoneDisplay: string;
  name: string;
  vip: boolean;
  preferredChair: ChairId;
  tags: string[];
  notes: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface CustomerBookingSummaryInput {
  id: string;
  referenceCode: string;
  chairId: ChairId;
  date: string;
  hour: number;
  slotCount: number;
  estimatedMinutes: number;
  serviceId: string;
  serviceName: string;
  priceLabel: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  status: BookingStatus;
  source: BookingSource;
  createdAtMs?: number;
}

export interface CustomerDirectoryEntry {
  phoneKey: string;
  phoneDisplay: string;
  name: string;
  vip: boolean;
  isRepeat: boolean;
  hasBridalHistory: boolean;
  preferredChair: ChairId;
  tags: string[];
  notes: string;
  hasSavedProfile: boolean;
  savedProfile: CustomerProfileRecord | null;
  totalVisits: number; // confirmed + completed in range
  completedVisits: number;
  pendingHolds: number;
  cancelledCount: number;
  estimatedValueInr: number; // sum of confirmed + completed parsed price amounts
  completedSpendInr: number; // sum of completed visits only
  lastBookingDate: string; // YYYY-MM-DD or '' if manual note-only contact
  lastServiceName: string;
  lastStatus: BookingStatus | null;
  recentBookings: CustomerBookingSummaryInput[];
}

export const CUSTOMER_SUGGESTED_TAGS = [
  'VIP',
  'Bridal',
  'Regular',
  'Sensitive Skin',
  'Keratin Care',
  'Academy',
] as const;

export function parsePriceAmountInr(priceLabel: string): number {
  if (!priceLabel) return 0;
  const cleaned = priceLabel.replace(/,/g, '');
  const match = cleaned.match(/(\d{2,7})/);
  if (!match) return 0;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function normalizeCustomerPhoneKey(rawPhone: string): string {
  return normalizeIndianPhone(rawPhone);
}

export function formatCustomerPhoneDisplay(rawPhone: string): string {
  const digits = normalizeCustomerPhoneKey(rawPhone);
  if (!digits) {
    return rawPhone.trim().slice(0, 24) || `+${SALON_WHATSAPP_NUMBER}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function sanitizeCustomerTags(rawTags: unknown): string[] {
  if (!Array.isArray(rawTags)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawTags) {
    const clean = String(item ?? '').trim().slice(0, 28);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 10) break;
  }
  return out;
}

export function sanitizeCustomerProfileInput(
  raw: Partial<CustomerProfileRecord> & { phoneDigits?: string; phoneDisplay?: string }
): CustomerProfileRecord | null {
  const digits =
    normalizeCustomerPhoneKey(raw.phoneDigits || raw.id || raw.phoneDisplay || '') ||
    '';
  if (!digits || digits.length < 10 || digits.length > 15) return null;

  const cleanName = String(raw.name || '').trim().slice(0, 80);
  if (cleanName.length < 2) return null;

  const rawDisplay = String(raw.phoneDisplay || '').trim().slice(0, 24);
  const phoneDisplay =
    rawDisplay.length >= 7 ? rawDisplay : formatCustomerPhoneDisplay(digits);

  const preferredChair: ChairId = raw.preferredChair === 'bridal' ? 'bridal' : 'salon';
  const tags = sanitizeCustomerTags(raw.tags);
  const notes = String(raw.notes ?? '').trim().slice(0, 400);

  return {
    id: digits,
    phoneDigits: digits,
    phoneDisplay,
    name: cleanName,
    vip: Boolean(raw.vip),
    preferredChair,
    tags,
    notes,
    createdAtMs: raw.createdAtMs,
    updatedAtMs: raw.updatedAtMs,
  };
}

export function shiftLocalDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDate(dt);
}

export function aggregateCustomersFromBookings(
  bookings: CustomerBookingSummaryInput[],
  savedProfiles: CustomerProfileRecord[] = []
): CustomerDirectoryEntry[] {
  const profileByPhone = new Map<string, CustomerProfileRecord>();
  for (const profile of savedProfiles) {
    const key = normalizeCustomerPhoneKey(profile.phoneDigits || profile.id);
    if (!key) continue;
    profileByPhone.set(key, profile);
  }

  const groupedBookings = new Map<string, CustomerBookingSummaryInput[]>();
  for (const booking of bookings) {
    const key = normalizeCustomerPhoneKey(booking.customerPhone);
    if (!key) continue;
    const list = groupedBookings.get(key) ?? [];
    list.push(booking);
    groupedBookings.set(key, list);
  }

  const allKeys = new Set<string>([
    ...groupedBookings.keys(),
    ...profileByPhone.keys(),
  ]);

  const entries: CustomerDirectoryEntry[] = [];

  for (const phoneKey of allKeys) {
    const profile = profileByPhone.get(phoneKey) ?? null;
    const history = [...(groupedBookings.get(phoneKey) ?? [])].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      if (a.hour !== b.hour) return b.hour - a.hour;
      return (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0);
    });

    const latest = history[0] ?? null;
    const name =
      profile?.name ||
      latest?.customerName?.trim() ||
      formatCustomerPhoneDisplay(phoneKey);
    const phoneDisplay =
      profile?.phoneDisplay || formatCustomerPhoneDisplay(phoneKey);

    let totalVisits = 0;
    let completedVisits = 0;
    let pendingHolds = 0;
    let cancelledCount = 0;
    let estimatedValueInr = 0;
    let completedSpendInr = 0;
    let salonVisits = 0;
    let bridalVisits = 0;

    for (const item of history) {
      if (item.chairId === 'bridal') bridalVisits += 1;
      else salonVisits += 1;

      if (item.status === 'confirmed' || item.status === 'completed') {
        totalVisits += 1;
        const amt = parsePriceAmountInr(item.priceLabel);
        estimatedValueInr += amt;
        if (item.status === 'completed') {
          completedVisits += 1;
          completedSpendInr += amt;
        }
      } else if (item.status === 'held') {
        pendingHolds += 1;
      } else {
        cancelledCount += 1;
      }
    }

    const derivedChair: ChairId =
      profile?.preferredChair ??
      (bridalVisits > salonVisits
        ? 'bridal'
        : salonVisits > bridalVisits
          ? 'salon'
          : latest?.chairId === 'bridal'
            ? 'bridal'
            : 'salon');

    const hasBridalHistory =
      bridalVisits > 0 ||
      profile?.preferredChair === 'bridal' ||
      Boolean(profile?.tags.some((tag) => tag.toLowerCase().includes('bridal')));

    entries.push({
      phoneKey,
      phoneDisplay,
      name,
      vip: Boolean(profile?.vip),
      isRepeat: totalVisits >= 2,
      hasBridalHistory,
      preferredChair: derivedChair,
      tags: profile?.tags ?? [],
      notes: profile?.notes ?? '',
      hasSavedProfile: Boolean(profile),
      savedProfile: profile,
      totalVisits,
      completedVisits,
      pendingHolds,
      cancelledCount,
      estimatedValueInr,
      completedSpendInr,
      lastBookingDate: latest?.date ?? '',
      lastServiceName: latest?.serviceName ?? '',
      lastStatus: latest?.status ?? null,
      recentBookings: history,
    });
  }

  return entries.sort((a, b) => {
    if (a.vip !== b.vip) return a.vip ? -1 : 1;
    if (a.lastBookingDate !== b.lastBookingDate) {
      if (!a.lastBookingDate) return 1;
      if (!b.lastBookingDate) return -1;
      return b.lastBookingDate.localeCompare(a.lastBookingDate);
    }
    if (a.totalVisits !== b.totalVisits) return b.totalVisits - a.totalVisits;
    return a.name.localeCompare(b.name);
  });
}

export function buildCustomerFollowUpWhatsAppUrl(params: {
  customerName: string;
  phoneKey: string;
  lang?: 'en' | 'ta';
  studioName?: string;
}): string {
  const digits = normalizeCustomerPhoneKey(params.phoneKey) || SALON_WHATSAPP_NUMBER;
  const studio = params.studioName?.trim() || 'BE BLUSH Beauty Salon & Academy, Ambur';
  const text =
    params.lang === 'ta'
      ? `வணக்கம் ${params.customerName}! ${studio}-இலிருந்து தொடர்பு கொள்கிறோம். உங்களின் அடுத்த சரும / கூந்தல் / மணப்பெண் சேவைக்கான நேரம் பதிவு செய்ய வேண்டுமா? பதிலளிக்கவும்.`
      : `Hello ${params.customerName}, warm greetings from ${studio}! Would you like us to reserve a slot for your next visit? Simply reply with your preferred day and service.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
