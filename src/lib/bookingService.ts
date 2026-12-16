import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  getCachedBookingsRange,
  getCachedSlotLocksRange,
  invalidateAdminBookingCache,
  invalidateAdminSlotLocksCache,
  setCachedBookingsRange,
  setCachedSlotLocksRange,
} from './adminCache';
import {
  BookingSource,
  BookingStatus,
  buildBookingCalendarIcs,
  buildBookingPassKey,
  buildSlotKey,
  calculateRequiredSlots,
  CalendarIcsInput,
  ChairId,
  CLOSING_HOUR,
  computeHoldExpiryMs,
  computeSlotStartEpochMs,
  createEmptyDualChairLocks,
  PureDualChairLocks,
  evaluateConsecutiveStartHourPure,
  formatDurationCompact,
  formatHourLabel,
  formatLocalDate,
  formatPrettyDate,
  formatSlotRange,
  getChairLabel,
  getConsecutiveHours,
  getConsecutiveSlotKeys,
  getHoursForChair,
  getMinHourForChair,
  getTodayDateString,
  HOLD_EXPIRY_HOURS,
  HOLD_EXPIRY_MS,
  isSlotInPast,
  isSlotLockBlocking,
  isSlotLockExpired,
  MAX_CONSECUTIVE_SLOTS,
  normalizeIndianPhone,
  normalizeReferenceCode,
  pad2,
  PaymentTerms,
  PureSlotLock,
  RESCHEDULE_CUTOFF_HOURS,
  RESCHEDULE_CUTOFF_MS,
  SALON_WHATSAPP_NUMBER,
  SlotBlockAvailability,
  SlotLockStatus,
  WaitlistStatus,
  WaitlistWindow,
} from './bookingRules';

export {
  BRIDAL_HOURS,
  MUHURTHAM_HOURS,
  SALON_HOURS,
  STUDIO_HOURS,
  CLOSING_HOUR,
  GRACE_MINUTES_PER_SLOT,
  HOLD_EXPIRY_HOURS,
  HOLD_EXPIRY_MS,
  MAX_CONSECUTIVE_SLOTS,
  RESCHEDULE_CUTOFF_HOURS,
  RESCHEDULE_CUTOFF_MS,
  SALON_WHATSAPP_NUMBER,
  pad2,
  formatLocalDate,
  getTodayDateString,
  getHoursForChair,
  getMinHourForChair,
  getChairLabel,
  createEmptyDualChairLocks,
  buildSlotKey,
  normalizeReferenceCode,
  buildBookingPassKey,
  normalizeIndianPhone,
  computeSlotStartEpochMs,
  computeHoldExpiryMs,
  isSlotLockExpired,
  isSlotLockBlocking,
  calculateRequiredSlots,
  getConsecutiveHours,
  getConsecutiveSlotKeys,
  formatHourLabel,
  formatSlotRange,
  formatDurationCompact,
  formatPrettyDate,
  isSlotInPast,
  getCustomerBookingStatusInfo,
  sortBookingsOwnerFirst,
  buildBookingCalendarIcs,
  buildBookingWhatsAppMessage,
  buildClientHoldWhatsAppUrl,
  buildOwnerDecisionWhatsAppUrl,
} from './bookingRules';

export type {
  BookingSource,
  BookingStatus,
  CalendarIcsInput,
  ChairId,
  CustomerStatusPresentation,
  PaymentTerms,
  SlotBlockAvailability,
  SlotLockStatus,
  WaitlistStatus,
  WaitlistWindow,
} from './bookingRules';

export interface SlotLockRecord extends PureSlotLock {
  expiresAt?: Timestamp | null;
}

export type DualChairDateLocksMap = Record<ChairId, Record<number, SlotLockRecord>>;
export type DualChairDateLocks = DualChairDateLocksMap;
export type { PureDualChairLocks } from './bookingRules';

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
  expiresAtMs?: number | null;
  createdAtMs?: number;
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
  expiresAtMs?: number | null;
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

