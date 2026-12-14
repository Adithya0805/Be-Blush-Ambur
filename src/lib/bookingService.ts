import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export const MUHURTHAM_HOURS = [4, 5, 6, 7, 8] as const;
export const SALON_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const;
export const BRIDAL_HOURS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const;
// Backward-compatible alias for standard salon hours (9 AM - 9 PM)
export const STUDIO_HOURS = SALON_HOURS;

export const CLOSING_HOUR = 21; // 9:00 PM
export const GRACE_MINUTES_PER_SLOT = 15;
export const MAX_CONSECUTIVE_SLOTS = 6;
export const RESCHEDULE_CUTOFF_HOURS = 2;
export const RESCHEDULE_CUTOFF_MS = RESCHEDULE_CUTOFF_HOURS * 60 * 60 * 1000;

export type ChairId = 'salon' | 'bridal';
export type SlotLockStatus = 'held' | 'confirmed' | 'blocked';
export type BookingStatus = 'held' | 'confirmed' | 'completed' | 'cancelled';
export type BookingSource = 'online' | 'walkin' | 'waitlist';
export type PaymentTerms = 'pay_at_studio';
export type ConfirmationChannel = 'none' | 'api' | 'manual';
export type ReminderStatus = 'pending' | 'sent_api' | 'sent_manual' | 'skipped';
export type WaitlistWindow = 'muhurtham' | 'morning' | 'afternoon' | 'evening' | 'any';
export type WaitlistStatus = 'waiting' | 'contacted' | 'booked' | 'dismissed';

export interface SlotLockRecord {
  slotKey: string;
  date: string;
  chairId: ChairId;
  hour: number;
  status: SlotLockStatus;
  bookingId: string;
}

export type DualChairDateLocks = Record<ChairId, Record<number, SlotLockRecord>>;

export interface BookingRecord {
  id: string;
  referenceCode: string;
  passKey?: string;
  chairId: ChairId;
  slotKey: string;
  slotCount: number;
  slotKeys: string[];
  estimatedMinutes: number;
  date: string;
  hour: number;
  startEpochMs: number;
  serviceId: string;
  serviceName: string;
  priceLabel: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  status: BookingStatus;
  source: BookingSource;
  paymentTerms: PaymentTerms;
  confirmationChannel: ConfirmationChannel;
  reminder24hStatus: ReminderStatus;
  reminder2hStatus: ReminderStatus;
  reminder24hDueAt: string;
  reminder2hDueAt: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookingPassRecord {
  passKey: string;
  bookingId: string;
  referenceCode: string;
  chairId: ChairId;
  date: string;
  hour: number;
  slotKey: string;
  slotCount: number;
  slotKeys: string[];
  estimatedMinutes: number;
  startEpochMs: number;
  serviceName: string;
  priceLabel: string;
  customerName: string;
  notes: string;
  status: BookingStatus;
  paymentTerms: PaymentTerms;
  updatedAt?: Timestamp | null;
}

export interface WaitlistRequestRecord {
  id: string;
  date: string;
  chairId: ChairId;
  preferredWindow: WaitlistWindow;
  serviceId: string;
  serviceName: string;
  priceLabel: string;
  estimatedMinutes: number;
  slotCount: number;
  customerName: string;
  customerPhone: string;
  notes: string;
  status: WaitlistStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CreateSlotHoldInput {
  date: string;
  chairId?: ChairId;
  hour: number;
  slotCount?: number;
  estimatedMinutes?: number;
  serviceId: string;
  serviceName: string;
  priceLabel: string;
  customerName: string;
  customerPhone: string;
  notes: string;
}

export interface CreateAdminWalkInInput extends CreateSlotHoldInput {
  source?: 'walkin' | 'waitlist';
  waitlistRequestId?: string;
}

export interface CreateWaitlistInput {
  date: string;
  chairId: ChairId;
  preferredWindow: WaitlistWindow;
  serviceId: string;
  serviceName: string;
  priceLabel: string;
  estimatedMinutes: number;
  slotCount: number;
  customerName: string;
  customerPhone: string;
  notes: string;
}

export interface NextOpenSlotSuggestion {
  date: string;
  hour: number;
  chairId: ChairId;
  slotCount: number;
  isToday: boolean;
  isMuhurtham: boolean;
}

export type SlotBlockAvailability =
  | { available: true; hours: number[] }
  | {
      available: false;
      reason: 'past' | 'locked' | 'exceeds_closing' | 'blocked_ahead';
      blockingHour?: number;
    };

export interface WhatsAppApiStatus {
  ok: boolean;
  configured: boolean;
  apiVersion: string;
  phoneNumberIdMasked: string | null;
  confirmationTemplate: string;
  reminderTemplate: string;
  languageCode: string;
  mode: 'cloud_api' | 'fallback_1click';
}

export interface WhatsAppSendResult {
  ok: boolean;
  deliveredVia: 'api' | 'fallback';
  fallbackRequired: boolean;
  messageId?: string | null;
  whatsappUrl?: string;
  messageText?: string;
  note?: string;
  error?: string;
}

export interface PublicBookingWhatsAppResult {
  ok: boolean;
  mode: 'cloud_api' | 'direct_whatsapp';
  deliveredVia: 'api' | 'direct_link';
  messageId?: string | null;
  whatsappUrl: string;
  messageText: string;
  note?: string;
}

export function pad2(num: number): string {
  return num < 10 ? `0${num}` : `${num}`;
}

export function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

export function getUpcomingDates(
  days = 14
): { dateStr: string; weekday: string; dayNum: string; monthShort: string; isToday: boolean }[] {
  const list = [];
  const today = new Date();
  for (let i = 0; i < days; i++) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    list.push({
      dateStr: formatLocalDate(dt),
      weekday: dt.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: pad2(dt.getDate()),
      monthShort: dt.toLocaleDateString('en-IN', { month: 'short' }),
      isToday: i === 0,
    });
  }
  return list;
}

export function getHoursForChair(chairId: ChairId): readonly number[] {
  return chairId === 'bridal' ? BRIDAL_HOURS : SALON_HOURS;
}

export function getMinHourForChair(chairId: ChairId): number {
  return chairId === 'bridal' ? 4 : 9;
}

export function getChairLabel(chairId: ChairId, lang: 'en' | 'ta' = 'en'): string {
  if (chairId === 'bridal') {
    return lang === 'ta' ? 'மணப்பெண் அறை' : 'Bridal Suite';
  }
  return lang === 'ta' ? 'சலூன் இருக்கை' : 'Salon Chair';
}

export function isBridalServiceSelection(serviceId: string, serviceName = ''): boolean {
  const hay = `${serviceId} ${serviceName}`.toLowerCase();
  if (hay.includes('pre-bridal') || hay.includes('pre bridal')) {
    return false;
  }
  return (
    hay.includes('bridal') ||
    hay.includes('muhurtham') ||
    hay.includes('reception') ||
    hay.includes('saree') ||
    hay.includes('party') ||
    hay.includes('event')
  );
}

export function createEmptyDualChairLocks(): DualChairDateLocks {
  return { salon: {}, bridal: {} };
}

export function buildSlotKey(date: string, hour: number, chairId: ChairId = 'salon'): string {
  return `${date}_${chairId}_${pad2(hour)}-00`;
}

export function normalizeReferenceCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function buildBookingPassKey(referenceCode: string, normalizedPhone: string): string {
  return `${normalizeReferenceCode(referenceCode)}_${normalizedPhone}`;
}

export function computeSlotStartEpochMs(dateStr: string, hour: number): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return Date.now();
  return new Date(y, m - 1, d, hour, 0, 0, 0).getTime();
}

