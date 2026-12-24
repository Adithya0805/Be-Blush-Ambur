export const MUHURTHAM_HOURS = [4, 5, 6, 7, 8] as const;
export const SALON_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const;
export const BRIDAL_HOURS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const;
export const STUDIO_HOURS = SALON_HOURS;

export const CLOSING_HOUR = 21; // 9:00 PM
export const SLOT_DURATION_MINUTES = 60;
export const MAX_CONSECUTIVE_SLOTS = 6;
export const MAX_ONLINE_BOOKING_MINUTES = MAX_CONSECUTIVE_SLOTS * SLOT_DURATION_MINUTES; // 360 min
export const HOLD_EXPIRY_HOURS = 3;
export const HOLD_EXPIRY_MS = HOLD_EXPIRY_HOURS * 60 * 60 * 1000;
export const RESCHEDULE_CUTOFF_HOURS = 2;
export const RESCHEDULE_CUTOFF_MS = RESCHEDULE_CUTOFF_HOURS * 60 * 60 * 1000;
export const SALON_WHATSAPP_NUMBER = '918825438080';
export const IST_OFFSET_MINUTES = 330; // +05:30 India Standard Time

export type ChairId = 'salon' | 'bridal';
export type SlotLockStatus = 'held' | 'confirmed' | 'blocked';
export type BookingStatus = 'held' | 'confirmed' | 'rejected' | 'completed' | 'cancelled';
export type BookingSource = 'online' | 'walkin' | 'phone' | 'whatsapp' | 'waitlist';
export type PaymentTerms = 'pay_at_studio';
export type WaitlistWindow = 'muhurtham' | 'morning' | 'afternoon' | 'evening' | 'any';
export type WaitlistStatus = 'waiting' | 'contacted' | 'booked' | 'dismissed';

export interface PureSlotLock {
  slotKey: string;
  date: string;
  chairId: ChairId;
  hour: number;
  status: SlotLockStatus;
  bookingId: string;
  expiresAtMs?: number | null;
}

export type PureDualChairLocks = Record<ChairId, Record<number, PureSlotLock>>;

export type SlotBlockAvailability =
  | { available: true; hours: number[] }
  | {
      available: false;
      reason: 'past' | 'locked' | 'exceeds_closing' | 'blocked_ahead';
      blockingHour?: number;
    };

export function pad2(num: number): string {
  return num < 10 ? `0${num}` : `${num}`;
}