export function canModifyBookingOnline(target: {
  status: BookingStatus;
  startEpochMs: number;
  expiresAtMs?: number | null;
}): {
  allowed: boolean;
  reason?: 'terminal' | 'expired' | 'within_cutoff';
  hoursUntilStart: number;
} {
  const nowMs = Date.now();
  const hoursUntilStart = (target.startEpochMs - nowMs) / (60 * 60 * 1000);
  if (target.status !== 'held' && target.status !== 'confirmed') {
    return { allowed: false, reason: 'terminal', hoursUntilStart };
  }
  if (
    target.status === 'held' &&
    typeof target.expiresAtMs === 'number' &&
    target.expiresAtMs <= nowMs
  ) {
    return { allowed: false, reason: 'expired', hoursUntilStart };
  }
  if (nowMs > target.startEpochMs - RESCHEDULE_CUTOFF_MS) {
    return { allowed: false, reason: 'within_cutoff', hoursUntilStart };
  }
  return { allowed: true, hoursUntilStart };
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
  return evaluateConsecutiveStartHourPure(
    dateStr,
    startHour,
    requiredSlots,
    slotLocks,
    chairId,
    ignoreBookingId,
    Date.now()
  );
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

export function downloadBookingCalendarIcs(input: CalendarIcsInput): void {
  if (typeof document === 'undefined') return;
  const icsContent = buildBookingCalendarIcs(input);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${input.referenceCode.toLowerCase()}-be-blush.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  const idToken = randomToken(8).toLowerCase();
  const refSuffix = randomToken(4);
  return {
    bookingId: `bk_${compactDate}_${pad2(hour)}_${idToken}`,
    referenceCode: `BB-${compactDate.slice(2)}-${refSuffix}`,
  };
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
  whatsappNumber?: string;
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
  const targetWa = normalizeIndianPhone(params.whatsappNumber || '') || SALON_WHATSAPP_NUMBER;
  return `https://wa.me/${targetWa}?text=${encodeURIComponent(text)}`;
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

export function buildWaitlistStudioWhatsAppUrl(
  req: {
    customerName: string;
    customerPhone: string;
    chairId: ChairId;
    date: string;
    preferredWindow: WaitlistWindow;
    serviceName: string;
    priceLabel: string;
    notes?: string;
  },
  whatsappNumber?: string
): string {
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
  const targetWa = normalizeIndianPhone(whatsappNumber || '') || SALON_WHATSAPP_NUMBER;
  return `https://wa.me/${targetWa}?text=${encodeURIComponent(text)}`;
}

export function buildOwnerWaitlistReplyUrl(req: WaitlistRequestRecord): string {
  const text =
    `Hello ${req.customerName}, good news from BE BLUSH Ambur! A ${getChairLabel(
      req.chairId
    )} slot has opened on ${formatPrettyDate(req.date)} for your ${req.serviceName}. ` +
    `Reply YES to confirm your appointment (No advance fee · Pay at Studio).`;
  return `https://wa.me/${req.customerPhone}?text=${encodeURIComponent(text)}`;
}

function readTimestampMs(raw: unknown): number | null {
  if (!raw) return null;
  if (raw instanceof Timestamp) return raw.toMillis();
  if (typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return null;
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
    expiresAtMs: readTimestampMs(d.expiresAt),
  };
}

function parseBookingPassDoc(passKey: string, d: Record<string, unknown>): BookingPassRecord {
  const chairId: ChairId = d.chairId === 'bridal' ? 'bridal' : 'salon';
  return {
    passKey,
    bookingId: String(d.bookingId || ''),
    referenceCode: String(d.referenceCode || ''),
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
    expiresAtMs: readTimestampMs(d.expiresAt),
    updatedAt: (d.updatedAt as Timestamp) || null,
  };
}

export function subscribeDateSlotLocksByChair(
  date: string,
  onData: (locks: DualChairDateLocksMap) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'slotLocks'), where('date', '==', date));
  return onSnapshot(
    q,
    (snapshot) => {
      const grouped: DualChairDateLocksMap = createEmptyDualChairLocks();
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
  return subscribeDateSlotLocksByChair(date, (dual) => onData(dual[chairId]), onError);
}

export function subscribeUpcomingSlotLocks(
  startDate: string,
  endDate: string,
  onData: (locksByDate: Record<string, DualChairDateLocksMap>) => void,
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
      const byDate: Record<string, DualChairDateLocksMap> = {};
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

/**
 * Real-time listener on an exact-key guest appointment pass (list disabled in rules).
 */
export function subscribeBookingPass(
  passKey: string,
  onData: (pass: BookingPassRecord | null) => void,
  onError?: (err: Error) => void
): () => void {
  if (!passKey) return () => {};
  return onSnapshot(
    doc(db, 'bookingPasses', passKey),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      onData(parseBookingPassDoc(passKey, docSnap.data() as Record<string, unknown>));
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

function parseBookingDoc(id: string, d: Record<string, unknown>): BookingRecord {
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
  const createdAtMs = readTimestampMs(d.createdAt) ?? startEpochMs;

  return {
    id,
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
    expiresAtMs: readTimestampMs(d.expiresAt),
    createdAtMs,
    createdAt: (d.createdAt as Timestamp) || null,
    updatedAt: (d.updatedAt as Timestamp) || null,
  };
}

function parseWaitlistDoc(id: string, d: Record<string, unknown>): WaitlistRequestRecord {
  return {
    id,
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
  };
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
        items.push(parseBookingDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
      });
      onData(items);
    },
    (error) => {
      onError(error);
    }
  );
}

/**
 * Low-read Today Desk subscription:
 * Subscribes only to today's bookings (date == todayStr) plus active pending holds (status == 'held')
 * so historical appointments are never re-read on mount, while seeding immediately from local cache.
 */
export function subscribeAdminTodayBookings(
  todayStr: string,
  onData: (bookings: BookingRecord[], meta: { fromCache: boolean; syncedAt: number }) => void,
  onError: (err: Error) => void
): () => void {
  const cachedToday = getCachedBookingsRange(todayStr, todayStr);
  if (cachedToday) {
    onData(cachedToday.bookings, { fromCache: true, syncedAt: cachedToday.fetchedAt });
  }

  let todayMap = new Map<string, BookingRecord>();
  let heldMap = new Map<string, BookingRecord>();
  let gotToday = false;
  let gotHeld = false;

  const emitMerged = () => {
    const merged = new Map<string, BookingRecord>();
    for (const [id, item] of todayMap) merged.set(id, item);
    for (const [id, item] of heldMap) merged.set(id, item);
    const list = Array.from(merged.values());
    if (gotToday) {
      setCachedBookingsRange(todayStr, todayStr, Array.from(todayMap.values()), false);
    }
    onData(list, { fromCache: !(gotToday || gotHeld), syncedAt: Date.now() });
  };

  const unsubToday = onSnapshot(
    query(collection(db, 'bookings'), where('date', '==', todayStr)),
    (snapshot) => {
      const next = new Map<string, BookingRecord>();
      snapshot.forEach((docSnap) => {
        next.set(docSnap.id, parseBookingDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
      });
      todayMap = next;
      gotToday = true;
      emitMerged();
    },
    (error) => onError(error)
  );

  const unsubHeld = onSnapshot(
    query(collection(db, 'bookings'), where('status', '==', 'held')),
    (snapshot) => {
      const next = new Map<string, BookingRecord>();
      snapshot.forEach((docSnap) => {
        next.set(docSnap.id, parseBookingDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
      });
      heldMap = next;
      gotHeld = true;
      emitMerged();
    },
    (error) => onError(error)
  );

  return () => {
    unsubToday();
    unsubHeld();
  };
}

/**
 * Cache-first date-range query for Calendar, Customers & Reports to keep Spark reads minimal.
 */
export async function fetchAdminBookingsByDateRange(
  startDate: string,
  endDate: string,
  options?: { forceRefresh?: boolean; ttlMs?: number }
): Promise<{ bookings: BookingRecord[]; fromCache: boolean; fetchedAt: number }> {
  if (!options?.forceRefresh) {
    const cached = getCachedBookingsRange(startDate, endDate, options?.ttlMs);
    if (cached) {
      return { bookings: cached.bookings, fromCache: true, fetchedAt: cached.fetchedAt };
    }
  }

  try {
    const q = query(
      collection(db, 'bookings'),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    );
    const snapshot = await getDocs(q);
    const items: BookingRecord[] = [];
    snapshot.forEach((docSnap) => {
      items.push(parseBookingDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
    });
    const entry = setCachedBookingsRange(startDate, endDate, items, true);
    return { bookings: entry.bookings, fromCache: false, fetchedAt: entry.fetchedAt };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `bookings/${startDate}..${endDate}`);
  }
}

/**
 * Cache-first date-range query on slotLocks for month Calendar indicators.
 */
export async function fetchAdminSlotLocksByDateRange(
  startDate: string,
  endDate: string,
  options?: { forceRefresh?: boolean; ttlMs?: number }
): Promise<{ locksByDate: Record<string, PureDualChairLocks>; fromCache: boolean; fetchedAt: number }> {
  if (!options?.forceRefresh) {
    const cached = getCachedSlotLocksRange(startDate, endDate, options?.ttlMs);
    if (cached) {
      return { locksByDate: cached.locksByDate, fromCache: true, fetchedAt: cached.fetchedAt };
    }
  }

  try {
    const q = query(
      collection(db, 'slotLocks'),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    );
    const snapshot = await getDocs(q);
    const byDate: Record<string, PureDualChairLocks> = {};
    snapshot.forEach((docSnap) => {
      const parsed = parseSlotLockDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (!parsed || !parsed.date) return;
      if (!byDate[parsed.date]) {
        byDate[parsed.date] = createEmptyDualChairLocks();
      }
      byDate[parsed.date][parsed.chairId][parsed.hour] = parsed;
    });
    const entry = setCachedSlotLocksRange(startDate, endDate, byDate);
    return { locksByDate: entry.locksByDate, fromCache: false, fetchedAt: entry.fetchedAt };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `slotLocks/${startDate}..${endDate}`);
  }
}

export function subscribeAdminActiveWaitlist(
  minDateStr: string,
  onData: (requests: WaitlistRequestRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'waitlistRequests'), where('date', '>=', minDateStr));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: WaitlistRequestRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push(parseWaitlistDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
      });
      items.sort((a, b) => {
        const aScore = a.status === 'waiting' ? 0 : a.status === 'contacted' ? 1 : 2;
        const bScore = b.status === 'waiting' ? 0 : b.status === 'contacted' ? 1 : 2;
        if (aScore !== bScore) return aScore - bScore;
        return a.date.localeCompare(b.date);
      });
      onData(items);
    },
    (error) => onError(error)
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
        items.push(parseWaitlistDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
      });
      onData(items);
    },
    (error) => onError(error)
  );
}