export function canModifyBookingOnline(target: {
  status: BookingStatus;
  startEpochMs: number;
}): { allowed: boolean; reason?: 'terminal' | 'within_cutoff'; hoursUntilStart: number } {
  const hoursUntilStart = (target.startEpochMs - Date.now()) / (60 * 60 * 1000);
  if (target.status !== 'held' && target.status !== 'confirmed') {
    return { allowed: false, reason: 'terminal', hoursUntilStart };
  }
  if (Date.now() > target.startEpochMs - RESCHEDULE_CUTOFF_MS) {
    return { allowed: false, reason: 'within_cutoff', hoursUntilStart };
  }
  return { allowed: true, hoursUntilStart };
}

/**
 * 15-minute grace scaling rule:
 * - Up to 1 hr 15 min (<= 75 min) -> 1 slot
 * - 76 – 135 min -> 2 consecutive slots
 * - 136 – 195 min -> 3 consecutive slots
 * - Scales automatically with 15 min grace per extra hour up to MAX_CONSECUTIVE_SLOTS.
 */
export function calculateRequiredSlots(estimatedMinutes: number): number {
  if (!Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) return 1;
  const raw = Math.ceil((estimatedMinutes - GRACE_MINUTES_PER_SLOT) / 60);
  return Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, raw));
}

export function getConsecutiveHours(startHour: number, slotCount = 1): number[] {
  const safeCount = Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, Math.floor(slotCount)));
  return Array.from({ length: safeCount }, (_, idx) => startHour + idx);
}

export function getConsecutiveSlotKeys(
  date: string,
  startHour: number,
  slotCount = 1,
  chairId: ChairId = 'salon'
): string[] {
  return getConsecutiveHours(startHour, slotCount).map((hr) => buildSlotKey(date, hr, chairId));
}

export function getBookingSlotCount(
  booking: Partial<Pick<BookingRecord, 'slotCount' | 'slotKeys'>>
): number {
  if (typeof booking.slotCount === 'number' && booking.slotCount >= 1) {
    return Math.min(MAX_CONSECUTIVE_SLOTS, Math.floor(booking.slotCount));
  }
  if (Array.isArray(booking.slotKeys) && booking.slotKeys.length >= 1) {
    return Math.min(MAX_CONSECUTIVE_SLOTS, booking.slotKeys.length);
  }
  return 1;
}

export function getBookingSlotKeys(
  booking: Pick<BookingRecord, 'date' | 'hour' | 'slotKey'> &
    Partial<Pick<BookingRecord, 'slotCount' | 'slotKeys' | 'chairId'>>
): string[] {
  if (Array.isArray(booking.slotKeys) && booking.slotKeys.length >= 1) {
    return booking.slotKeys;
  }
  const chair: ChairId = booking.chairId === 'bridal' ? 'bridal' : 'salon';
  const count = getBookingSlotCount(booking);
  if (count > 1) {
    return getConsecutiveSlotKeys(booking.date, booking.hour, count, chair);
  }
  return [booking.slotKey || buildSlotKey(booking.date, booking.hour, chair)];
}

export function evaluateConsecutiveStartHour(
  dateStr: string,
  startHour: number,
  requiredSlots: number,
  slotLocks: Record<number, SlotLockRecord>,
  chairId: ChairId = 'salon',
  ignoreBookingId?: string
): SlotBlockAvailability {
  const minHour = getMinHourForChair(chairId);
  if (startHour < minHour) {
    return { available: false, reason: 'locked', blockingHour: startHour };
  }
  if (isSlotInPast(dateStr, startHour)) {
    return { available: false, reason: 'past' };
  }
  const startLock = slotLocks[startHour];
  if (startLock && (!ignoreBookingId || startLock.bookingId !== ignoreBookingId)) {
    return { available: false, reason: 'locked', blockingHour: startHour };
  }
  const safeSlots = Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, Math.floor(requiredSlots)));
  const hours = getConsecutiveHours(startHour, safeSlots);
  if (startHour + safeSlots > CLOSING_HOUR) {
    return { available: false, reason: 'exceeds_closing' };
  }
  for (let i = 1; i < hours.length; i++) {
    const hr = hours[i];
    if (isSlotInPast(dateStr, hr)) {
      return { available: false, reason: 'past', blockingHour: hr };
    }
    const lock = slotLocks[hr];
    if (lock && (!ignoreBookingId || lock.bookingId !== ignoreBookingId)) {
      return { available: false, reason: 'blocked_ahead', blockingHour: hr };
    }
  }
  return { available: true, hours };
}

export function findNextOpenSlot(
  upcomingDateStrs: string[],
  locksByDate: Record<string, DualChairDateLocks>,
  chairId: ChairId,
  requiredSlots: number
): NextOpenSlotSuggestion | null {
  const hours = getHoursForChair(chairId);
  const todayStr = getTodayDateString();
  for (const dateStr of upcomingDateStrs) {
    const dayLocks = locksByDate[dateStr]?.[chairId] ?? {};
    for (const hr of hours) {
      const res = evaluateConsecutiveStartHour(dateStr, hr, requiredSlots, dayLocks, chairId);
      if (res.available) {
        return {
          date: dateStr,
          hour: hr,
          chairId,
          slotCount: requiredSlots,
          isToday: dateStr === todayStr,
          isMuhurtham: chairId === 'bridal' && hr < 9,
        };
      }
    }
  }
  return null;
}