const KOLKATA_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatLocalDate(d: Date): string {
  return KOLKATA_DATE_FORMATTER.format(d);
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

export function isBridalServiceSelection(serviceId: string, serviceName = ''): boolean {
  const hay = `${serviceId} ${serviceName}`.toLowerCase();
  if (hay.includes('pre-bridal') || hay.includes('pre bridal')) {
    return false;
  }
  if (serviceId.toLowerCase().startsWith('mk-')) {
    return true;
  }
  return (
    hay.includes('bridal') ||
    hay.includes('muhurtham') ||
    hay.includes('reception') ||
    hay.includes('saree') ||
    hay.includes('party') ||
    hay.includes('event') ||
    hay.includes('airbrush')
  );
}

export function getEligibleChairsForSelection(isBridalSelection: boolean): ChairId[] {
  return isBridalSelection ? ['bridal'] : ['salon'];
}

export function localizeBookingErrorMessage(rawMessage: string, lang: 'en' | 'ta'): string {
  if (lang !== 'ta') return rawMessage;
  const msg = rawMessage || '';
  if (msg.includes('Maximum 2 active holds')) {
    return 'ஒரு மொபைல் எண்ணுக்கு அதிகபட்சம் 2 தற்காலிக முன்பதிவுகள் மட்டுமே அனுமதிக்கப்படும்.';
  }
  if (msg.includes('That time slot was just reserved') || msg.includes('already taken')) {
    return 'நீங்கள் தேர்ந்தெடுத்த நேரம் இப்போது வேறொருவரால் முன்பதிவு செய்யப்பட்டது. தயவுசெய்து வேறு நேரத்தைத் தேர்ந்தெடுக்கவும்.';
  }
  if (msg.includes('Selected service is unknown or unpublished')) {
    return 'தேர்ந்தெடுத்த சேவை தற்போது கிடைக்கவில்லை. தயவுசெய்து வேறு சேவையைத் தேர்ந்தெடுக்கவும்.';
  }
  if (msg.includes('Online bookings are limited to 360 minutes')) {
    return 'ஆன்லைன் முன்பதிவு அதிகபட்சம் 360 நிமிடங்கள் (6 மணி நேரம்) மட்டுமே.';
  }
  if (msg.includes('Studio is closed on this date')) {
    return 'இந்தத் தேதியில் ஸ்டுடியோ விடுமுறை. தயவுசெய்து வேறு தேதியைத் தேர்ந்தெடுக்கவும்.';
  }
  if (msg.includes('Cannot book a time slot in the past')) {
    return 'கடந்த நேரத்தைத் தேர்ந்தெடுக்க முடியாது. எதிர்கால நேரத்தைத் தேர்ந்தெடுக்கவும்.';
  }
  if (msg.includes('One of the selected hours is blocked')) {
    return 'தேர்ந்தெடுத்த நேரங்களில் ஒன்று ஸ்டுடியோவால் தடுக்கப்பட்டுள்ளது.';
  }
  if (msg.includes('Too many booking attempts') || msg.includes('temporarily busy')) {
    return 'அதிக முயற்சிகள் காரணமாக சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.';
  }
  if (msg.includes('This temporary hold has expired') || msg.includes('already expired')) {
    return 'இந்த தற்காலிக முன்பதிவு காலாவதியாகிவிட்டது. தயவுசெய்து புதிய முன்பதிவு செய்யவும்.';
  }
  if (msg.includes('Bridal and special-event services require')) {
    return 'மணப்பெண் சேவைகளுக்கு பிரைடல் சூட் மட்டுமே அனுமதிக்கப்படும்.';
  }
  return rawMessage;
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

export function createEmptyDualChairLocks(): PureDualChairLocks {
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

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return '';
}

export function computeSlotStartEpochMs(dateStr: string, hour: number): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return Date.now();
  const parsed = Date.parse(`${dateStr}T${pad2(hour)}:00:00+05:30`);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export function computeHoldExpiryMs(nowMs: number = Date.now()): number {
  return nowMs + HOLD_EXPIRY_MS;
}

export function isSlotLockExpired(
  lock: Pick<PureSlotLock, 'status' | 'expiresAtMs'> | undefined | null,
  nowMs: number = Date.now()
): boolean {
  if (!lock) return false;
  if (lock.status !== 'held') return false;
  if (typeof lock.expiresAtMs !== 'number' || !Number.isFinite(lock.expiresAtMs)) {
    return false;
  }
  return lock.expiresAtMs <= nowMs;
}

export function isSlotLockBlocking(
  lock: Pick<PureSlotLock, 'status' | 'expiresAtMs' | 'bookingId'> | undefined | null,
  nowMs: number = Date.now(),
  ignoreBookingId?: string
): boolean {
  if (!lock) return false;
  if (ignoreBookingId && lock.bookingId === ignoreBookingId) return false;
  return !isSlotLockExpired(lock, nowMs);
}

export type DurationValidationResult =
  | {
      valid: true;
      totalMinutes: number;
      slotCount: number;
    }
  | {
      valid: false;
      reason: 'invalid_duration' | 'exceeds_max_duration';
      totalMinutes: number;
      slotCount: number;
      maxMinutes: number;
      messageEn: string;
      messageTa: string;
    };

export function validateBookingDurationMinutes(
  estimatedMinutes: number
): DurationValidationResult {
  if (!Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) {
    return {
      valid: false,
      reason: 'invalid_duration',
      totalMinutes: 0,
      slotCount: 0,
      maxMinutes: MAX_ONLINE_BOOKING_MINUTES,
      messageEn: 'Please select at least one valid service before booking.',
      messageTa: 'முன்பதிவு செய்ய குறைந்தபட்சம் ஒரு சரியான சேவையைத் தேர்ந்தெடுக்கவும்.',
    };
  }
  const roundedMinutes = Math.ceil(estimatedMinutes);
  const slotCount = Math.ceil(roundedMinutes / SLOT_DURATION_MINUTES);
  if (roundedMinutes > MAX_ONLINE_BOOKING_MINUTES) {
    const hrs = Math.floor(roundedMinutes / 60);
    const mins = roundedMinutes % 60;
    const durEn = mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
    return {
      valid: false,
      reason: 'exceeds_max_duration',
      totalMinutes: roundedMinutes,
      slotCount,
      maxMinutes: MAX_ONLINE_BOOKING_MINUTES,
      messageEn: `Selected services total ${durEn} (${roundedMinutes} min), which exceeds the 6-hour (360 min) online booking limit. Please split into two appointments or message us on WhatsApp.`,
      messageTa: `தேர்ந்தெடுத்த சேவைகளின் மொத்த நேரம் (${roundedMinutes} நிமிடம்) 6 மணி நேர (360 நிமிடம்) ஆன்லைன் முன்பதிவு வரம்பை விட அதிகம். தயவுசெய்து இரண்டு முன்பதிவுகளாகப் பிரிக்கவும் அல்லது வாட்ஸ்அப்பில் தொடர்பு கொள்ளவும்.`,
    };
  }
  return {
    valid: true,
    totalMinutes: roundedMinutes,
    slotCount,
  };
}

export function calculateStrictBookingSlots(estimatedMinutes: number): number {
  const res = validateBookingDurationMinutes(estimatedMinutes);
  if (!res.valid) {
    throw new Error(res.messageEn);
  }
  return res.slotCount;
}

export function calculateRequiredSlots(estimatedMinutes: number): number {
  if (!Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) return 1;
  return Math.max(1, Math.ceil(estimatedMinutes / SLOT_DURATION_MINUTES));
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

export function formatPrettyDate(dateStr: string, lang: 'en' | 'ta' = 'en'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isSlotInPast(
  dateStr: string,
  hour: number,
  nowMs: number = Date.now()
): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  const slotStart = new Date(y, m - 1, d, hour, 0, 0);
  return slotStart.getTime() <= nowMs;
}

export function evaluateConsecutiveStartHourPure(
  dateStr: string,
  startHour: number,
  requiredSlots: number,
  slotLocks: Record<number, PureSlotLock>,
  chairId: ChairId = 'salon',
  ignoreBookingId?: string,
  nowMs: number = Date.now()
): SlotBlockAvailability {
  const minHour = getMinHourForChair(chairId);
  if (startHour < minHour) {
    return { available: false, reason: 'locked', blockingHour: startHour };
  }
  if (isSlotInPast(dateStr, startHour, nowMs)) {
    return { available: false, reason: 'past' };
  }
  const startLock = slotLocks[startHour];
  if (isSlotLockBlocking(startLock, nowMs, ignoreBookingId)) {
    return { available: false, reason: 'locked', blockingHour: startHour };
  }
  const safeSlots = Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, Math.floor(requiredSlots)));
  const hours = getConsecutiveHours(startHour, safeSlots);
  if (startHour + safeSlots > CLOSING_HOUR) {
    return { available: false, reason: 'exceeds_closing' };
  }
  for (let i = 1; i < hours.length; i++) {
    const hr = hours[i];
    if (isSlotInPast(dateStr, hr, nowMs)) {
      return { available: false, reason: 'past', blockingHour: hr };
    }
    const lock = slotLocks[hr];
    if (isSlotLockBlocking(lock, nowMs, ignoreBookingId)) {
      return { available: false, reason: 'blocked_ahead', blockingHour: hr };
    }
  }
  return { available: true, hours };
}

export interface CustomerStatusPresentation {
  label: string;
  headline: string;
  detail: string;
  tone: 'held' | 'expired' | 'confirmed' | 'rejected' | 'completed' | 'cancelled';
}

export function getCustomerBookingStatusInfo(
  status: BookingStatus,
  lang: 'en' | 'ta' = 'en',
  isExpiredHold = false
): CustomerStatusPresentation {
  if (status === 'held') {
    if (isExpiredHold) {
      return lang === 'ta'
        ? {
            label: 'கோரிக்கை நேரம் முடிந்தது',
            headline: '3 மணி நேர முன்பதிவு நேரம் முடிந்துவிட்டது',
            detail:
              'இந்த நேரம் இன்னும் உறுதி செய்யப்படவில்லை. புதிய நேரத்தைத் தேர்வு செய்யலாம் அல்லது ஸ்டுடியோவைத் தொடர்பு கொள்ளலாம்.',
            tone: 'expired',
          }
        : {
            label: 'Hold Expired',
            headline: '3-Hour Hold Window Elapsed',
            detail:
              'This request was not confirmed within 3 hours and the slot may now be claimed by other guests. Book again or message the studio desk.',
            tone: 'expired',
          };
    }
    return lang === 'ta'
      ? {
          label: 'கோரிக்கை பெறப்பட்டது',
          headline: 'கோரிக்கை பெறப்பட்டது',
          detail:
            'உங்கள் நேரம் தற்காலிகமாக ஒதுக்கப்பட்டுள்ளது (3 மணி நேரம்). கீழே உள்ள வாட்ஸ்அப் பொத்தானை அழுத்தி ஸ்டுடியோவுக்கு அனுப்பவும்.',
          tone: 'held',
        }
      : {
          label: 'Request received',
          headline: 'Request received',
          detail:
            'Your slot hold is live for 3 hours while our Ambur studio confirms it. Send your booking details to the salon on WhatsApp now.',
          tone: 'held',
        };
  }

  if (status === 'confirmed') {
    return lang === 'ta'
      ? {
          label: 'உறுதி செய்யப்பட்டது',
          headline: 'முன்பதிவு உறுதி செய்யப்பட்டது',
          detail:
            'BE BLUSH ஸ்டுடியோ உங்கள் நேரத்தை உறுதி செய்துள்ளது. உங்கள் காலண்டரில் நினைவூட்டலைச் சேமிக்கவும்.',
          tone: 'confirmed',
        }
      : {
          label: 'Confirmed',
          headline: 'Appointment Confirmed',
          detail:
            'BE BLUSH Studio has confirmed your slot. Add it to your phone calendar for a 2-hour alert.',
          tone: 'confirmed',
        };
  }

  if (status === 'rejected') {
    return lang === 'ta'
      ? {
          label: 'கிடைக்கவில்லை / நிராகரிக்கப்பட்டது',
          headline: 'இந்த நேரம் கிடைக்கவில்லை',
          detail:
            'மன்னிக்கவும், தேர்ந்தெடுத்த நேரம் ஸ்டுடியோவால் நிராகரிக்கப்பட்டது. வேறொரு நேரத்தைத் தேர்வு செய்யவும்.',
          tone: 'rejected',
        }
      : {
          label: 'Rejected',
          headline: 'Slot Request Unavailable',
          detail:
            'This slot request was declined or expired before confirmation. Please choose another open time or message us on WhatsApp.',
          tone: 'rejected',
        };
  }

  if (status === 'completed') {
    return lang === 'ta'
      ? {
          label: 'நிறைவடைந்தது',
          headline: 'சேவை நிறைவடைந்தது',
          detail: 'BE BLUSH-க்கு வருகை தந்தமைக்கு நன்றி.',
          tone: 'completed',
        }
      : {
          label: 'Completed',
          headline: 'Visit Completed',
          detail: 'Thank you for visiting BE BLUSH Beauty Salon & Academy.',
          tone: 'completed',
        };
  }

  return lang === 'ta'
    ? {
        label: 'ரத்து செய்யப்பட்டது',
        headline: 'முன்பதிவு ரத்து செய்யப்பட்டது',
        detail: 'இந்த முன்பதிவு ரத்து செய்யப்பட்டு நேரம் விடுவிக்கப்பட்டது.',
        tone: 'cancelled',
      }
    : {
        label: 'Cancelled',
        headline: 'Appointment Cancelled',
        detail: 'This slot has been cancelled and released back to the live calendar.',
        tone: 'cancelled',
      };
}

const OWNER_STATUS_PRIORITY: Record<BookingStatus, number> = {
  held: 0,
  confirmed: 1,
  completed: 2,
  rejected: 3,
  cancelled: 4,
};

export function sortBookingsOwnerFirst<
  T extends { status: BookingStatus; createdAtMs?: number; startEpochMs?: number },
>(bookings: readonly T[]): T[] {
  return [...bookings].sort((a, b) => {
    const rankDiff =
      (OWNER_STATUS_PRIORITY[a.status] ?? 99) - (OWNER_STATUS_PRIORITY[b.status] ?? 99);
    if (rankDiff !== 0) return rankDiff;
    const aCreated = a.createdAtMs ?? 0;
    const bCreated = b.createdAtMs ?? 0;
    if (aCreated !== bCreated) return bCreated - aCreated;
    return (b.startEpochMs ?? 0) - (a.startEpochMs ?? 0);
  });
}

function formatIcsUtcStamp(utcMs: number): string {
  const dt = new Date(utcMs);
  return (
    `${dt.getUTCFullYear()}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}` +
    `T${pad2(dt.getUTCHours())}${pad2(dt.getUTCMinutes())}${pad2(dt.getUTCSeconds())}Z`
  );
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export interface CalendarIcsInput {
  referenceCode: string;
  customerName: string;
  serviceName: string;
  chairId: ChairId;
  date: string;
  hour: number;
  slotCount?: number;
  priceLabel?: string;
  notes?: string;
  nowMs?: number;
  studioName?: string;
  addressLine?: string;
  studioPhone?: string;
}

/**
 * Generates an RFC 5545 .ics calendar invite (UTC converted from IST +05:30)
 * with a 2-hour pre-appointment VALARM alert (TRIGGER:-PT2H).
 */
export function buildBookingCalendarIcs(input: CalendarIcsInput): string {
  const [y, m, d] = input.date.split('-').map(Number);
  const slotCount = Math.max(1, Math.floor(input.slotCount || 1));
  const istOffsetMs = IST_OFFSET_MINUTES * 60 * 1000;
  const startUtcMs = Date.UTC(y || 2026, (m || 1) - 1, d || 1, input.hour, 0, 0) - istOffsetMs;
  const endUtcMs = startUtcMs + slotCount * 60 * 60 * 1000;
  const stampUtcMs = input.nowMs ?? Date.now();

  const summaryStudioName = (input.studioName || 'BE BLUSH Studio').trim();
  const locationStudioName = (input.studioName || 'BE BLUSH Beauty Salon & Academy').trim();
  const addressLine = (input.addressLine || 'S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802').trim();
  const studioPhone = (input.studioPhone || '+91 88254 38080').trim();
  const chairLabel = getChairLabel(input.chairId, 'en');
  const summary = escapeIcsText(`${summaryStudioName} — ${input.serviceName}`);
  const location = escapeIcsText(`${locationStudioName}, ${addressLine}`);
  const descLines = [
    `Booking Reference: ${input.referenceCode}`,
    `Guest: ${input.customerName}`,
    `Chair: ${chairLabel}`,
    `Service: ${input.serviceName}${input.priceLabel ? ` (${input.priceLabel})` : ''}`,
    `Slot Window: ${formatSlotRange(input.hour, slotCount)} IST`,
    `Payment: Pay at Studio (Zero Advance Fee)`,
    input.notes ? `Notes: ${input.notes}` : '',
    `Studio Desk: ${studioPhone}`,
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BE BLUSH Ambur//Appointment Pass//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.referenceCode.toLowerCase()}@beblush-ambur`,
    `DTSTAMP:${formatIcsUtcStamp(stampUtcMs)}`,
    `DTSTART:${formatIcsUtcStamp(startUtcMs)}`,
    `DTEND:${formatIcsUtcStamp(endUtcMs)}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${escapeIcsText(descLines)}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder: Your BE BLUSH (${input.serviceName}) appointment is in 2 hours.`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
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
  lang?: 'en' | 'ta';
}): string {
  const slotCount = booking.slotCount && booking.slotCount > 1 ? booking.slotCount : 1;
  const chairText = getChairLabel(booking.chairId === 'bridal' ? 'bridal' : 'salon', booking.lang);
  const slotSuffix =
    slotCount > 1
      ? ` (${slotCount} consecutive slots${
          booking.estimatedMinutes ? ` · ~${formatDurationCompact(booking.estimatedMinutes)}` : ''
        })`
      : '';

  if (booking.lang === 'ta') {
    const intro = booking.isReschedule
      ? `வணக்கம் BE BLUSH ஆம்பூர்! என் முன்பதிவு நேரத்தை மாற்றியுள்ளேன்.\n\n`
      : `வணக்கம் BE BLUSH ஆம்பூர்! புதிய முன்பதிவு கோரிக்கையை அனுப்பியுள்ளேன்.\n\n`;
    return (
      intro +
      `முன்பதிவு எண்: ${booking.referenceCode}\n` +
      `பெயர்: ${booking.customerName}\n` +
      `${booking.customerPhone ? `மொபைல்: +${booking.customerPhone}\n` : ''}` +
      `இருக்கை: ${chairText}\n` +
      `சேவை: ${booking.serviceName}${booking.priceLabel ? ` (${booking.priceLabel})` : ''}\n` +
      `தேதி & நேரம்: ${formatPrettyDate(booking.date)} · ${formatSlotRange(
        booking.hour,
        slotCount
      )}${slotSuffix}\n` +
      `கட்டணம்: ஸ்டுடியோவில் செலுத்தவும் (முன்பணம் இல்லை)` +
      `${booking.notes ? `\nகுறிப்பு: ${booking.notes}` : ''}\n\n` +
      `தயவுசெய்து என் நேரத்தை உறுதி செய்யவும்.`
    );
  }

  const intro = booking.isReschedule
    ? `Hello BE BLUSH Ambur, I just rescheduled my appointment online!\n\n`
    : `Hello BE BLUSH Ambur, I just submitted an appointment hold request!\n\n`;
  return (
    intro +
    `Booking Ref: ${booking.referenceCode}\n` +
    `Guest: ${booking.customerName}\n` +
    `${booking.customerPhone ? `Phone: +${booking.customerPhone}\n` : ''}` +
    `Chair: ${chairText}\n` +
    `Service: ${booking.serviceName}${booking.priceLabel ? ` (${booking.priceLabel})` : ''}\n` +
    `${booking.isReschedule ? 'New Window' : 'Requested Window'}: ${formatPrettyDate(
      booking.date
    )} · ${formatSlotRange(booking.hour, slotCount)}${slotSuffix}\n` +
    `Payment: No Advance Fee · Pay at Studio` +
    `${booking.notes ? `\nNotes: ${booking.notes}` : ''}\n\n` +
    `${booking.isReschedule ? 'Please note my updated timing.' : 'Please confirm my slot.'}`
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
  lang?: 'en' | 'ta';
  whatsappNumber?: string;
}): string {
  const text = buildBookingWhatsAppMessage(booking);
  const targetWa = normalizeIndianPhone(booking.whatsappNumber || '') || SALON_WHATSAPP_NUMBER;
  return `https://wa.me/${targetWa}?text=${encodeURIComponent(text)}`;
}

export function buildOwnerDecisionWhatsAppUrl(
  decision: 'confirmed' | 'rejected',
  booking: {
    referenceCode: string;
    customerName: string;
    customerPhone: string;
    chairId: ChairId;
    serviceName: string;
    date: string;
    hour: number;
    slotCount?: number;
  },
  lang: 'en' | 'ta' = 'en'
): string {
  const slotCount = booking.slotCount && booking.slotCount > 1 ? booking.slotCount : 1;
  const chairText = getChairLabel(booking.chairId, lang);
  const slotDisplay = `${formatPrettyDate(booking.date, lang)}, ${formatSlotRange(
    booking.hour,
    slotCount
  )}${slotCount > 1 ? ` (${slotCount} slots)` : ''}`;

  const text =
    lang === 'ta'
      ? decision === 'confirmed'
        ? `வணக்கம் ${booking.customerName}, BE BLUSH அழகு நிலையம் (S.K. Road, கிருஷ்ணாபுரம், ஆம்பூர்)-இல் உங்கள் நேரம் உறுதி செய்யப்பட்டது!\n\nஇருக்கை: ${chairText}\nசேவை: ${booking.serviceName}\nநேரம்: ${slotDisplay}\nபதிவு எண்: ${booking.referenceCode}\nகட்டணம்: ஸ்டுடியோவில் செலுத்தவும் (முன்பணம் இல்லை)\n\nநேரத்திற்கு 10 நிமிடங்களுக்கு முன் வரவும்.`
        : `வணக்கம் ${booking.customerName}, உங்கள் முன்பதிவு கோரிக்கை (${booking.referenceCode} — ${booking.serviceName}, ${slotDisplay}) தற்போது உறுதிப்படுத்த முடியவில்லை. வேறு நேரத்தைத் தேர்வு செய்ய எங்கள் இணையதளத்தைப் பார்க்கவும் அல்லது இங்கே பதில் அனுப்பவும்.`
      : decision === 'confirmed'
      ? `Hello ${booking.customerName}, your appointment at BE BLUSH Beauty Salon & Academy (S.K. Road, Krishnapuram, Ambur) is CONFIRMED!\n\nChair: ${chairText}\nService: ${booking.serviceName}\nSlot: ${slotDisplay}\nBooking Ref: ${booking.referenceCode}\nPayment: Pay at Studio (Zero Advance)\n\nPlease arrive 10 minutes before your slot. Reply here if you need any help.`
      : `Hello ${booking.customerName}, regarding your booking request (${booking.referenceCode}) for ${booking.serviceName} on ${slotDisplay} at BE BLUSH Ambur — we are unable to confirm that exact time window right now. Please message us here or check live open slots on our website to pick another time.`;

  return `https://wa.me/${booking.customerPhone}?text=${encodeURIComponent(text)}`;
}
