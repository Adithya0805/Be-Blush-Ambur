import { getSupabaseClient } from './supabaseClient';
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
  calculateStrictBookingSlots,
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
  isBridalServiceSelection,
  getEligibleChairsForSelection,
  getHoursForChair,
  getMinHourForChair,
  getTodayDateString,
  HOLD_EXPIRY_HOURS,
  HOLD_EXPIRY_MS,
  isSlotInPast,
  isSlotLockBlocking,
  isSlotLockExpired,
  localizeBookingErrorMessage,
  MAX_CONSECUTIVE_SLOTS,
  MAX_ONLINE_BOOKING_MINUTES,
  normalizeIndianPhone,
  normalizeReferenceCode,
  pad2,
  PaymentTerms,
  SLOT_DURATION_MINUTES,
  validateBookingDurationMinutes,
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
  HOLD_EXPIRY_HOURS,
  HOLD_EXPIRY_MS,
  MAX_CONSECUTIVE_SLOTS,
  MAX_ONLINE_BOOKING_MINUTES,
  SLOT_DURATION_MINUTES,
  RESCHEDULE_CUTOFF_HOURS,
  RESCHEDULE_CUTOFF_MS,
  SALON_WHATSAPP_NUMBER,
  pad2,
  formatLocalDate,
  getTodayDateString,
  getHoursForChair,
  getMinHourForChair,
  isBridalServiceSelection,
  getEligibleChairsForSelection,
  localizeBookingErrorMessage,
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
  calculateStrictBookingSlots,
  validateBookingDurationMinutes,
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
  expiresAt?: string | null;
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
  createdAt?: string | null;
  updatedAt?: string | null;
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
  updatedAt?: string | null;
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
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ExpectedBookingServiceSnapshot {
  id: string;
  price: number;
  is_onwards: boolean;
  estimated_minutes: number;
}

export interface CreateSlotHoldInput {
  date: string;
  chairId?: ChairId;
  hour: number;
  slotCount?: number;
  estimatedMinutes?: number;
  serviceId: string;
  serviceIds?: string[];
  serviceName: string;
  priceLabel: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  idempotencyKey?: string;
  expectedPriceInr?: number;
  expectedDurationMinutes?: number;
  expectedServices?: ExpectedBookingServiceSnapshot[];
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
  serviceIds?: string[];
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
      ? `${formatPrettyDate(params.date)} Â· ${formatSlotRange(params.hour, params.slotCount)}${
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
    muhurtham: { en: 'Early Muhurtham (4 AM â€“ 8 AM)', ta: 'à®…à®¤à®¿à®•à®¾à®²à¯ˆ à®®à¯à®•à¯‚à®°à¯à®¤à¯à®¤à®®à¯ (4 AM â€“ 8 AM)' },
    morning: { en: 'Morning (9 AM â€“ 12 PM)', ta: 'à®•à®¾à®²à¯ˆ (9 AM â€“ 12 PM)' },
    afternoon: { en: 'Afternoon (12 PM â€“ 4 PM)', ta: 'à®®à®¤à®¿à®¯à®®à¯ (12 PM â€“ 4 PM)' },
    evening: { en: 'Evening (4 PM â€“ 9 PM)', ta: 'à®®à®¾à®²à¯ˆ (4 PM â€“ 9 PM)' },
    any: { en: 'Any Open Hour', ta: 'à®Žà®¨à¯à®¤ à®¨à¯‡à®°à®®à¯à®®à¯ à®šà®°à®¿' },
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
    `Date & Window: ${formatPrettyDate(req.date)} Â· ${formatWaitlistWindowLabel(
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
    `Reply YES to confirm your appointment (No advance fee Â· Pay at Studio).`;
  return `https://wa.me/${req.customerPhone}?text=${encodeURIComponent(text)}`;
}


function readTimestampMs(raw: unknown): number | null {
  if (!raw) return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? null : ms;
  }
  return null;
}

function parseSlotLockRow(d: Record<string, unknown>): SlotLockRecord | null {
  const hour = Number(d.time ?? d.hour);
  if (!Number.isFinite(hour)) return null;
  const chairId: ChairId = d.chair === 'bridal' || d.chairId === 'bridal' ? 'bridal' : 'salon';
  const date = String(d.date || '');
  const slotKey = String(d.slot_key || d.slotKey || buildSlotKey(date, hour, chairId));
  return {
    slotKey,
    date,
    chairId,
    hour,
    status: (d.status as SlotLockStatus) || 'held',
    bookingId: String(d.booking_id || d.bookingId || ''),
    expiresAtMs: readTimestampMs(d.expires_at ?? d.expiresAt),
  };
}

function parseBookingRow(d: Record<string, unknown>): BookingRecord {
  const chairId: ChairId = d.chair === 'bridal' || d.chairId === 'bridal' ? 'bridal' : 'salon';
  const date = String(d.date || '');
  const hour = Number(d.time ?? d.hour ?? 9);
  const slotCount = Number(d.slot_count ?? d.slotCount ?? 1);
  const slotKey = String(d.slot_key || d.slotKey || buildSlotKey(date, hour, chairId));
  const slotKeys = Array.isArray(d.slot_keys)
    ? d.slot_keys.map(String)
    : getConsecutiveSlotKeys(date, hour, slotCount, chairId);
  const startEpochMs = Number(d.start_epoch_ms ?? d.startEpochMs ?? computeSlotStartEpochMs(date, hour));
  return {
    id: String(d.id || ''),
    referenceCode: String(d.reference_code || d.referenceCode || ''),
    passKey: String(d.pass_key || d.passKey || ''),
    chairId,
    slotKey,
    slotCount,
    slotKeys,
    estimatedMinutes: Number(d.estimated_minutes ?? d.estimatedMinutes ?? 60),
    date,
    hour,
    startEpochMs,
    serviceId: String(d.service_id || d.serviceId || ''),
    serviceName: String(d.service_name || d.serviceName || ''),
    priceLabel: String(d.price_label || d.priceLabel || ''),
    customerName: String(d.customer_name || d.customerName || ''),
    customerPhone: String(d.customer_phone || d.customerPhone || ''),
    notes: String(d.notes || ''),
    status: (d.status as BookingStatus) || 'held',
    source: (d.source as BookingSource) || 'online',
    paymentTerms: 'pay_at_studio',
    expiresAtMs: readTimestampMs(d.expires_at ?? d.expiresAt),
    createdAtMs: readTimestampMs(d.created_at ?? d.createdAt) ?? startEpochMs,
    createdAt: d.created_at ? String(d.created_at) : null,
    updatedAt: d.updated_at ? String(d.updated_at) : null,
  };
}

function parseWaitlistRow(d: Record<string, unknown>): WaitlistRequestRecord {
  return {
    id: String(d.id || ''),
    date: String(d.date || ''),
    chairId: d.chair === 'bridal' || d.chairId === 'bridal' ? 'bridal' : 'salon',
    preferredWindow: (d.preferred_window as WaitlistWindow) || 'morning',
    serviceId: String(d.service_id || ''),
    serviceName: String(d.service_name || ''),
    priceLabel: String(d.price_label || ''),
    estimatedMinutes: Number(d.estimated_minutes ?? 60),
    slotCount: Number(d.slot_count ?? 1),
    customerName: String(d.customer_name || ''),
    customerPhone: String(d.customer_phone || ''),
    notes: String(d.notes || ''),
    status: (d.status as WaitlistStatus) || 'waiting',
    createdAt: d.created_at ? String(d.created_at) : null,
    updatedAt: d.updated_at ? String(d.updated_at) : null,
  };
}

function requireSupabase() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Studio booking database is currently unreachable. Please call us directly.');
  }
  return supabase;
}