export function formatHourLabel(hour: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${period}`;
}

export function formatSlotRange(hour: number, slotCount = 1): string {
  const safeCount = Math.max(1, Math.floor(slotCount));
  return `${formatHourLabel(hour)} – ${formatHourLabel(hour + safeCount)}`;
}

export function formatDurationCompact(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '60 min';
  const mins = Math.round(minutes);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (rem === 0) return `${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`;
  return `${hrs}h ${rem}m`;
}

export function formatPrettyDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatReminderTimestamp(isoString: string): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return isoString;
  return dt.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function isSlotInPast(dateStr: string, hour: number): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  const slotStart = new Date(y, m - 1, d, hour, 0, 0);
  return slotStart.getTime() <= Date.now();
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return '';
}

export function computeReminderDueTimestamps(
  dateStr: string,
  hour: number
): {
  reminder24hDueAt: string;
  reminder2hDueAt: string;
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  const slotDate = new Date(y, m - 1, d, hour, 0, 0);
  const due24 = new Date(slotDate.getTime() - 24 * 60 * 60 * 1000);
  const due2 = new Date(slotDate.getTime() - 2 * 60 * 60 * 1000);
  return {
    reminder24hDueAt: due24.toISOString(),
    reminder2hDueAt: due2.toISOString(),
  };
}

export function isReminderDueNow(
  dueIso: string,
  status: ReminderStatus,
  bookingStatus: BookingStatus
): boolean {
  if (bookingStatus !== 'confirmed') return false;
  if (status !== 'pending') return false;
  const dueMs = new Date(dueIso).getTime();
  return !Number.isNaN(dueMs) && Date.now() >= dueMs;
}

function randomToken(len: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function generateBookingIds(
  dateStr: string,
  hour: number
): {
  bookingId: string;
  referenceCode: string;
} {
  const compactDate = dateStr.replace(/-/g, '');
  // Keep bookingId token completely independent from referenceCode so public slotLocks never leak referenceCode
  const idToken = randomToken(8).toLowerCase();
  const refSuffix = randomToken(4);
  return {
    bookingId: `bk_${compactDate}_${pad2(hour)}_${idToken}`,
    referenceCode: `BB-${compactDate.slice(2)}-${refSuffix}`,
  };
}

export function buildBookingWhatsAppMessage(booking: {
  referenceCode: string;
  customerName: string;
  customerPhone?: string;
  chairId?: ChairId;
  serviceName: string;
  priceLabel?: string;
  date: string;
  hour: number;
  slotCount?: number;
  estimatedMinutes?: number;
  notes?: string;
  isReschedule?: boolean;
}): string {
  const slotCount = booking.slotCount && booking.slotCount > 1 ? booking.slotCount : 1;
  const chairText = getChairLabel(booking.chairId === 'bridal' ? 'bridal' : 'salon');
  const slotSuffix =
    slotCount > 1
      ? ` (${slotCount} consecutive slots${
          booking.estimatedMinutes ? ` · ~${formatDurationCompact(booking.estimatedMinutes)}` : ''
        })`
      : '';
  const intro = booking.isReschedule
    ? `Hello BE BLUSH Ambur, I just rescheduled my appointment online!\n\n`
    : `Hello BE BLUSH Ambur, I just reserved a live appointment slot!\n\n`;
  return (
    intro +
    `Booking Ref: ${booking.referenceCode}\n` +
    `Guest: ${booking.customerName}\n` +
    `${booking.customerPhone ? `Phone: +${booking.customerPhone}\n` : ''}` +
    `Chair: ${chairText}\n` +
    `Service: ${booking.serviceName}${booking.priceLabel ? ` (${booking.priceLabel})` : ''}\n` +
    `${booking.isReschedule ? 'New Window' : 'Reserved Window'}: ${formatPrettyDate(
      booking.date
    )} · ${formatSlotRange(booking.hour, slotCount)}${slotSuffix}\n` +
    `Payment: No Advance Fee · Pay at Studio` +
    `${booking.notes ? `\nNotes: ${booking.notes}` : ''}\n\n` +
    `${booking.isReschedule ? 'Please note my updated timing.' : 'Please confirm my appointment.'}`
  );
}

export function buildClientHoldWhatsAppUrl(booking: {
  referenceCode: string;
  customerName: string;
  customerPhone?: string;
  chairId?: ChairId;
  serviceName: string;
  priceLabel?: string;
  date: string;
  hour: number;
  slotCount?: number;
  estimatedMinutes?: number;
  notes?: string;
  isReschedule?: boolean;
}): string {
  const text = buildBookingWhatsAppMessage(booking);
  return `https://wa.me/918825438080?text=${encodeURIComponent(text)}`;
}

export function buildPreBookingWhatsAppUrl(params: {
  chairId?: ChairId;
  serviceName: string;
  priceLabel: string;
  date: string;
  hour: number | null;
  slotCount: number;
  estimatedMinutes: number;
  customerName?: string;
}): string {
  const chairText = getChairLabel(params.chairId === 'bridal' ? 'bridal' : 'salon');
  const windowText =
    params.hour !== null
      ? `${formatPrettyDate(params.date)} · ${formatSlotRange(params.hour, params.slotCount)}${
          params.slotCount > 1 ? ` (${params.slotCount} consecutive slots)` : ''
        }`
      : `${formatPrettyDate(params.date)} (checking open slots)`;
  const text =
    `Hi BE BLUSH Ambur! I would like to book an appointment:\n\n` +
    `${params.customerName?.trim() ? `Name: ${params.customerName.trim()}\n` : ''}` +
    `Chair: ${chairText}\n` +
    `Service: ${params.serviceName} (${params.priceLabel}, ~${formatDurationCompact(
      params.estimatedMinutes
    )})\n` +
    `Preferred Slot: ${windowText}\n\n` +
    `Please let me know if we can confirm this slot.`;
  return `https://wa.me/918825438080?text=${encodeURIComponent(text)}`;
}

export function formatWaitlistWindowLabel(window: WaitlistWindow, lang: 'en' | 'ta' = 'en'): string {
  const labels: Record<WaitlistWindow, { en: string; ta: string }> = {
    muhurtham: { en: 'Early Muhurtham (4 AM – 8 AM)', ta: 'அதிகாலை முகூர்த்தம் (4 AM – 8 AM)' },
    morning: { en: 'Morning (9 AM – 12 PM)', ta: 'காலை (9 AM – 12 PM)' },
    afternoon: { en: 'Afternoon (12 PM – 4 PM)', ta: 'மதியம் (12 PM – 4 PM)' },
    evening: { en: 'Evening (4 PM – 9 PM)', ta: 'மாலை (4 PM – 9 PM)' },
    any: { en: 'Any Open Hour', ta: 'எந்த நேரமும் சரி' },
  };
  return labels[window]?.[lang] || labels.any[lang];
}

export function buildWaitlistStudioWhatsAppUrl(req: {
  customerName: string;
  customerPhone: string;
  chairId: ChairId;
  date: string;
  preferredWindow: WaitlistWindow;
  serviceName: string;
  priceLabel: string;
  notes?: string;
}): string {
  const text =
    `Hello BE BLUSH Ambur, I joined the Priority Waitlist!\n\n` +
    `Guest: ${req.customerName}\n` +
    `Phone: +${req.customerPhone}\n` +
    `Chair: ${getChairLabel(req.chairId)}\n` +
    `Service: ${req.serviceName} (${req.priceLabel})\n` +
    `Date & Window: ${formatPrettyDate(req.date)} · ${formatWaitlistWindowLabel(
      req.preferredWindow
    )}` +
    `${req.notes ? `\nNotes: ${req.notes}` : ''}\n\n` +
    `Please notify me if a slot opens up.`;
  return `https://wa.me/918825438080?text=${encodeURIComponent(text)}`;
}

export function buildOwnerWaitlistReplyUrl(req: WaitlistRequestRecord): string {
  const text =
    `Hello ${req.customerName}, good news from BE BLUSH Ambur! A ${getChairLabel(
      req.chairId
    )} slot has opened on ${formatPrettyDate(req.date)} for your ${req.serviceName}. ` +
    `Reply YES to confirm your appointment (No advance fee · Pay at Studio).`;
  return `https://wa.me/${req.customerPhone}?text=${encodeURIComponent(text)}`;
}

export function buildOwnerWhatsAppUrl(
  type: 'confirmation' | 'reminder_24h' | 'reminder_2h',
  booking: BookingRecord
): string {
  const slotCount = getBookingSlotCount(booking);
  const chairText = getChairLabel(booking.chairId);
  const slotSpan = formatSlotRange(booking.hour, slotCount);
  const slotDisplay = `${formatPrettyDate(booking.date)}, ${slotSpan}${
    slotCount > 1 ? ` (${slotCount} slots)` : ''
  }`;
  const text =
    type === 'confirmation'
      ? `Hello ${booking.customerName}, your appointment at BE BLUSH Beauty Salon & Academy (S.K. Road, Krishnapuram, Ambur) is CONFIRMED!\n\nChair: ${chairText}\nService: ${booking.serviceName}\nSlot: ${slotDisplay}\nRef: ${booking.referenceCode}\nPayment: Pay at Studio (Zero Advance)\n\nWe will send you reminders 24 hours and 2 hours before your slot.`
      : `Hi ${booking.customerName}, reminder from BE BLUSH Ambur! Your ${booking.serviceName} (${chairText}) appointment is ${
          type === 'reminder_24h' ? 'in 24 hours' : 'in 2 hours'
        }.\n\nSlot: ${slotDisplay}\nRef: ${booking.referenceCode}\nLocation: S.K. Road, Krishnapuram, Ambur`;

  return `https://wa.me/${booking.customerPhone}?text=${encodeURIComponent(text)}`;
}

function parseSlotLockDoc(id: string, d: Record<string, unknown>): SlotLockRecord | null {
  if (typeof d.hour !== 'number') return null;
  const chairId: ChairId =
    d.chairId === 'bridal' || id.includes('_bridal_') ? 'bridal' : 'salon';
  return {
    slotKey: id,
    date: String(d.date || ''),
    chairId,
    hour: d.hour,
    status: (d.status as SlotLockStatus) || 'held',
    bookingId: String(d.bookingId || ''),
  };
}

export function subscribeDateSlotLocksByChair(
  date: string,
  onData: (locks: DualChairDateLocks) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'slotLocks'), where('date', '==', date));
  return onSnapshot(
    q,
    (snapshot) => {
      const grouped = createEmptyDualChairLocks();
      snapshot.forEach((docSnap) => {
        const parsed = parseSlotLockDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) {
          grouped[parsed.chairId][parsed.hour] = parsed;
        }
      });
      onData(grouped);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, 'slotLocks');
      }
    }
  );
}