/**
 * Creates a held booking, slotLock(s), and bookingPass in ONE Firestore transaction.
 * Hold expires 3 hours ahead (`expiresAt`), after which another booking can overwrite the lock.
 */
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
  const nowMs = Date.now();
  const expiresAtMs = computeHoldExpiryMs(nowMs);
  const expiresAtTs = Timestamp.fromMillis(expiresAtMs);

  const bookingRef = doc(db, 'bookings', bookingId);
  const passRef = doc(db, 'bookingPasses', passKey);
  const slotRefs = slotKeys.map((sk) => doc(db, 'slotLocks', sk));

  try {
    await runTransaction(db, async (tx) => {
      const existingLockSnaps = await Promise.all(slotRefs.map((ref) => tx.get(ref)));
      const txNowMs = Date.now();

      for (const lockSnap of existingLockSnaps) {
        if (!lockSnap.exists()) continue;
        const parsed = parseSlotLockDoc(
          lockSnap.id,
          lockSnap.data() as Record<string, unknown>
        );
        if (parsed && isSlotLockBlocking(parsed, txNowMs)) {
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
      }

      for (let i = 0; i < consecutiveHours.length; i++) {
        tx.set(slotRefs[i], {
          date: input.date,
          chairId,
          hour: consecutiveHours[i],
          status: 'held',
          bookingId,
          expiresAt: expiresAtTs,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(bookingRef, {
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
        expiresAt: expiresAtTs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(passRef, {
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
        expiresAt: expiresAtTs,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('was just reserved by another guest')) {
      throw error;
    }
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('already')) {
      throw new Error(
        slotCount > 1
          ? `One or more of the ${slotCount} consecutive hours on ${getChairLabel(
              chairId
            )} could not be held (already reserved or active hold). Please choose another open time.`
          : `This ${getChairLabel(
              chairId
            )} slot was just reserved or held by another guest. Please pick another open hour.`
      );
    }
    handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
  }

  invalidateAdminBookingCache(input.date);
  invalidateAdminSlotLocksCache(input.date);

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
    expiresAtMs,
    createdAtMs: nowMs,
  };
}

/**
 * Owner Admin 5-Second Walk-In / Phone Booking Desk inside a single transaction.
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
  const source: BookingSource = input.source === 'waitlist' ? 'waitlist' : 'walkin';
  const nowMs = Date.now();
  const expiresAtMs = computeHoldExpiryMs(nowMs);
  const expiresAtTs = Timestamp.fromMillis(expiresAtMs);

  const slotRefs = slotKeys.map((sk) => doc(db, 'slotLocks', sk));
  const bookingRef = doc(db, 'bookings', bookingId);
  const passRef = doc(db, 'bookingPasses', passKey);

  try {
    await runTransaction(db, async (tx) => {
      const existingLockSnaps = await Promise.all(slotRefs.map((ref) => tx.get(ref)));
      const txNowMs = Date.now();

      for (const lockSnap of existingLockSnaps) {
        if (!lockSnap.exists()) continue;
        const parsed = parseSlotLockDoc(
          lockSnap.id,
          lockSnap.data() as Record<string, unknown>
        );
        if (parsed && parsed.status !== 'blocked' && isSlotLockBlocking(parsed, txNowMs)) {
          throw new Error(
            'One or more hours in this slot block are currently held or confirmed by another guest.'
          );
        }
      }

      for (let i = 0; i < consecutiveHours.length; i++) {
        tx.set(slotRefs[i], {
          date: input.date,
          chairId,
          hour: consecutiveHours[i],
          status: 'confirmed',
          bookingId,
          expiresAt: expiresAtTs,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(bookingRef, {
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
        expiresAt: expiresAtTs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(passRef, {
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
        expiresAt: expiresAtTs,
        updatedAt: serverTimestamp(),
      });

      if (input.waitlistRequestId) {
        tx.update(doc(db, 'waitlistRequests', input.waitlistRequestId), {
          status: 'booked',
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('currently held or confirmed')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
  }

  invalidateAdminBookingCache(input.date);
  invalidateAdminSlotLocksCache(input.date);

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
    expiresAtMs,
    createdAtMs: nowMs,
  };
}

/**
 * Exact-key guest self-service lookup requiring BOTH exact Reference Code and mobile number.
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
  return parseBookingPassDoc(passKey, snap.data() as Record<string, unknown>);
}

/**
 * Atomic Guest Self-Service Reschedule using a single transaction (>= 2 hours before start).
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
        : eligibility.reason === 'expired'
        ? 'Your 3-hour slot hold expired. Please reserve a fresh open slot.'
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
  const newExpiresAtTs = Timestamp.fromMillis(computeHoldExpiryMs());

  const oldRefs = oldSlotKeys.map((k) => doc(db, 'slotLocks', k));
  const newRefs = newSlotKeys.map((k) => doc(db, 'slotLocks', k));
  const bookingRef = doc(db, 'bookings', pass.bookingId);
  const passRef = doc(db, 'bookingPasses', pass.passKey);

  try {
    await runTransaction(db, async (tx) => {
      const [oldSnaps, newSnaps] = await Promise.all([
        Promise.all(oldRefs.map((ref) => tx.get(ref))),
        Promise.all(newRefs.map((ref) => tx.get(ref))),
      ]);
      const txNowMs = Date.now();

      for (const snap of newSnaps) {
        if (!snap.exists()) continue;
        const parsed = parseSlotLockDoc(snap.id, snap.data() as Record<string, unknown>);
        if (parsed && parsed.bookingId !== pass.bookingId && isSlotLockBlocking(parsed, txNowMs)) {
          throw new Error(
            'That time block was just reserved by another guest. Please select another open slot.'
          );
        }
      }

      oldSnaps.forEach((snap, idx) => {
        const key = oldSlotKeys[idx];
        if (!newSlotKeys.includes(key) && snap.exists()) {
          const parsed = parseSlotLockDoc(snap.id, snap.data() as Record<string, unknown>);
          if (!parsed || parsed.bookingId === pass.bookingId) {
            tx.delete(oldRefs[idx]);
          }
        }
      });

      for (let i = 0; i < newHours.length; i++) {
        const newKey = newSlotKeys[i];
        if (!oldSlotKeys.includes(newKey)) {
          tx.set(newRefs[i], {
            date: newDate,
            chairId: pass.chairId,
            hour: newHours[i],
            status: pass.status === 'confirmed' ? 'confirmed' : 'held',
            bookingId: pass.bookingId,
            expiresAt:
              pass.status === 'held'
                ? newExpiresAtTs
                : pass.expiresAtMs
                ? Timestamp.fromMillis(pass.expiresAtMs)
                : newExpiresAtTs,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(bookingRef, {
        date: newDate,
        hour: newHour,
        slotKey: newPrimarySlotKey,
        slotKeys: newSlotKeys,
        startEpochMs: newStartEpochMs,
        updatedAt: serverTimestamp(),
      });

      tx.update(passRef, {
        date: newDate,
        hour: newHour,
        slotKey: newPrimarySlotKey,
        slotKeys: newSlotKeys,
        startEpochMs: newStartEpochMs,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('was just reserved by another guest')) {
      throw error;
    }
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
 * Atomic Guest Self-Service Cancellation inside a single transaction.
 */
export async function cancelGuestBooking(pass: BookingPassRecord): Promise<BookingPassRecord> {
  const eligibility = canModifyBookingOnline(pass);
  if (!eligibility.allowed) {
    throw new Error(
      eligibility.reason === 'within_cutoff'
        ? 'Online cancellation closes 2 hours before your slot. Please call or WhatsApp our studio desk directly.'
        : eligibility.reason === 'expired'
        ? 'This 3-hour hold has already expired.'
        : 'This appointment is already closed.'
    );
  }

  const slotRefs = pass.slotKeys.map((k) => doc(db, 'slotLocks', k));
  const bookingRef = doc(db, 'bookings', pass.bookingId);
  const passRef = doc(db, 'bookingPasses', pass.passKey);

  try {
    await runTransaction(db, async (tx) => {
      const snaps = await Promise.all(slotRefs.map((ref) => tx.get(ref)));
      snaps.forEach((snap, idx) => {
        if (snap.exists()) {
          const parsed = parseSlotLockDoc(snap.id, snap.data() as Record<string, unknown>);
          if (!parsed || parsed.bookingId === pass.bookingId) {
            tx.delete(slotRefs[idx]);
          }
        }
      });

      tx.update(bookingRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      tx.update(passRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      throw new Error(
        'Unable to cancel online (you may be within 2 hours of your appointment). Please call or WhatsApp our studio desk.'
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
  try {
    await runTransaction(db, async (tx) => {
      tx.update(doc(db, 'waitlistRequests', requestId), {
        status,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `waitlistRequests/${requestId}`);
  }
}

/**
 * Owner confirms a held booking inside a transaction.
 * MUST FAIL if the slot lock is missing or was already claimed by another booking after expiry.
 */
export async function confirmBookingSlot(booking: BookingRecord): Promise<void> {
  const bookingRef = doc(db, 'bookings', booking.id);
  const passRef = booking.passKey ? doc(db, 'bookingPasses', booking.passKey) : null;
  const linkedSlotKeys = getBookingSlotKeys(booking);
  const slotRefs = linkedSlotKeys.map((sk) => doc(db, 'slotLocks', sk));

  try {
    await runTransaction(db, async (tx) => {
      const [bookingSnap, lockSnaps, passSnap] = await Promise.all([
        tx.get(bookingRef),
        Promise.all(slotRefs.map((ref) => tx.get(ref))),
        passRef ? tx.get(passRef) : Promise.resolve(null),
      ]);
      if (!bookingSnap.exists()) {
        throw new Error('Booking record no longer exists.');
      }
      const currentStatus = String(bookingSnap.data().status || '');
      if (currentStatus !== 'held') {
        throw new Error(`Booking cannot be confirmed because its status is "${currentStatus}".`);
      }

      for (const lockSnap of lockSnaps) {
        if (!lockSnap.exists()) {
          throw new Error(
            'Cannot confirm: the hold lock was already released or overtaken by another booking.'
          );
        }
        const parsed = parseSlotLockDoc(
          lockSnap.id,
          lockSnap.data() as Record<string, unknown>
        );
        if (!parsed || parsed.bookingId !== booking.id) {
          throw new Error(
            'Cannot confirm: this hold expired and the slot was already taken by another customer.'
          );
        }
      }

      lockSnaps.forEach((_, idx) => {
        tx.update(slotRefs[idx], {
          status: 'confirmed',
          updatedAt: serverTimestamp(),
        });
      });

      tx.update(bookingRef, {
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });

      if (passRef && passSnap?.exists()) {
        tx.update(passRef, {
          status: 'confirmed',
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.startsWith('Cannot confirm:') ||
        error.message.includes('Booking record') ||
        error.message.includes('Booking cannot be confirmed'))
    ) {
      throw error;
    }
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      console.error('confirmBookingSlot permission denied:', error);
      throw new Error(
        'Cannot confirm: permission denied updating this booking or slot lock. Please verify owner sign-in or deploy the latest Firestore security rules.'
      );
    }
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
  invalidateAdminBookingCache(booking.date);
  invalidateAdminSlotLocksCache(booking.date);
}

async function releaseBookingWithStatus(
  booking: BookingRecord,
  nextStatus: 'rejected' | 'cancelled'
): Promise<void> {
  const bookingRef = doc(db, 'bookings', booking.id);
  const passRef = booking.passKey ? doc(db, 'bookingPasses', booking.passKey) : null;
  const linkedSlotKeys = getBookingSlotKeys(booking);
  const slotRefs = linkedSlotKeys.map((sk) => doc(db, 'slotLocks', sk));

  try {
    await runTransaction(db, async (tx) => {
      const [lockSnaps, passSnap] = await Promise.all([
        Promise.all(slotRefs.map((ref) => tx.get(ref))),
        passRef ? tx.get(passRef) : Promise.resolve(null),
      ]);

      tx.update(bookingRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (passRef && passSnap?.exists()) {
        tx.update(passRef, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }

      // Safely release ONLY locks still belonging to this booking so newer bookings are untouched
      lockSnaps.forEach((snap, idx) => {
        if (!snap.exists()) return;
        const parsed = parseSlotLockDoc(snap.id, snap.data() as Record<string, unknown>);
        if (parsed && parsed.bookingId === booking.id) {
          tx.delete(slotRefs[idx]);
        }
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
  invalidateAdminBookingCache(booking.date);
  invalidateAdminSlotLocksCache(booking.date);
}

export async function rejectBookingSlot(booking: BookingRecord): Promise<void> {
  return releaseBookingWithStatus(booking, 'rejected');
}

export async function cancelAndReleaseBooking(booking: BookingRecord): Promise<void> {
  return releaseBookingWithStatus(booking, 'cancelled');
}

export async function completeBooking(booking: BookingRecord): Promise<void> {
  const bookingRef = doc(db, 'bookings', booking.id);
  const passRef = booking.passKey ? doc(db, 'bookingPasses', booking.passKey) : null;

  try {
    await runTransaction(db, async (tx) => {
      const passSnap = passRef ? await tx.get(passRef) : null;
      tx.update(bookingRef, {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
      if (passRef && passSnap?.exists()) {
        tx.update(passRef, {
          status: 'completed',
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
  invalidateAdminBookingCache(booking.date);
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
  invalidateAdminSlotLocksCache(date);
}

export async function batchToggleDayChairBlocks(
  date: string,
  chairId: ChairId,
  mode: 'block_open' | 'unblock_all',
  currentLocks: Record<number, SlotLockRecord>
): Promise<number> {
  const hours = getHoursForChair(chairId);
  const batch = writeBatch(db);
  const nowMs = Date.now();
  let changed = 0;

  for (const hour of hours) {
    const existing = currentLocks[hour];
    if (mode === 'block_open') {
      const hasActiveGuest = Boolean(
        existing && existing.status !== 'blocked' && !isSlotLockExpired(existing, nowMs)
      );
      if (hasActiveGuest || existing?.status === 'blocked') continue;
      const slotKey = existing?.slotKey || buildSlotKey(date, hour, chairId);
      batch.set(doc(db, 'slotLocks', slotKey), {
        date,
        chairId,
        hour,
        status: 'blocked',
        bookingId: 'studio_block',
        updatedAt: serverTimestamp(),
      });
      changed += 1;
    } else {
      if (existing?.status !== 'blocked') continue;
      const slotKey = existing.slotKey || buildSlotKey(date, hour, chairId);
      batch.delete(doc(db, 'slotLocks', slotKey));
      changed += 1;
    }
  }

  if (changed === 0) return 0;

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `slotLocks/${date}/${chairId}`);
  }
  invalidateAdminSlotLocksCache(date);
  return changed;
}