export function subscribeDateSlotLocksByChair(
  date: string,
  onData: (locks: DualChairDateLocksMap) => void,
  onError?: (err: Error) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    onData(createEmptyDualChairLocks());
    if (onError) {
      onError(new Error('Booking database is unreachable. Please call us directly.'));
    }
    return () => {};
  }

  let active = true;
  const load = async () => {
    try {
      const [{ data: slotsData, error: slotsErr }, { data: blockedData, error: blockedErr }] =
        await Promise.all([
          supabase.from('booking_slots').select('*').eq('date', date),
          supabase.from('blocked_slots').select('*').eq('date', date),
        ]);
      if (!active) return;
      if (slotsErr) throw slotsErr;
      if (blockedErr) throw blockedErr;

      const grouped: DualChairDateLocksMap = createEmptyDualChairLocks();
      (slotsData ?? []).forEach((row: Record<string, unknown>) => {
        const parsed = parseSlotLockRow(row);
        if (parsed) grouped[parsed.chairId][parsed.hour] = parsed;
      });
      (blockedData ?? []).forEach((row: Record<string, unknown>) => {
        const parsed = parseSlotLockRow({ ...row, status: 'blocked' });
        if (parsed) grouped[parsed.chairId][parsed.hour] = parsed;
      });
      onData(grouped);
    } catch (err) {
      if (active && onError) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  void load();

  const channel = supabase
    .channel(`public-slots-${date}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'booking_slots', filter: `date=eq.${date}` },
      () => {
        void load();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'blocked_slots', filter: `date=eq.${date}` },
      () => {
        void load();
      }
    )
    .subscribe((status) => {
      if (!active) return;
      if (status === 'SUBSCRIBED') {
        void load();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        if (onError) onError(new Error('Live availability connection interrupted. Reconnecting...'));
      }
    });

  const onVisibility = () => {
    if (active && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void load();
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  return () => {
    active = false;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
    void supabase.removeChannel(channel);
  };
}

export function subscribeDateSlotLocks(
  date: string,
  onData: (locks: Record<number, SlotLockRecord>) => void,
  onError?: (err: Error) => void
): () => void {
  return subscribeDateSlotLocksByChair(date, (dual) => onData(dual.salon), onError);
}

export function subscribeUpcomingSlotLocks(
  dates: string[],
  onData: (locksByDate: Record<string, DualChairDateLocksMap>) => void,
  onError?: (err: Error) => void
): () => void {
  if (dates.length === 0) {
    onData({});
    return () => {};
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    onData({});
    return () => {};
  }

  let active = true;
  const load = async () => {
    try {
      const [{ data: slotsData, error: slotsErr }, { data: blockedData, error: blockedErr }] =
        await Promise.all([
          supabase.from('booking_slots').select('*').in('date', dates),
          supabase.from('blocked_slots').select('*').in('date', dates),
        ]);
      if (!active) return;
      if (slotsErr) throw slotsErr;
      if (blockedErr) throw blockedErr;

      const byDate: Record<string, DualChairDateLocksMap> = {};
      dates.forEach((d) => {
        byDate[d] = createEmptyDualChairLocks();
      });
      (slotsData ?? []).forEach((row: Record<string, unknown>) => {
        const parsed = parseSlotLockRow(row);
        if (parsed && byDate[parsed.date]) {
          byDate[parsed.date][parsed.chairId][parsed.hour] = parsed;
        }
      });
      (blockedData ?? []).forEach((row: Record<string, unknown>) => {
        const parsed = parseSlotLockRow({ ...row, status: 'blocked' });
        if (parsed && byDate[parsed.date]) {
          byDate[parsed.date][parsed.chairId][parsed.hour] = parsed;
        }
      });
      onData(byDate);
    } catch (err) {
      if (active && onError) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  void load();

  const channel = supabase
    .channel(`public-upcoming-slots-${dates[0]}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'booking_slots' },
      () => {
        void load();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'blocked_slots' },
      () => {
        void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export function subscribeBookingPass(
  passKey: string,
  onData: (pass: BookingPassRecord | null) => void,
  onError?: (err: Error) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase || !passKey) {
    onData(null);
    return () => {};
  }
  const [referenceCode, phone] = passKey.split('_');
  if (!referenceCode || !phone) {
    onData(null);
    return () => {};
  }

  let active = true;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let failureStreak = 0;
  let isTerminal = false;

  const scheduleNext = (delayMs: number) => {
    if (!active || isTerminal) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void refresh();
    }, delayMs);
  };

  const refresh = async () => {
    if (!active || isTerminal) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      scheduleNext(30_000);
      return;
    }
    try {
      const res = await lookupGuestBookingPass(referenceCode, phone, 'status');
      if (!active) return;
      failureStreak = 0;
      onData(res);
      if (!res) {
        isTerminal = true;
        return;
      }
      const expired = isSlotLockExpired(
        { status: res.status === 'held' ? 'held' : 'confirmed', expiresAtMs: res.expiresAtMs },
        Date.now()
      );
      if (
        res.status === 'confirmed' ||
        res.status === 'rejected' ||
        res.status === 'completed' ||
        res.status === 'cancelled' ||
        expired
      ) {
        isTerminal = true;
        return;
      }
      scheduleNext(15_000);
    } catch (err) {
      if (!active) return;
      failureStreak += 1;
      if (onError) onError(err instanceof Error ? err : new Error(String(err)));
      const backoffMs = Math.min(60_000, 15_000 * Math.pow(2, Math.min(2, failureStreak - 1)));
      scheduleNext(backoffMs);
    }
  };

  const onVisibility = () => {
    if (active && !isTerminal && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void refresh();
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  void refresh();

  return () => {
    active = false;
    if (timer) clearTimeout(timer);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
  };
}

export function subscribeAdminBookings(
  onData: (bookings: BookingRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    onData([]);
    return () => {};
  }

  let active = true;
  const load = async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (!active) return;
    if (error) {
      if (onError) onError(new Error(error.message));
      return;
    }
    onData((data ?? []).map((r) => parseBookingRow(r as Record<string, unknown>)));
  };

  void load();
  // Listen to booking_slots (which IS in supabase_realtime with zero PII) + bounded fallback poll
  const channel = supabase
    .channel(`admin-all-bookings-realtime-${Math.random().toString(36).slice(2, 8)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'booking_slots' }, () => {
      void load();
    })
    .subscribe((status) => {
      if (active && status === 'SUBSCRIBED') {
        void load();
      }
    });

  const pollId = setInterval(() => {
    if (active && (typeof document === 'undefined' || document.visibilityState === 'visible')) {
      void load();
    }
  }, 20_000);

  const onVisibility = () => {
    if (active && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void load();
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  return () => {
    active = false;
    clearInterval(pollId);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
    void supabase.removeChannel(channel);
  };
}

export function subscribeAdminTodayBookings(
  todayDate: string,
  onData: (bookings: BookingRecord[], meta: { fromCache: boolean }) => void,
  onError?: (err: Error) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    onData([], { fromCache: true });
    return () => {};
  }

  let active = true;
  const load = async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .or(`date.eq.${todayDate},status.eq.held`)
      .order('created_at', { ascending: false })
      .limit(200);
    if (!active) return;
    if (error) {
      if (onError) onError(new Error(error.message));
      return;
    }
    const list = (data ?? []).map((r) => parseBookingRow(r as Record<string, unknown>));
    list.sort((a, b) => {
      if (a.status === 'held' && b.status !== 'held') return -1;
      if (b.status === 'held' && a.status !== 'held') return 1;
      return (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0);
    });
    onData(list, { fromCache: false });
  };

  void load();
  const channel = supabase
    .channel(`admin-today-bookings-${todayDate}-${Math.random().toString(36).slice(2, 8)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'booking_slots' }, () => {
      void load();
    })
    .subscribe((status) => {
      if (active && status === 'SUBSCRIBED') {
        void load();
      }
    });

  const pollId = setInterval(() => {
    if (active && (typeof document === 'undefined' || document.visibilityState === 'visible')) {
      void load();
    }
  }, 20_000);

  const onVisibility = () => {
    if (active && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void load();
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  return () => {
    active = false;
    clearInterval(pollId);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
    void supabase.removeChannel(channel);
  };
}

export async function fetchAdminBookingsByDateRange(
  startDate: string,
  endDate: string,
  options?: { forceRefresh?: boolean }
): Promise<{ bookings: BookingRecord[]; fromCache: boolean; isTruncated: boolean }> {
  if (!options?.forceRefresh) {
    const cached = getCachedBookingsRange(startDate, endDate);
    if (cached) {
      return {
        bookings: cached.bookings,
        fromCache: true,
        isTruncated: cached.bookings.length >= 500,
      };
    }
  }

  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .gte('date', startDate)
    .lte('date', endDate)
    .order('date', { ascending: true })
    .limit(500);
  if (error) throw new Error(error.message);

  const list = (data ?? []).map((r) => parseBookingRow(r as Record<string, unknown>));
  setCachedBookingsRange(startDate, endDate, list);
  return { bookings: list, fromCache: false, isTruncated: list.length >= 500 };
}

export interface AdminDirectoryQueryParams {
  startDate?: string;
  endDate?: string;
  status?: BookingRecord['status'] | 'all';
  chairId?: ChairId | 'all';
  source?: BookingRecord['source'] | 'all';
  search?: string;
  page?: number;
  pageSize?: number;
  sortOrder?: 'date_asc' | 'date_desc' | 'created_desc';
}

export interface AdminDirectoryQueryResult {
  bookings: BookingRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

/**
 * Server-backed paginated directory query for AppointmentsModule.
 * Uses bounded .range() queries with exact counts so >200 records are never silently truncated.
 */
export async function fetchAdminBookingsDirectory(
  params: AdminDirectoryQueryParams
): Promise<AdminDirectoryQueryResult> {
  const supabase = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, params.pageSize ?? 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from('bookings').select('*', { count: 'exact' });

  if (params.startDate) query = query.gte('date', params.startDate);
  if (params.endDate) query = query.lte('date', params.endDate);
  if (params.status && params.status !== 'all') query = query.eq('status', params.status);
  if (params.chairId && params.chairId !== 'all') query = query.eq('chair', params.chairId);
  if (params.source && params.source !== 'all') query = query.eq('source', params.source);

  const rawSearch = (params.search ?? '').trim();
  if (rawSearch) {
    const safeTerm = rawSearch.replace(/[,()%*]/g, ' ').trim();
    const digitsOnly = rawSearch.replace(/\D/g, '').slice(-10);
    const orParts = [
      `customer_name.ilike.%${safeTerm}%`,
      `reference_code.ilike.%${safeTerm}%`,
      `service_name.ilike.%${safeTerm}%`,
      `customer_phone.ilike.%${digitsOnly || safeTerm}%`,
    ];
    query = query.or(orParts.join(','));
  }

  if (params.sortOrder === 'date_asc') {
    query = query
      .order('date', { ascending: true })
      .order('time', { ascending: true })
      .order('id', { ascending: true });
  } else if (params.sortOrder === 'date_desc') {
    query = query
      .order('date', { ascending: false })
      .order('time', { ascending: false })
      .order('id', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false }).order('id', { ascending: false });
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const bookings = (data ?? []).map((r) => parseBookingRow(r as Record<string, unknown>));
  const totalCount = typeof count === 'number' ? count : from + bookings.length;
  return {
    bookings,
    totalCount,
    page,
    pageSize,
    hasMore: from + bookings.length < totalCount,
  };
}

export async function fetchAdminBookingById(bookingId: string): Promise<BookingRecord | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? parseBookingRow(data as Record<string, unknown>) : null;
}

export async function fetchAdminSlotLocksByDateRange(
  startDate: string,
  endDate: string,
  options?: { forceRefresh?: boolean }
): Promise<{ locksByDate: Record<string, DualChairDateLocksMap>; fromCache: boolean }> {
  if (!options?.forceRefresh) {
    const cached = getCachedSlotLocksRange(startDate, endDate);
    if (cached) {
      return {
        locksByDate: cached.locksByDate as Record<string, DualChairDateLocksMap>,
        fromCache: true,
      };
    }
  }

  const supabase = requireSupabase();
  const [{ data: slotsData, error: slotsErr }, { data: blockedData, error: blockedErr }] =
    await Promise.all([
      supabase.from('booking_slots').select('*').gte('date', startDate).lte('date', endDate),
      supabase.from('blocked_slots').select('*').gte('date', startDate).lte('date', endDate),
    ]);
  if (slotsErr) throw new Error(slotsErr.message);
  if (blockedErr) throw new Error(blockedErr.message);

  const grouped: Record<string, DualChairDateLocksMap> = {};
  const ensureDate = (d: string) => {
    if (!grouped[d]) grouped[d] = createEmptyDualChairLocks();
    return grouped[d];
  };
  (slotsData ?? []).forEach((row: Record<string, unknown>) => {
    const parsed = parseSlotLockRow(row);
    if (parsed) ensureDate(parsed.date)[parsed.chairId][parsed.hour] = parsed;
  });
  (blockedData ?? []).forEach((row: Record<string, unknown>) => {
    const parsed = parseSlotLockRow({ ...row, status: 'blocked' });
    if (parsed) ensureDate(parsed.date)[parsed.chairId][parsed.hour] = parsed;
  });

  setCachedSlotLocksRange(startDate, endDate, grouped);
  return { locksByDate: grouped, fromCache: false };
}

export function subscribeAdminActiveWaitlist(
  minDate: string,
  onData: (items: WaitlistRequestRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    onData([]);
    return () => {};
  }

  let active = true;
  let inFlight = false;

  const load = async () => {
    if (!active || inFlight) return;
    inFlight = true;
    try {
      const { data, error } = await supabase
        .from('waitlist')
        .select('*')
        .eq('status', 'waiting')
        .gte('date', minDate)
        .order('created_at', { ascending: false })
        .limit(100);
      if (!active) return;
      if (error) {
        if (onError) onError(new Error(error.message));
        return;
      }
      onData((data ?? []).map((r) => parseWaitlistRow(r as Record<string, unknown>)));
    } catch (err) {
      if (active && onError) {
        onError(err instanceof Error ? err : new Error('Unable to load waitlist.'));
      }
    } finally {
      inFlight = false;
    }
  };

  void load();

  const pollId = setInterval(() => {
    if (active && (typeof document === 'undefined' || document.visibilityState === 'visible')) {
      void load();
    }
  }, 30_000);

  const onVisibility = () => {
    if (active && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void load();
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  return () => {
    active = false;
    clearInterval(pollId);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
  };
}

export function subscribeAdminWaitlist(
  onData: (items: WaitlistRequestRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  return subscribeAdminActiveWaitlist('2000-01-01', onData, onError);
}

export async function createSlotHold(input: CreateSlotHoldInput): Promise<BookingRecord> {
  requireSupabase();
  const chairId: ChairId = input.chairId || 'salon';
  const normalizedPhone = normalizeIndianPhone(input.customerPhone);
  if (!normalizedPhone) {
    throw new Error('Please enter a valid 10-digit Indian mobile / WhatsApp number.');
  }
  if (typeof input.estimatedMinutes === 'number') {
    const durationCheck = validateBookingDurationMinutes(input.estimatedMinutes);
    if (!durationCheck.valid) {
      throw new Error(durationCheck.messageEn);
    }
  }
  const slotCount =
    input.slotCount ??
    (typeof input.estimatedMinutes === 'number'
      ? calculateStrictBookingSlots(input.estimatedMinutes)
      : 1);

  const idempotencyKey =
    input.idempotencyKey && /^[a-zA-Z0-9_-]{8,128}$/.test(input.idempotencyKey)
      ? input.idempotencyKey
      : typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `bkidem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  const requestBody: Record<string, unknown> = {
    p_date: input.date,
    p_time: input.hour,
    p_chair: chairId,
    p_slot_count: slotCount,
    p_service_id: input.serviceId,
    p_service_ids: input.serviceIds && input.serviceIds.length > 0 ? input.serviceIds : null,
    p_customer_name: input.customerName.trim(),
    p_customer_phone: normalizedPhone,
    p_notes: input.notes.trim(),
    p_idempotency_key: idempotencyKey,
  };
  if (
    typeof input.expectedPriceInr === 'number' &&
    typeof input.expectedDurationMinutes === 'number' &&
    Array.isArray(input.expectedServices) &&
    input.expectedServices.length > 0
  ) {
    requestBody.p_expected_price_inr = input.expectedPriceInr;
    requestBody.p_expected_duration_minutes = input.expectedDurationMinutes;
    requestBody.p_expected_services = input.expectedServices;
  }

  const resp = await fetch('/api/book-slot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });
  const json = (await resp.json()) as { data?: Record<string, unknown>; error?: string };
  if (!resp.ok || json.error) {
    throw new Error(json.error || 'Unable to create booking.');
  }
  return parseBookingRow((json.data ?? {}) as Record<string, unknown>);
}

export async function createAdminWalkInBooking(
  input: CreateAdminWalkInInput
): Promise<BookingRecord> {
  const supabase = requireSupabase();
  const chairId: ChairId = input.chairId || 'salon';
  const normalizedPhone = normalizeIndianPhone(input.customerPhone);
  if (!normalizedPhone) {
    throw new Error('Please enter a valid 10-digit Indian mobile / WhatsApp number.');
  }
  const slotCount = input.slotCount ?? calculateRequiredSlots(input.estimatedMinutes ?? 60);
  const { data, error } = await supabase.rpc('admin_create_walkin_booking', {
    p_date: input.date,
    p_time: input.hour,
    p_chair: chairId,
    p_slot_count: slotCount,
    p_service_id: input.serviceId,
    p_service_name: input.serviceName.trim(),
    p_price_label: input.priceLabel.trim(),
    p_estimated_minutes: Math.max(15, Number(input.estimatedMinutes) || slotCount * 60),
    p_customer_name: input.customerName.trim(),
    p_customer_phone: normalizedPhone,
    p_notes: input.notes.trim(),
    p_source: input.source || 'walkin',
    p_waitlist_id: input.waitlistRequestId || null,
  });
  if (error) throw new Error(error.message);

  invalidateAdminBookingCache(input.date);
  invalidateAdminSlotLocksCache(input.date);
  return parseBookingRow((data ?? {}) as Record<string, unknown>);
}

export async function lookupGuestBookingPass(
  referenceCodeInput: string,
  phoneInput: string,
  actionMode: 'lookup' | 'status' = 'lookup'
): Promise<BookingPassRecord | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const ref = normalizeReferenceCode(referenceCodeInput);
  const phone = normalizeIndianPhone(phoneInput);
  if (!ref || !phone) return null;

  const resp = await fetch('/api/booking-pass', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: actionMode,
      p_reference: ref,
      p_phone: phone,
    }),
  });
  if (resp.status === 404) return null;
  const json = (await resp.json()) as { data?: Record<string, unknown> | null; error?: string };
  if (!resp.ok || json.error) {
    throw new Error(json.error || 'Unable to look up booking pass.');
  }
  const data = json.data;
  if (!data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  const b = parseBookingRow(row as Record<string, unknown>);
  return {
    passKey: buildBookingPassKey(b.referenceCode, phone),
    bookingId: b.id,
    referenceCode: b.referenceCode,
    chairId: b.chairId,
    date: b.date,
    hour: b.hour,
    slotKey: b.slotKey,
    slotCount: b.slotCount,
    slotKeys: b.slotKeys,
    estimatedMinutes: b.estimatedMinutes,
    startEpochMs: b.startEpochMs,
    serviceName: b.serviceName,
    priceLabel: b.priceLabel,
    customerName: b.customerName,
    notes: b.notes,
    status: b.status,
    paymentTerms: 'pay_at_studio',
    expiresAtMs: b.expiresAtMs ?? null,
    updatedAt: b.updatedAt ?? null,
  };
}

export async function rescheduleGuestBooking(
  pass: BookingPassRecord,
  newDate: string,
  newHour: number
): Promise<BookingPassRecord> {
  requireSupabase();
  if (!canModifyBookingOnline(pass)) {
    throw new Error('Online rescheduling closes 2 hours before the appointment.');
  }
  const phone = pass.passKey.split('_')[1] || '';
  const resp = await fetch('/api/booking-pass', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'reschedule',
      p_reference: pass.referenceCode,
      p_phone: phone,
      p_new_date: newDate,
      p_new_time: newHour,
    }),
  });
  const json = (await resp.json()) as { data?: Record<string, unknown>; error?: string };
  if (!resp.ok || json.error) {
    throw new Error(json.error || 'Unable to reschedule booking.');
  }
  const row = Array.isArray(json.data) ? json.data[0] : json.data;
  const b = parseBookingRow((row ?? {}) as Record<string, unknown>);
  return {
    ...pass,
    date: b.date,
    hour: b.hour,
    slotKey: b.slotKey,
    slotKeys: b.slotKeys,
    startEpochMs: b.startEpochMs,
    status: b.status,
    expiresAtMs: b.expiresAtMs ?? null,
  };
}

export async function cancelGuestBooking(pass: BookingPassRecord): Promise<BookingPassRecord> {
  requireSupabase();
  if (!canModifyBookingOnline(pass)) {
    throw new Error('Online cancellation closes 2 hours before the appointment.');
  }
  const phone = pass.passKey.split('_')[1] || '';
  const resp = await fetch('/api/booking-pass', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'cancel',
      p_reference: pass.referenceCode,
      p_phone: phone,
    }),
  });
  const json = (await resp.json()) as { data?: unknown; error?: string };
  if (!resp.ok || json.error) {
    throw new Error(json.error || 'Unable to cancel booking.');
  }
  return {
    ...pass,
    status: 'cancelled',
    expiresAtMs: null,
  };
}

export async function createWaitlistRequest(
  input: CreateWaitlistInput
): Promise<WaitlistRequestRecord> {
  const supabase = requireSupabase();
  const normalizedPhone = normalizeIndianPhone(input.customerPhone);
  if (!normalizedPhone) {
    throw new Error('Please enter a valid 10-digit Indian mobile / WhatsApp number.');
  }
  const { data: id, error } = await supabase.rpc('create_waitlist_request', {
    p_date: input.date,
    p_chair: input.chairId,
    p_preferred_window: input.preferredWindow,
    p_service_id: input.serviceId,
    p_customer_name: input.customerName.trim(),
    p_customer_phone: normalizedPhone,
    p_notes: input.notes.trim(),
    p_service_ids: input.serviceIds && input.serviceIds.length > 0 ? input.serviceIds : null,
    p_service_name: input.serviceName,
    p_price_label: input.priceLabel,
    p_estimated_minutes: input.estimatedMinutes,
    p_slot_count: input.slotCount,
  });
  if (error) throw new Error(error.message);
  return {
    id: String(id || ''),
    date: input.date,
    chairId: input.chairId,
    preferredWindow: input.preferredWindow,
    serviceId: input.serviceId,
    serviceName: input.serviceName,
    priceLabel: input.priceLabel,
    estimatedMinutes: input.estimatedMinutes,
    slotCount: input.slotCount,
    customerName: input.customerName.trim(),
    customerPhone: normalizedPhone,
    notes: input.notes.trim(),
    status: 'waiting',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function updateWaitlistStatus(
  requestId: string,
  status: WaitlistStatus
): Promise<void> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('waitlist')
    .update({ status })
    .eq('id', requestId)
    .select('id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error('Waitlist update failed: 0 rows updated (check admin permissions).');
  }
}

export async function confirmBookingSlot(booking: BookingRecord): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('admin_confirm_booking', {
    p_booking_id: booking.id,
  });
  if (error) throw new Error(error.message);

  invalidateAdminBookingCache(booking.date);
  invalidateAdminSlotLocksCache(booking.date);
}

export async function rejectBookingSlot(booking: BookingRecord): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('admin_reject_booking', {
    p_booking_id: booking.id,
  });
  if (error) throw new Error(error.message);

  invalidateAdminBookingCache(booking.date);
  invalidateAdminSlotLocksCache(booking.date);
}

export async function cancelAndReleaseBooking(booking: BookingRecord): Promise<void> {
  const supabase = requireSupabase();
  const { error: slotDelErr } = await supabase
    .from('booking_slots')
    .delete()
    .eq('booking_id', booking.id);
  if (slotDelErr) throw new Error(slotDelErr.message);

  const { data, error } = await supabase
    .from('bookings')
    .update({ status: 'cancelled', expires_at: null })
    .eq('id', booking.id)
    .select('id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error('Cancel failed: 0 booking rows updated (verify admin access).');
  }
  invalidateAdminBookingCache(booking.date);
  invalidateAdminSlotLocksCache(booking.date);
}

export async function completeBooking(booking: BookingRecord): Promise<void> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('bookings')
    .update({ status: 'completed' })
    .eq('id', booking.id)
    .select('id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error('Complete failed: 0 booking rows updated (verify admin access).');
  }
  invalidateAdminBookingCache(booking.date);
}

export async function toggleStudioHourBlock(
  date: string,
  hour: number,
  currentlyBlocked: boolean,
  chairId: ChairId = 'salon',
  _existingSlotKey?: string
): Promise<void> {
  const supabase = requireSupabase();
  if (currentlyBlocked) {
    const { error } = await supabase
      .from('blocked_slots')
      .delete()
      .eq('date', date)
      .eq('chair', chairId)
      .eq('time', hour);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from('blocked_slots')
      .upsert(
        { date, chair: chairId, time: hour, reason: 'Blocked by studio' },
        { onConflict: 'date,time,chair' }
      );
    if (error) throw new Error(error.message);
  }
  invalidateAdminSlotLocksCache(date);
}

export async function batchToggleDayChairBlocks(
  date: string,
  chairId: ChairId,
  mode: 'block_open' | 'unblock_all',
  locks: Record<number, SlotLockRecord>
): Promise<number> {
  const hours = getHoursForChair(chairId);
  const supabase = requireSupabase();
  if (mode === 'block_open') {
    const openHours = hours.filter((hr) => {
      const existing = locks[hr];
      return !existing || (existing.status === 'held' && isSlotLockExpired(existing));
    });
    if (openHours.length === 0) return 0;
    const rows = openHours.map((hr) => ({
      date,
      chair: chairId,
      time: hr,
      reason: 'Blocked by studio',
    }));
    const { error } = await supabase
      .from('blocked_slots')
      .upsert(rows, { onConflict: 'date,time,chair' });
    if (error) throw new Error(error.message);
    invalidateAdminSlotLocksCache(date);
    return openHours.length;
  } else {
    const blockedHours = hours.filter((hr) => locks[hr]?.status === 'blocked');
    if (blockedHours.length === 0) return 0;
    const { error } = await supabase
      .from('blocked_slots')
      .delete()
      .eq('date', date)
      .eq('chair', chairId)
      .in('time', blockedHours);
    if (error) throw new Error(error.message);
    invalidateAdminSlotLocksCache(date);
    return blockedHours.length;
  }
}

export const ATOMIC_ADMIN_RESCHEDULE_RPC = 'admin_reschedule_booking';

/**
 * Atomic administrator rescheduling remains disabled by default until
 * migration 015 is approved, deployed, and verified in staging/production.
 */
export function isLiveAdminRescheduleEnabled(): boolean {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return env?.VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE === 'true';
}

export interface AtomicRescheduleResult {
  id: string;
  date: string;
  time: number;
  chair: ChairId;
  slot_count?: number;
  slot_keys?: string[];
  estimated_minutes?: number;
  price_inr?: number;
  service_name?: string;
  status?: string;
}

export type RescheduleErrorKind =
  | 'disabled'
  | 'unauthorized'
  | 'occupied'
  | 'blocked'
  | 'holiday'
  | 'out_of_hours'
  | 'past'
  | 'ineligible_status'
  | 'resource_mismatch'
  | 'not_found'
  | 'unknown';

export interface RescheduleErrorClassification {
  kind: RescheduleErrorKind;
  uncertain: boolean;
}

export function classifyRescheduleError(error: unknown): RescheduleErrorClassification {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toUpperCase()
      : '';
  const msg = (
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : String(error ?? '')
  ).toLowerCase();

  if (msg.includes('disabled until migration 015')) return { kind: 'disabled', uncertain: false };
  if (code === '42501' || msg.includes('administrator access') || msg.includes('authentication required')) {
    return { kind: 'unauthorized', uncertain: false };
  }
  if (code === 'P0002' || msg.includes('booking not found')) {
    return { kind: 'not_found', uncertain: false };
  }
  if (msg.includes('already reserved') || msg.includes('just reserved')) {
    return { kind: 'occupied', uncertain: false };
  }
  if (msg.includes('blocked by the studio') || msg.includes('hour is blocked')) {
    return { kind: 'blocked', uncertain: false };
  }
  if (msg.includes('holiday')) return { kind: 'holiday', uncertain: false };
  if (msg.includes('outside studio operating hours')) return { kind: 'out_of_hours', uncertain: false };
  if (msg.includes('past time slot')) return { kind: 'past', uncertain: false };
  if (msg.includes('only held or confirmed') || msg.includes('expired hold')) {
    return { kind: 'ineligible_status', uncertain: false };
  }
  if (msg.includes('bridal suite') || msg.includes('salon chair') || msg.includes('invalid target chair')) {
    return { kind: 'resource_mismatch', uncertain: false };
  }
  return { kind: 'unknown', uncertain: true };
}

export function isUncertainRescheduleError(error: unknown): boolean {
  return classifyRescheduleError(error).uncertain;
}

/**
 * Invokes the atomic PostgreSQL `admin_reschedule_booking` RPC behind the
 * disabled-by-default release gate. Never falls back to unsafe client-side
 * delete-then-insert slot mutations.
 */
export async function rescheduleAdminBookingAtomic(
  booking: BookingRecord,
  newDate: string,
  newHour: number,
  newChair?: ChairId
): Promise<AtomicRescheduleResult> {
  if (!isLiveAdminRescheduleEnabled()) {
    throw new Error('Atomic administrator rescheduling is disabled until migration 015 is deployed and verified.');
  }
  const targetChair = newChair ?? booking.chairId;
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc(ATOMIC_ADMIN_RESCHEDULE_RPC, {
    p_booking_id: booking.id,
    p_new_date: newDate,
    p_new_time: newHour,
    p_new_chair: targetChair,
  });
  if (error) {
    const wrapped = new Error(error.message) as Error & { code?: string };
    if (error.code) wrapped.code = error.code;
    throw wrapped;
  }

  const row = (data ?? null) as AtomicRescheduleResult | null;
  if (
    !row ||
    row.id !== booking.id ||
    row.date !== newDate ||
    Number(row.time) !== newHour ||
    row.chair !== targetChair
  ) {
    throw new Error('Reschedule response could not be verified against the requested slot.');
  }

  invalidateAdminBookingCache(booking.date);
  invalidateAdminBookingCache(newDate);
  invalidateAdminSlotLocksCache(booking.date);
  invalidateAdminSlotLocksCache(newDate);
  return row;
}

export type RescheduleReconciliationOutcome =
  | { status: 'committed'; booking: BookingRecord }
  | { status: 'unchanged'; booking: BookingRecord }
  | { status: 'mismatch'; booking: BookingRecord | null }
  | { status: 'read-failed' };

export interface PendingAdminReschedule {
  epoch: number;
  booking: BookingRecord;
  targetDate: string;
  targetHour: number;
  targetChair: ChairId;
}

const pendingAdminReschedules = new Map<string, PendingAdminReschedule>();

export function savePendingAdminReschedule(
  pending: PendingAdminReschedule,
  activeEpoch: number
): boolean {
  if (pending.epoch !== activeEpoch) return false;
  pendingAdminReschedules.set(pending.booking.id, {
    ...pending,
    booking: { ...pending.booking, slotKeys: [...(pending.booking.slotKeys ?? [])] },
  });
  return true;
}

export function readPendingAdminReschedule(
  bookingId: string,
  activeEpoch: number
): PendingAdminReschedule | null {
  const entry = pendingAdminReschedules.get(bookingId);
  if (!entry) return null;
  if (entry.epoch !== activeEpoch) {
    pendingAdminReschedules.delete(bookingId);
    return null;
  }
  return entry;
}

export function clearPendingAdminReschedule(bookingId: string, activeEpoch: number): void {
  const entry = pendingAdminReschedules.get(bookingId);
  if (entry && entry.epoch === activeEpoch) {
    pendingAdminReschedules.delete(bookingId);
  }
}

export function clearAllPendingAdminReschedules(): void {
  pendingAdminReschedules.clear();
}

/**
 * Pure reconciliation evaluator verifying both booking coordinates and ALL
 * consecutive original/target slot locks.
 * - `committed`: booking is at target AND owns all consecutive target slots
 *   with zero stale non-overlapping original slots.
 * - `unchanged`: booking is at original AND owns all consecutive original slots
 *   with zero unexpected non-overlapping target slots.
 * - `mismatch`: any partial, missing, or unexpected slot/booking state.
 */
export function evaluateRescheduleReconciliation(
  originalBooking: BookingRecord,
  targetDate: string,
  targetHour: number,
  targetChair: ChairId,
  freshBooking: BookingRecord | null,
  locksByDate: Record<string, DualChairDateLocksMap>
): RescheduleReconciliationOutcome {
  if (!freshBooking) return { status: 'mismatch', booking: null };

  const slotCount = getBookingSlotCount(originalBooking);
  const targetHours = getConsecutiveHours(targetHour, slotCount);
  const origHours = getConsecutiveHours(originalBooking.hour, slotCount);
  const targetLocks = locksByDate[targetDate]?.[targetChair] ?? {};
  const origLocks = locksByDate[originalBooking.date]?.[originalBooking.chairId] ?? {};

  const allTargetOwned = targetHours.every(
    (hr) => targetLocks[hr]?.bookingId === originalBooking.id
  );
  const allOrigOwned = origHours.every(
    (hr) => origLocks[hr]?.bookingId === originalBooking.id
  );

  const staleOrigExists = origHours.some((hr) => {
    const isAlsoTarget =
      originalBooking.date === targetDate &&
      originalBooking.chairId === targetChair &&
      targetHours.includes(hr);
    return !isAlsoTarget && origLocks[hr]?.bookingId === originalBooking.id;
  });

  const unexpectedTargetExists = targetHours.some((hr) => {
    const isAlsoOrig =
      originalBooking.date === targetDate &&
      originalBooking.chairId === targetChair &&
      origHours.includes(hr);
    return !isAlsoOrig && targetLocks[hr]?.bookingId === originalBooking.id;
  });

  const movedToTarget =
    freshBooking.date === targetDate &&
    freshBooking.hour === targetHour &&
    freshBooking.chairId === targetChair;

  if (movedToTarget) {
    if (allTargetOwned && !staleOrigExists) {
      return { status: 'committed', booking: freshBooking };
    }
    return { status: 'mismatch', booking: freshBooking };
  }

  const stillAtOriginal =
    freshBooking.date === originalBooking.date &&
    freshBooking.hour === originalBooking.hour &&
    freshBooking.chairId === originalBooking.chairId;

  if (stillAtOriginal && allOrigOwned && !unexpectedTargetExists) {
    return { status: 'unchanged', booking: freshBooking };
  }

  return { status: 'mismatch', booking: freshBooking };
}

/**
 * Reconciles an uncertain reschedule outcome by reading the authoritative
 * booking record and target/original slot locks directly from the database.
 */
export async function reconcileAdminReschedule(
  originalBooking: BookingRecord,
  targetDate: string,
  targetHour: number,
  targetChair: ChairId = originalBooking.chairId
): Promise<RescheduleReconciliationOutcome> {
  try {
    const startDate = originalBooking.date < targetDate ? originalBooking.date : targetDate;
    const endDate = originalBooking.date > targetDate ? originalBooking.date : targetDate;

    const [freshBooking, locksRes] = await Promise.all([
      fetchAdminBookingById(originalBooking.id),
      fetchAdminSlotLocksByDateRange(startDate, endDate, { forceRefresh: true }),
    ]);

    const outcome = evaluateRescheduleReconciliation(
      originalBooking,
      targetDate,
      targetHour,
      targetChair,
      freshBooking,
      locksRes.locksByDate
    );

    if (outcome.status === 'committed') {
      invalidateAdminBookingCache(originalBooking.date);
      invalidateAdminBookingCache(targetDate);
      invalidateAdminSlotLocksCache(originalBooking.date);
      invalidateAdminSlotLocksCache(targetDate);
    }

    return outcome;
  } catch {
    return { status: 'read-failed' };
  }
}

export async function rescheduleAdminBooking(
  booking: BookingRecord,
  newDate: string,
  newHour: number
): Promise<void> {
  const supabase = requireSupabase();
  const slotCount = getBookingSlotCount(booking);
  const oldHours = getConsecutiveHours(booking.hour, slotCount);
  const oldSlotKeys = getConsecutiveSlotKeys(booking.date, booking.hour, slotCount, booking.chairId);
  const oldExpiresAt =
    booking.status === 'held' && typeof booking.expiresAtMs === 'number'
      ? new Date(booking.expiresAtMs).toISOString()
      : null;

  const hours = getConsecutiveHours(newHour, slotCount);
  const newSlotKeys = getConsecutiveSlotKeys(newDate, newHour, slotCount, booking.chairId);
  const newStartEpochMs = computeSlotStartEpochMs(newDate, newHour);
  const slotStatus = booking.status === 'confirmed' ? 'confirmed' : 'held';
  const newExpiresAt = slotStatus === 'held' ? new Date(computeHoldExpiryMs()).toISOString() : null;

  await supabase.from('booking_slots').delete().eq('booking_id', booking.id);

  const slotRows = hours.map((hr, idx) => ({
    date: newDate,
    time: hr,
    chair: booking.chairId,
    slot_key: newSlotKeys[idx],
    status: slotStatus,
    booking_id: booking.id,
    expires_at: newExpiresAt,
  }));
  const { error: slotsErr } = await supabase.from('booking_slots').insert(slotRows);
  if (slotsErr) {
    // Best-effort rollback of previous slots if target slot insert failed
    const restoreRows = oldHours.map((hr, idx) => ({
      date: booking.date,
      time: hr,
      chair: booking.chairId,
      slot_key: oldSlotKeys[idx],
      status: slotStatus,
      booking_id: booking.id,
      expires_at: oldExpiresAt,
    }));
    await supabase.from('booking_slots').insert(restoreRows);
    throw new Error(slotsErr.message);
  }

  const { data: bookingRows, error: bookingErr } = await supabase
    .from('bookings')
    .update({
      date: newDate,
      time: newHour,
      slot_key: newSlotKeys[0],
      slot_keys: newSlotKeys,
      start_epoch_ms: newStartEpochMs,
      expires_at: newExpiresAt,
    })
    .eq('id', booking.id)
    .select('id');
  if (bookingErr) throw new Error(bookingErr.message);
  if (!bookingRows || bookingRows.length === 0) {
    throw new Error('Reschedule failed: 0 booking rows updated (verify admin access).');
  }

  invalidateAdminBookingCache(booking.date);
  invalidateAdminBookingCache(newDate);
  invalidateAdminSlotLocksCache(booking.date);
  invalidateAdminSlotLocksCache(newDate);
}