export function subscribeDateSlotLocks(
  date: string,
  onData: (locks: Record<number, SlotLockRecord>) => void,
  onError?: (err: Error) => void,
  chairId: ChairId = 'salon'
): () => void {
  return subscribeDateSlotLocksByChair(
    date,
    (dual) => onData(dual[chairId]),
    onError
  );
}

/**
 * Single bounded Firestore range subscription for the Smart "Next Open Slot" finder (default 7 days).
 */
export function subscribeUpcomingSlotLocks(
  startDate: string,
  endDate: string,
  onData: (locksByDate: Record<string, DualChairDateLocks>) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'slotLocks'),
    where('date', '>=', startDate),
    where('date', '<=', endDate)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const byDate: Record<string, DualChairDateLocks> = {};
      snapshot.forEach((docSnap) => {
        const parsed = parseSlotLockDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (!parsed || !parsed.date) return;
        if (!byDate[parsed.date]) {
          byDate[parsed.date] = createEmptyDualChairLocks();
        }
        byDate[parsed.date][parsed.chairId][parsed.hour] = parsed;
      });
      onData(byDate);
    },
    (error) => {
      console.warn('Upcoming slot lock sync warning:', error);
      if (onError) onError(error);
    }
  );
}

export function subscribeAdminBookings(
  onData: (bookings: BookingRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: BookingRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const dateStr = String(d.date || '');
        const startHour = Number(d.hour ?? 9);
        const chairId: ChairId =
          d.chairId === 'bridal' || String(d.slotKey || '').includes('_bridal_')
            ? 'bridal'
            : 'salon';
        const slotKey = String(d.slotKey || buildSlotKey(dateStr, startHour, chairId));
        const slotCount =
          typeof d.slotCount === 'number' && d.slotCount >= 1
            ? Math.min(MAX_CONSECUTIVE_SLOTS, Math.floor(d.slotCount))
            : Array.isArray(d.slotKeys) && d.slotKeys.length >= 1
            ? Math.min(MAX_CONSECUTIVE_SLOTS, d.slotKeys.length)
            : 1;
        const slotKeys =
          Array.isArray(d.slotKeys) && d.slotKeys.length >= 1
            ? d.slotKeys.map((k: unknown) => String(k))
            : slotCount > 1
            ? getConsecutiveSlotKeys(dateStr, startHour, slotCount, chairId)
            : [slotKey];
        const estimatedMinutes =
          typeof d.estimatedMinutes === 'number' && d.estimatedMinutes > 0
            ? Math.floor(d.estimatedMinutes)
            : slotCount * 60;
        const startEpochMs =
          typeof d.startEpochMs === 'number' && d.startEpochMs > 0
            ? d.startEpochMs
            : computeSlotStartEpochMs(dateStr, startHour);

        items.push({
          id: docSnap.id,
          referenceCode: String(d.referenceCode || ''),
          passKey: typeof d.passKey === 'string' ? d.passKey : undefined,
          chairId,
          slotKey,
          slotCount,
          slotKeys,
          estimatedMinutes,
          date: dateStr,
          hour: startHour,
          startEpochMs,
          serviceId: String(d.serviceId || ''),
          serviceName: String(d.serviceName || ''),
          priceLabel: String(d.priceLabel || ''),
          customerName: String(d.customerName || ''),
          customerPhone: String(d.customerPhone || ''),
          notes: String(d.notes || ''),
          status: (d.status as BookingStatus) || 'held',
          source: (d.source as BookingSource) || 'online',
          paymentTerms: 'pay_at_studio',
          confirmationChannel: (d.confirmationChannel as ConfirmationChannel) || 'none',
          reminder24hStatus: (d.reminder24hStatus as ReminderStatus) || 'pending',
          reminder2hStatus: (d.reminder2hStatus as ReminderStatus) || 'pending',
          reminder24hDueAt: String(d.reminder24hDueAt || ''),
          reminder2hDueAt: String(d.reminder2hDueAt || ''),
          createdAt: (d.createdAt as Timestamp) || null,
          updatedAt: (d.updatedAt as Timestamp) || null,
        });
      });
      onData(items);
    },
    (error) => {
      onError(error);
    }
  );
}

