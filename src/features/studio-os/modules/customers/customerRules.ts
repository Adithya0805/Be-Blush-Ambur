import type { BookingRecord, ChairId } from '../../../../lib/bookingService';
import {
  CustomerProfileRecord,
  normalizeCustomerPhoneKey,
  parsePriceAmountInr,
  shiftLocalDateStr,
} from '../../../../lib/customerDirectoryRules';

export type CustomerSegmentFilter =
  | 'all'
  | 'vip'
  | 'repeat'
  | 'new'
  | 'followup'
  | 'salon'
  | 'bridal';

export interface CustomerCrmRow {
  id: string;
  phoneDigits: string;
  phoneDisplay: string;
  name: string;
  vip: boolean;
  preferredChair: ChairId;
  tags: string[];
  notes: string;
  hasSavedProfile: boolean;
  completedVisitsInPeriod: number;
  upcomingConfirmedCount: number;
  estimatedCompletedValueInr: number;
  lastCompletedDate: string | null;
  daysSinceLastCompleted: number | null;
  followUpEligible: boolean;
  followUpReason: string;
  profile: CustomerProfileRecord | null;
}

export interface CustomerMetricsSnapshot {
  isDataReady: boolean;
  savedCustomersTotal: number | null;
  repeatCustomersCount: number | null;
  vipCustomersCount: number | null;
  followUpSuggestedCount: number | null;
  pageRowCount: number;
  isBookingsTruncated: boolean;
}

const OPT_OUT_TAGS = new Set(['opt-out', 'optout', 'do-not-contact', 'no-whatsapp']);

export function daysBetweenIstDates(olderDateStr: string, newerDateStr: string): number {
  const a = Date.parse(`${olderDateStr}T12:00:00+05:30`);
  const b = Date.parse(`${newerDateStr}T12:00:00+05:30`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

export function buildCustomerCrmRows(params: {
  profiles: CustomerProfileRecord[];
  bookings: BookingRecord[];
  todayStr: string;
  followUpThresholdDays?: number;
}): CustomerCrmRow[] {
  const threshold = params.followUpThresholdDays ?? 30;
  const bookingsByPhone = new Map<string, BookingRecord[]>();

  for (const b of params.bookings) {
    const key = normalizeCustomerPhoneKey(b.customerPhone).slice(-10);
    if (!key) continue;
    const list = bookingsByPhone.get(key) ?? [];
    list.push(b);
    bookingsByPhone.set(key, list);
  }

  return params.profiles.map((profile) => {
    const phone10 = (normalizeCustomerPhoneKey(profile.phoneDigits || profile.id) || profile.id).slice(-10);
    const list = bookingsByPhone.get(phone10) ?? [];
    let completedVisitsInPeriod = 0;
    let upcomingConfirmedCount = 0;
    let estimatedCompletedValueInr = 0;
    let lastCompletedDate: string | null = null;

    for (const b of list) {
      if (b.status === 'completed') {
        completedVisitsInPeriod += 1;
        estimatedCompletedValueInr += parsePriceAmountInr(b.priceLabel || '');
        if (!lastCompletedDate || b.date > lastCompletedDate) {
          lastCompletedDate = b.date;
        }
      } else if (b.status === 'confirmed' && b.date >= params.todayStr) {
        upcomingConfirmedCount += 1;
      }
    }

    const daysSinceLastCompleted = lastCompletedDate
      ? daysBetweenIstDates(lastCompletedDate, params.todayStr)
      : null;

    const hasOptOut = profile.tags.some((t) => OPT_OUT_TAGS.has(t.trim().toLowerCase()));
    const followUpEligible =
      !hasOptOut &&
      upcomingConfirmedCount === 0 &&
      daysSinceLastCompleted !== null &&
      daysSinceLastCompleted >= threshold;

    const followUpReason = followUpEligible
      ? `Last completed visit ${daysSinceLastCompleted}d ago · No upcoming booking`
      : '';

    return {
      id: profile.id,
      phoneDigits: profile.phoneDigits,
      phoneDisplay: profile.phoneDisplay,
      name: profile.name,
      vip: profile.vip,
      preferredChair: profile.preferredChair,
      tags: profile.tags,
      notes: profile.notes,
      hasSavedProfile: true,
      completedVisitsInPeriod,
      upcomingConfirmedCount,
      estimatedCompletedValueInr,
      lastCompletedDate,
      daysSinceLastCompleted,
      followUpEligible,
      followUpReason,
      profile,
    };
  });
}

export function filterCustomerCrmRows(params: {
  rows: CustomerCrmRow[];
  segment: CustomerSegmentFilter;
  search?: string;
}): CustomerCrmRow[] {
  const q = (params.search ?? '').trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '').slice(-10);

  return params.rows.filter((row) => {
    if (params.segment === 'vip' && !row.vip) return false;
    if (params.segment === 'repeat' && row.completedVisitsInPeriod < 2) return false;
    if (params.segment === 'new' && row.completedVisitsInPeriod > 1) return false;
    if (params.segment === 'followup' && !row.followUpEligible) return false;
    if (params.segment === 'salon' && row.preferredChair !== 'salon') return false;
    if (params.segment === 'bridal' && row.preferredChair !== 'bridal') return false;

    if (!q) return true;
    const nameMatch = row.name.toLowerCase().includes(q);
    const tagMatch = row.tags.some((t) => t.toLowerCase().includes(q));
    const phoneMatch = qDigits ? row.phoneDigits.includes(qDigits) : false;
    return nameMatch || tagMatch || phoneMatch;
  });
}

export function computeCustomerMetrics(params: {
  rows: CustomerCrmRow[];
  totalSavedCount: number;
  isDataReady: boolean;
  isBookingsTruncated: boolean;
}): CustomerMetricsSnapshot {
  if (!params.isDataReady) {
    return {
      isDataReady: false,
      savedCustomersTotal: null,
      repeatCustomersCount: null,
      vipCustomersCount: null,
      followUpSuggestedCount: null,
      pageRowCount: 0,
      isBookingsTruncated: false,
    };
  }

  let repeatCustomersCount = 0;
  let vipCustomersCount = 0;
  let followUpSuggestedCount = 0;

  for (const r of params.rows) {
    if (r.completedVisitsInPeriod >= 2) repeatCustomersCount += 1;
    if (r.vip) vipCustomersCount += 1;
    if (r.followUpEligible) followUpSuggestedCount += 1;
  }

  return {
    isDataReady: true,
    savedCustomersTotal: params.totalSavedCount,
    repeatCustomersCount,
    vipCustomersCount,
    followUpSuggestedCount,
    pageRowCount: params.rows.length,
    isBookingsTruncated: params.isBookingsTruncated,
  };
}

export function getCustomerAnalysisStartDate(todayStr: string, lookbackDays = 180): string {
  return shiftLocalDateStr(todayStr, -lookbackDays);
}

export function buildProfileWhatsAppUrl(row: Pick<CustomerCrmRow, 'name' | 'phoneDigits'>, studioName: string, lang: 'en' | 'ta'): string {
  const digits = row.phoneDigits.replace(/\D/g, '').slice(-10);
  const full = digits.length === 10 ? `91${digits}` : digits;
  const msg =
    lang === 'ta'
      ? `வணக்கம் ${row.name}, ${studioName} ஸ்டுடியோவிலிருந்து தொடர்பு கொள்கிறோம்.`
      : `Hello ${row.name}, greetings from ${studioName}!`;
  return `https://wa.me/${full}?text=${encodeURIComponent(msg)}`;
}