export function subscribeAdminWaitlist(
  onData: (requests: WaitlistRequestRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'waitlistRequests'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: WaitlistRequestRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          date: String(d.date || ''),
          chairId: d.chairId === 'bridal' ? 'bridal' : 'salon',
          preferredWindow: (d.preferredWindow as WaitlistWindow) || 'any',
          serviceId: String(d.serviceId || ''),
          serviceName: String(d.serviceName || ''),
          priceLabel: String(d.priceLabel || ''),
          estimatedMinutes: Number(d.estimatedMinutes || 60),
          slotCount: Number(d.slotCount || 1),
          customerName: String(d.customerName || ''),
          customerPhone: String(d.customerPhone || ''),
          notes: String(d.notes || ''),
          status: (d.status as WaitlistStatus) || 'waiting',
          createdAt: (d.createdAt as Timestamp) || null,
          updatedAt: (d.updatedAt as Timestamp) || null,
        });
      });
      onData(items);
    },
    (error) => onError(error)
  );
}

export async function createSlotHold(input: CreateSlotHoldInput): Promise<BookingRecord> {
  const cleanName = input.customerName.trim().slice(0, 80);
  const cleanPhone = normalizeIndianPhone(input.customerPhone);
  const cleanNotes = input.notes.trim().slice(0, 280);
  const rawServiceId = input.serviceId.trim().slice(0, 40);
  const cleanServiceId = rawServiceId.length >= 2 ? rawServiceId : 'studio-visit';
  const rawServiceName = input.serviceName.trim().slice(0, 80);
  const cleanServiceName = rawServiceName.length >= 2 ? rawServiceName : 'Studio Visit';
  const rawPrice = input.priceLabel.trim().slice(0, 32);
  const cleanPrice = rawPrice.length >= 1 ? rawPrice : 'Pay at Studio';
  const chairId: ChairId = input.chairId === 'bridal' ? 'bridal' : 'salon';
  const minHour = getMinHourForChair(chairId);

  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!cleanPhone) {
    throw new Error('Please enter a valid 10-digit WhatsApp mobile number.');
  }

  const estimatedMinutes =
    typeof input.estimatedMinutes === 'number' && input.estimatedMinutes > 0
      ? Math.min(480, Math.max(5, Math.round(input.estimatedMinutes)))
      : 60;
  const slotCount =
    typeof input.slotCount === 'number' && input.slotCount >= 1
      ? Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, Math.floor(input.slotCount)))
      : calculateRequiredSlots(estimatedMinutes);

  if (input.hour < minHour || input.hour + slotCount > CLOSING_HOUR) {
    throw new Error(
      `This visit needs ${slotCount} consecutive ${
        slotCount === 1 ? 'hour' : 'hours'
      } and does not fit within ${getChairLabel(chairId)} studio hours. Please choose another start hour.`
    );
  }

  const consecutiveHours = getConsecutiveHours(input.hour, slotCount);
  const slotKeys = consecutiveHours.map((hr) => buildSlotKey(input.date, hr, chairId));
  const primarySlotKey = slotKeys[0];
  const { bookingId, referenceCode } = generateBookingIds(input.date, input.hour);
  const passKey = buildBookingPassKey(referenceCode, cleanPhone);
  const startEpochMs = computeSlotStartEpochMs(input.date, input.hour);
  const { reminder24hDueAt, reminder2hDueAt } = computeReminderDueTimestamps(
    input.date,
    input.hour
  );

  const batch = writeBatch(db);
  const bookingRef = doc(db, 'bookings', bookingId);
  const passRef = doc(db, 'bookingPasses', passKey);

  for (let i = 0; i < consecutiveHours.length; i++) {
    const hr = consecutiveHours[i];
    const sk = slotKeys[i];
    batch.set(doc(db, 'slotLocks', sk), {
      date: input.date,
      chairId,
      hour: hr,
      status: 'held',
      bookingId,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(bookingRef, {
    referenceCode,
    passKey,
    chairId,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    date: input.date,
    hour: input.hour,
    startEpochMs,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'held',
    source: 'online',
    paymentTerms: 'pay_at_studio',
    confirmationChannel: 'none',
    reminder24hStatus: 'pending',
    reminder2hStatus: 'pending',
    reminder24hDueAt,
    reminder2hDueAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(passRef, {
    bookingId,
    referenceCode,
    chairId,
    date: input.date,
    hour: input.hour,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    startEpochMs,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    notes: cleanNotes,
    status: 'held',
    paymentTerms: 'pay_at_studio',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('already')) {
      let slotAlreadyTaken = false;
      try {
        const checks = await Promise.all(
          slotKeys.map((sk) => getDoc(doc(db, 'slotLocks', sk)))
        );
        slotAlreadyTaken = checks.some((snap) => snap.exists());
      } catch {
        slotAlreadyTaken = false;
      }

      if (slotAlreadyTaken) {
        throw new Error(
          slotCount > 1
            ? `One or more of the ${slotCount} consecutive hours on ${getChairLabel(
                chairId
              )} was just reserved by another guest. Please select another open block.`
            : `This ${getChairLabel(
                chairId
              )} slot was just reserved by another guest. Please select another available hour.`
        );
      }

      console.error('Booking commit rejected by Firestore rules:', {
        error: msg,
        chairId,
        date: input.date,
        hour: input.hour,
        slotCount,
        slotKeys,
        serviceId: cleanServiceId,
        serviceName: cleanServiceName,
        priceLabel: cleanPrice,
        startEpochMs,
      });
      throw new Error(
        'Could not reserve this slot right now. Please refresh the page or tap Quick Book on WhatsApp to confirm instantly.'
      );
    }
    handleFirestoreError(error, OperationType.WRITE, `slotLocks/${primarySlotKey}`);
  }

  return {
    id: bookingId,
    referenceCode,
    passKey,
    chairId,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    date: input.date,
    hour: input.hour,
    startEpochMs,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'held',
    source: 'online',
    paymentTerms: 'pay_at_studio',
    confirmationChannel: 'none',
    reminder24hStatus: 'pending',
    reminder2hStatus: 'pending',
    reminder24hDueAt,
    reminder2hDueAt,
  };
}

/**
 * Owner Admin 5-Second Walk-In / Phone Booking Desk (creates Confirmed booking + locks + pass atomically).
 */
export async function createAdminWalkInBooking(
  input: CreateAdminWalkInInput
): Promise<BookingRecord> {
  const cleanName = input.customerName.trim().slice(0, 80);
  const cleanPhone = normalizeIndianPhone(input.customerPhone);
  const cleanNotes = input.notes.trim().slice(0, 280);
  const cleanServiceId = input.serviceId.trim().slice(0, 40);
  const cleanServiceName = input.serviceName.trim().slice(0, 80);
  const cleanPrice = input.priceLabel.trim().slice(0, 32);
  const chairId: ChairId = input.chairId === 'bridal' ? 'bridal' : 'salon';
  const minHour = getMinHourForChair(chairId);

  if (cleanName.length < 2) {
    throw new Error('Enter client name (min 2 characters).');
  }
  if (!cleanPhone) {
    throw new Error('Enter a valid 10-digit client phone number.');
  }

  const estimatedMinutes =
    typeof input.estimatedMinutes === 'number' && input.estimatedMinutes > 0
      ? Math.min(480, Math.max(5, Math.round(input.estimatedMinutes)))
      : 60;
  const slotCount =
    typeof input.slotCount === 'number' && input.slotCount >= 1
      ? Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, Math.floor(input.slotCount)))
      : calculateRequiredSlots(estimatedMinutes);

  if (input.hour < minHour || input.hour + slotCount > CLOSING_HOUR) {
    throw new Error(`Selected window exceeds ${getChairLabel(chairId)} studio hours.`);
  }

  const consecutiveHours = getConsecutiveHours(input.hour, slotCount);
  const slotKeys = consecutiveHours.map((hr) => buildSlotKey(input.date, hr, chairId));
  const primarySlotKey = slotKeys[0];
  const { bookingId, referenceCode } = generateBookingIds(input.date, input.hour);
  const passKey = buildBookingPassKey(referenceCode, cleanPhone);
  const startEpochMs = computeSlotStartEpochMs(input.date, input.hour);
  const { reminder24hDueAt, reminder2hDueAt } = computeReminderDueTimestamps(
    input.date,
    input.hour
  );
  const source: BookingSource = input.source === 'waitlist' ? 'waitlist' : 'walkin';

  const batch = writeBatch(db);
  for (let i = 0; i < consecutiveHours.length; i++) {
    batch.set(doc(db, 'slotLocks', slotKeys[i]), {
      date: input.date,
      chairId,
      hour: consecutiveHours[i],
      status: 'confirmed',
      bookingId,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'bookings', bookingId), {
    referenceCode,
    passKey,
    chairId,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    date: input.date,
    hour: input.hour,
    startEpochMs,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'confirmed',
    source,
    paymentTerms: 'pay_at_studio',
    confirmationChannel: 'manual',
    reminder24hStatus: 'pending',
    reminder2hStatus: 'pending',
    reminder24hDueAt,
    reminder2hDueAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'bookingPasses', passKey), {
    bookingId,
    referenceCode,
    chairId,
    date: input.date,
    hour: input.hour,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    startEpochMs,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    notes: cleanNotes,
    status: 'confirmed',
    paymentTerms: 'pay_at_studio',
    updatedAt: serverTimestamp(),
  });

  if (input.waitlistRequestId) {
    batch.update(doc(db, 'waitlistRequests', input.waitlistRequestId), {
      status: 'booked',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
  }

  return {
    id: bookingId,
    referenceCode,
    passKey,
    chairId,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    date: input.date,
    hour: input.hour,
    startEpochMs,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'confirmed',
    source,
    paymentTerms: 'pay_at_studio',
    confirmationChannel: 'manual',
    reminder24hStatus: 'pending',
    reminder2hStatus: 'pending',
    reminder24hDueAt,
    reminder2hDueAt,
  };
}

/**
 * Zero-enumeration guest self-service lookup requiring BOTH exact Reference Code and registered mobile number.
 */
export async function lookupGuestBookingPass(
  rawReferenceCode: string,
  rawPhone: string
): Promise<BookingPassRecord | null> {
  const refCode = normalizeReferenceCode(rawReferenceCode);
  const phone = normalizeIndianPhone(rawPhone);
  if (!/^BB-[A-Z0-9-]{4,22}$/.test(refCode)) {
    throw new Error('Please enter a valid booking reference (e.g., BB-261215-A4K9).');
  }
  if (!phone) {
    throw new Error('Please enter the 10-digit mobile number used when booking.');
  }

  const passKey = buildBookingPassKey(refCode, phone);
  const snap = await getDoc(doc(db, 'bookingPasses', passKey));
  if (!snap.exists()) {
    return null;
  }
  const d = snap.data();
  const chairId: ChairId = d.chairId === 'bridal' ? 'bridal' : 'salon';
  return {
    passKey,
    bookingId: String(d.bookingId || ''),
    referenceCode: String(d.referenceCode || refCode),
    chairId,
    date: String(d.date || ''),
    hour: Number(d.hour ?? 9),
    slotKey: String(d.slotKey || ''),
    slotCount: Number(d.slotCount || 1),
    slotKeys: Array.isArray(d.slotKeys) ? d.slotKeys.map(String) : [String(d.slotKey || '')],
    estimatedMinutes: Number(d.estimatedMinutes || 60),
    startEpochMs: Number(d.startEpochMs || 0),
    serviceName: String(d.serviceName || ''),
    priceLabel: String(d.priceLabel || ''),
    customerName: String(d.customerName || ''),
    notes: String(d.notes || ''),
    status: (d.status as BookingStatus) || 'held',
    paymentTerms: 'pay_at_studio',
    updatedAt: (d.updatedAt as Timestamp) || null,
  };
}

/**
 * Atomic Guest Self-Service Reschedule (enforces >= 2 hours before start both client-side and in Firestore rules).
 */
export async function rescheduleGuestBooking(
  pass: BookingPassRecord,
  newDate: string,
  newHour: number
): Promise<BookingPassRecord> {
  const eligibility = canModifyBookingOnline(pass);
  if (!eligibility.allowed) {
    throw new Error(
      eligibility.reason === 'within_cutoff'
        ? 'Online rescheduling closes 2 hours before your slot. Please call or WhatsApp our Ambur desk directly.'
        : 'This appointment can no longer be rescheduled.'
    );
  }

  const minHour = getMinHourForChair(pass.chairId);
  if (newHour < minHour || newHour + pass.slotCount > CLOSING_HOUR) {
    throw new Error('Please choose a valid time block within studio hours.');
  }

  const newStartEpochMs = computeSlotStartEpochMs(newDate, newHour);
  if (newStartEpochMs <= Date.now()) {
    throw new Error('Please choose a future appointment time.');
  }

  const newHours = getConsecutiveHours(newHour, pass.slotCount);
  const newSlotKeys = newHours.map((hr) => buildSlotKey(newDate, hr, pass.chairId));
  const newPrimarySlotKey = newSlotKeys[0];
  const oldSlotKeys = pass.slotKeys;

  const { reminder24hDueAt, reminder2hDueAt } = computeReminderDueTimestamps(newDate, newHour);

  const batch = writeBatch(db);

  // Release old locks not reused by the new window
  for (const oldKey of oldSlotKeys) {
    if (!newSlotKeys.includes(oldKey)) {
      batch.delete(doc(db, 'slotLocks', oldKey));
    }
  }

  // Acquire new consecutive locks
  for (let i = 0; i < newHours.length; i++) {
    const newKey = newSlotKeys[i];
    if (!oldSlotKeys.includes(newKey)) {
      batch.set(doc(db, 'slotLocks', newKey), {
        date: newDate,
        chairId: pass.chairId,
        hour: newHours[i],
        status: pass.status === 'confirmed' ? 'confirmed' : 'held',
        bookingId: pass.bookingId,
        updatedAt: serverTimestamp(),
      });
    }
  }

  batch.update(doc(db, 'bookings', pass.bookingId), {
    date: newDate,
    hour: newHour,
    slotKey: newPrimarySlotKey,
    slotKeys: newSlotKeys,
    startEpochMs: newStartEpochMs,
    reminder24hDueAt,
    reminder2hDueAt,
    reminder24hStatus: 'pending',
    reminder2hStatus: 'pending',
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'bookingPasses', pass.passKey), {
    date: newDate,
    hour: newHour,
    slotKey: newPrimarySlotKey,
    slotKeys: newSlotKeys,
    startEpochMs: newStartEpochMs,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('already')) {
      throw new Error(
        'That time block was just reserved or your 2-hour reschedule window has closed. Please refresh and try another open slot.'
      );
    }
    throw error;
  }

  return {
    ...pass,
    date: newDate,
    hour: newHour,
    slotKey: newPrimarySlotKey,
    slotKeys: newSlotKeys,
    startEpochMs: newStartEpochMs,
  };
}

/**
 * Atomic Guest Self-Service Cancellation (releases all held locks immediately, enforces >= 2h cutoff).
 */
export async function cancelGuestBooking(pass: BookingPassRecord): Promise<BookingPassRecord> {
  const eligibility = canModifyBookingOnline(pass);
  if (!eligibility.allowed) {
    throw new Error(
      eligibility.reason === 'within_cutoff'
        ? 'Online cancellation closes 2 hours before your slot. Please call or WhatsApp our studio desk directly.'
        : 'This appointment is already closed.'
    );
  }

  const batch = writeBatch(db);
  for (const oldKey of pass.slotKeys) {
    batch.delete(doc(db, 'slotLocks', oldKey));
  }
  batch.update(doc(db, 'bookings', pass.bookingId), {
    status: 'cancelled',
    reminder24hStatus: 'skipped',
    reminder2hStatus: 'skipped',
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'bookingPasses', pass.passKey), {
    status: 'cancelled',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      throw new Error(
        'Unable to cancel online (you may be within 2 hours of your appointment). Please contact +91 88254 38080.'
      );
    }
    throw error;
  }

  return {
    ...pass,
    status: 'cancelled',
  };
}

export async function createWaitlistRequest(
  input: CreateWaitlistInput
): Promise<WaitlistRequestRecord> {
  const cleanName = input.customerName.trim().slice(0, 80);
  const cleanPhone = normalizeIndianPhone(input.customerPhone);
  const cleanNotes = input.notes.trim().slice(0, 280);
  const cleanServiceId = input.serviceId.trim().slice(0, 40);
  const cleanServiceName = input.serviceName.trim().slice(0, 80);
  const cleanPrice = input.priceLabel.trim().slice(0, 32);

  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!cleanPhone) {
    throw new Error('Please enter a valid 10-digit WhatsApp mobile number.');
  }

  const chairId: ChairId = input.chairId === 'bridal' ? 'bridal' : 'salon';
  const preferredWindow: WaitlistWindow =
    input.preferredWindow === 'muhurtham' && chairId !== 'bridal'
      ? 'morning'
      : input.preferredWindow;
  const compactDate = input.date.replace(/-/g, '');
  const requestId = `wl_${compactDate}_${randomToken(8).toLowerCase()}`;

  await setDoc(doc(db, 'waitlistRequests', requestId), {
    date: input.date,
    chairId,
    preferredWindow,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    estimatedMinutes: Math.min(480, Math.max(5, Math.round(input.estimatedMinutes))),
    slotCount: Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, Math.floor(input.slotCount))),
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'waiting',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    id: requestId,
    date: input.date,
    chairId,
    preferredWindow,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    estimatedMinutes: input.estimatedMinutes,
    slotCount: input.slotCount,
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'waiting',
  };
}

export async function updateWaitlistStatus(
  requestId: string,
  status: WaitlistStatus
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'waitlistRequests', requestId), {
    status,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `waitlistRequests/${requestId}`);
  }
}

export async function confirmBookingSlot(
  booking: BookingRecord,
  confirmationChannel: ConfirmationChannel
): Promise<void> {
  const batch = writeBatch(db);
  const bookingRef = doc(db, 'bookings', booking.id);
  const linkedSlotKeys = getBookingSlotKeys(booking);

  batch.update(bookingRef, {
    status: 'confirmed',
    confirmationChannel,
    updatedAt: serverTimestamp(),
  });

  if (booking.passKey) {
    batch.update(doc(db, 'bookingPasses', booking.passKey), {
      status: 'confirmed',
      updatedAt: serverTimestamp(),
    });
  }

  linkedSlotKeys.forEach((sk, idx) => {
    const lockRef = doc(db, 'slotLocks', sk);
    batch.set(
      lockRef,
      {
        date: booking.date,
        chairId: booking.chairId,
        hour: booking.hour + idx,
        status: 'confirmed',
        bookingId: booking.id,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function cancelAndReleaseBooking(booking: BookingRecord): Promise<void> {
  const batch = writeBatch(db);
  const bookingRef = doc(db, 'bookings', booking.id);
  const linkedSlotKeys = getBookingSlotKeys(booking);

  batch.update(bookingRef, {
    status: 'cancelled',
    reminder24hStatus: 'skipped',
    reminder2hStatus: 'skipped',
    updatedAt: serverTimestamp(),
  });

  if (booking.passKey) {
    batch.update(doc(db, 'bookingPasses', booking.passKey), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  }

  linkedSlotKeys.forEach((sk) => {
    batch.delete(doc(db, 'slotLocks', sk));
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function completeBooking(booking: BookingRecord): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'bookings', booking.id), {
    status: 'completed',
    updatedAt: serverTimestamp(),
  });
  if (booking.passKey) {
    batch.update(doc(db, 'bookingPasses', booking.passKey), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function updateBookingMessagingStatus(
  bookingId: string,
  updates: Partial<
    Pick<BookingRecord, 'confirmationChannel' | 'reminder24hStatus' | 'reminder2hStatus'>
  >
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'bookings', bookingId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function toggleStudioHourBlock(
  date: string,
  hour: number,
  currentlyBlocked: boolean,
  chairId: ChairId = 'salon',
  existingSlotKey?: string
): Promise<void> {
  const slotKey = existingSlotKey || buildSlotKey(date, hour, chairId);
  const lockRef = doc(db, 'slotLocks', slotKey);
  try {
    if (currentlyBlocked) {
      await deleteDoc(lockRef);
    } else {
      await setDoc(lockRef, {
        date,
        chairId,
        hour,
        status: 'blocked',
        bookingId: 'studio_block',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `slotLocks/${slotKey}`);
  }
}

async function getAdminBearerToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as the studio owner first.');
  }
  return user.getIdToken();
}

export async function fetchWhatsAppStatus(): Promise<WhatsAppApiStatus> {
  const token = await getAdminBearerToken();
  const res = await fetch('/api/whatsapp/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Unable to fetch WhatsApp Cloud API status.');
  }
  return (await res.json()) as WhatsAppApiStatus;
}

export async function dispatchWhatsAppMessage(
  type: 'confirmation' | 'reminder_24h' | 'reminder_2h',
  booking: BookingRecord
): Promise<WhatsAppSendResult> {
  const token = await getAdminBearerToken();
  const slotCount = getBookingSlotCount(booking);
  const slotRange = formatSlotRange(booking.hour, slotCount);
  const slotDisplay = `${formatPrettyDate(booking.date)} · ${slotRange} (${getChairLabel(
    booking.chairId
  )})${slotCount > 1 ? ` · ${slotCount} slots` : ''}`;
  const res = await fetch('/api/whatsapp/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type,
      to: booking.customerPhone,
      customerName: booking.customerName,
      serviceName: booking.serviceName,
      slotDisplay,
      referenceCode: booking.referenceCode,
    }),
  });
  return (await res.json()) as WhatsAppSendResult;
}

export async function sendWhatsAppTestMessage(phone: string): Promise<WhatsAppSendResult> {
  const token = await getAdminBearerToken();
  const res = await fetch('/api/whatsapp/test', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ to: phone }),
  });
  return (await res.json()) as WhatsAppSendResult;
}

export async function fetchPublicWhatsAppMode(): Promise<'cloud_api' | 'direct_whatsapp'> {
  try {
    const res = await fetch('/api/whatsapp/public-mode');
    if (!res.ok) return 'direct_whatsapp';
    const data = (await res.json()) as { mode?: 'cloud_api' | 'direct_whatsapp' };
    return data.mode === 'cloud_api' ? 'cloud_api' : 'direct_whatsapp';
  } catch {
    return 'direct_whatsapp';
  }
}

export async function notifyBookingViaWhatsApp(
  booking: Pick<
    BookingRecord,
    | 'referenceCode'
    | 'customerName'
    | 'customerPhone'
    | 'chairId'
    | 'serviceName'
    | 'priceLabel'
    | 'date'
    | 'hour'
    | 'slotCount'
    | 'estimatedMinutes'
    | 'notes'
  >,
  eventType: 'booking' | 'reschedule' = 'booking'
): Promise<PublicBookingWhatsAppResult> {
  const slotCount = getBookingSlotCount(booking);
  const chairLabel = getChairLabel(booking.chairId);
  const slotDisplay = `${formatPrettyDate(booking.date)} · ${formatSlotRange(
    booking.hour,
    slotCount
  )}${
    slotCount > 1
      ? ` (${slotCount} consecutive slots · ~${formatDurationCompact(booking.estimatedMinutes)})`
      : ''
  }`;
  const fallbackMessage = buildBookingWhatsAppMessage({
    referenceCode: booking.referenceCode,
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    chairId: booking.chairId,
    serviceName: booking.serviceName,
    priceLabel: booking.priceLabel,
    date: booking.date,
    hour: booking.hour,
    slotCount,
    estimatedMinutes: booking.estimatedMinutes,
    notes: booking.notes,
    isReschedule: eventType === 'reschedule',
  });
  const fallbackUrl = buildClientHoldWhatsAppUrl({
    referenceCode: booking.referenceCode,
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    chairId: booking.chairId,
    serviceName: booking.serviceName,
    priceLabel: booking.priceLabel,
    date: booking.date,
    hour: booking.hour,
    slotCount,
    estimatedMinutes: booking.estimatedMinutes,
    notes: booking.notes,
    isReschedule: eventType === 'reschedule',
  });

  try {
    const res = await fetch('/api/whatsapp/booking-notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        referenceCode: booking.referenceCode,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        chairLabel,
        serviceName: booking.serviceName,
        priceLabel: booking.priceLabel,
        slotDisplay,
        notes: booking.notes,
      }),
    });

    if (!res.ok) {
      return {
        ok: true,
        mode: 'direct_whatsapp',
        deliveredVia: 'direct_link',
        whatsappUrl: fallbackUrl,
        messageText: fallbackMessage,
      };
    }

    const data = (await res.json()) as Partial<PublicBookingWhatsAppResult>;
    return {
      ok: Boolean(data.ok ?? true),
      mode: data.mode === 'cloud_api' ? 'cloud_api' : 'direct_whatsapp',
      deliveredVia: data.deliveredVia === 'api' ? 'api' : 'direct_link',
      messageId: data.messageId ?? null,
      whatsappUrl: data.whatsappUrl || fallbackUrl,
      messageText: data.messageText || fallbackMessage,
      note: data.note,
    };
  } catch {
    return {
      ok: true,
      mode: 'direct_whatsapp',
      deliveredVia: 'direct_link',
      whatsappUrl: fallbackUrl,
      messageText: fallbackMessage,
    };
  }
}
