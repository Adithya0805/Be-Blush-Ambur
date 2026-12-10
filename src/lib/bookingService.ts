import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  deleteDoc,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export const STUDIO_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const;
export const CLOSING_HOUR = 21; // 9:00 PM
export const GRACE_MINUTES_PER_SLOT = 15;
export const MAX_CONSECUTIVE_SLOTS = 6;

export type SlotLockStatus = 'held' | 'confirmed' | 'blocked';
export type BookingStatus = 'held' | 'confirmed' | 'completed' | 'cancelled';
export type ConfirmationChannel = 'none' | 'api' | 'manual';
export type ReminderStatus = 'pending' | 'sent_api' | 'sent_manual' | 'skipped';

export interface SlotLockRecord {
  slotKey: string;
  date: string;
  hour: number;
  status: SlotLockStatus;
  bookingId: string;
}

export interface BookingRecord {
  id: string;
  referenceCode: string;
  slotKey: string;
  slotCount: number;
  slotKeys: string[];
  estimatedMinutes: number;
  date: string;
  hour: number;
  serviceId: string;
  serviceName: string;
  priceLabel: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  status: BookingStatus;
  confirmationChannel: ConfirmationChannel;
  reminder24hStatus: ReminderStatus;
  reminder2hStatus: ReminderStatus;
  reminder24hDueAt: string;
  reminder2hDueAt: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CreateSlotHoldInput {
  date: string;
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

export function pad2(num: number): string {
  return num < 10 ? `0${num}` : `${num}`;
}

export function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

export function getUpcomingDates(days = 14): { dateStr: string; weekday: string; dayNum: string; monthShort: string; isToday: boolean }[] {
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

export function buildSlotKey(date: string, hour: number): string {
  return `${date}_${pad2(hour)}-00`;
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

export function getConsecutiveSlotKeys(date: string, startHour: number, slotCount = 1): string[] {
  return getConsecutiveHours(startHour, slotCount).map((hr) => buildSlotKey(date, hr));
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
    Partial<Pick<BookingRecord, 'slotCount' | 'slotKeys'>>
): string[] {
  if (Array.isArray(booking.slotKeys) && booking.slotKeys.length >= 1) {
    return booking.slotKeys;
  }
  const count = getBookingSlotCount(booking);
  if (count > 1) {
    return getConsecutiveSlotKeys(booking.date, booking.hour, count);
  }
  return [booking.slotKey || buildSlotKey(booking.date, booking.hour)];
}

export function evaluateConsecutiveStartHour(
  dateStr: string,
  startHour: number,
  requiredSlots: number,
  slotLocks: Record<number, SlotLockRecord>
): SlotBlockAvailability {
  if (isSlotInPast(dateStr, startHour)) {
    return { available: false, reason: 'past' };
  }
  if (slotLocks[startHour]) {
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
    if (slotLocks[hr]) {
      return { available: false, reason: 'blocked_ahead', blockingHour: hr };
    }
  }
  return { available: true, hours };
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

export function computeReminderDueTimestamps(dateStr: string, hour: number): {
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

export function isReminderDueNow(dueIso: string, status: ReminderStatus, bookingStatus: BookingStatus): boolean {
  if (bookingStatus !== 'confirmed') return false;
  if (status !== 'pending') return false;
  const dueMs = new Date(dueIso).getTime();
  return !Number.isNaN(dueMs) && Date.now() >= dueMs;
}

export function generateBookingIds(dateStr: string, hour: number): {
  bookingId: string;
  referenceCode: string;
} {
  const compactDate = dateStr.replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, '7');
  const suffix = rand.padEnd(4, '9');
  return {
    bookingId: `bk_${compactDate}_${pad2(hour)}_${suffix.toLowerCase()}`,
    referenceCode: `BB-${compactDate.slice(2)}-${suffix}`,
  };
}

export function buildClientHoldWhatsAppUrl(booking: {
  referenceCode: string;
  customerName: string;
  serviceName: string;
  date: string;
  hour: number;
  slotCount?: number;
  estimatedMinutes?: number;
  notes?: string;
}): string {
  const slotCount = booking.slotCount && booking.slotCount > 1 ? booking.slotCount : 1;
  const slotSuffix =
    slotCount > 1
      ? ` (${slotCount} consecutive slots${
          booking.estimatedMinutes ? ` · ~${formatDurationCompact(booking.estimatedMinutes)}` : ''
        })`
      : '';
  const text =
    `Hi BE BLUSH Ambur, I just placed a live slot hold on your website!\n\n` +
    `Ref: ${booking.referenceCode}\n` +
    `Name: ${booking.customerName}\n` +
    `Service: ${booking.serviceName}\n` +
    `Slot: ${formatPrettyDate(booking.date)} · ${formatSlotRange(booking.hour, slotCount)}${slotSuffix}` +
    `${booking.notes ? `\nNotes: ${booking.notes}` : ''}\n\n` +
    `Please confirm my appointment slot.`;
  return `https://wa.me/918825438080?text=${encodeURIComponent(text)}`;
}

export function buildOwnerWhatsAppUrl(
  type: 'confirmation' | 'reminder_24h' | 'reminder_2h',
  booking: BookingRecord
): string {
  const slotCount = getBookingSlotCount(booking);
  const slotSpan = formatSlotRange(booking.hour, slotCount);
  const slotDisplay = `${formatPrettyDate(booking.date)}, ${slotSpan}${
    slotCount > 1 ? ` (${slotCount} slots)` : ''
  }`;
  const text =
    type === 'confirmation'
      ? `Hello ${booking.customerName}, your appointment at BE BLUSH Beauty Salon & Academy (S.K. Road, Krishnapuram, Ambur) is CONFIRMED!\n\nService: ${booking.serviceName}\nSlot: ${slotDisplay}\nRef: ${booking.referenceCode}\n\nWe will send you reminders 24 hours and 2 hours before your slot.`
      : `Hi ${booking.customerName}, reminder from BE BLUSH Ambur! Your ${booking.serviceName} appointment is ${
          type === 'reminder_24h' ? 'in 24 hours' : 'in 2 hours'
        }.\n\nSlot: ${slotDisplay}\nRef: ${booking.referenceCode}\nLocation: S.K. Road, Krishnapuram, Ambur`;

  return `https://wa.me/${booking.customerPhone}?text=${encodeURIComponent(text)}`;
}

export function subscribeDateSlotLocks(
  date: string,
  onData: (locks: Record<number, SlotLockRecord>) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'slotLocks'), where('date', '==', date));
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<number, SlotLockRecord> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.hour === 'number') {
          map[d.hour] = {
            slotKey: docSnap.id,
            date: String(d.date),
            hour: d.hour,
            status: d.status as SlotLockStatus,
            bookingId: String(d.bookingId || ''),
          };
        }
      });
      onData(map);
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
        const startHour = Number(d.hour || 9);
        const slotKey = String(d.slotKey || buildSlotKey(dateStr, startHour));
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
            ? getConsecutiveSlotKeys(dateStr, startHour, slotCount)
            : [slotKey];
        const estimatedMinutes =
          typeof d.estimatedMinutes === 'number' && d.estimatedMinutes > 0
            ? Math.floor(d.estimatedMinutes)
            : slotCount * 60;

        items.push({
          id: docSnap.id,
          referenceCode: String(d.referenceCode || ''),
          slotKey,
          slotCount,
          slotKeys,
          estimatedMinutes,
          date: dateStr,
          hour: startHour,
          serviceId: String(d.serviceId || ''),
          serviceName: String(d.serviceName || ''),
          priceLabel: String(d.priceLabel || ''),
          customerName: String(d.customerName || ''),
          customerPhone: String(d.customerPhone || ''),
          notes: String(d.notes || ''),
          status: (d.status as BookingStatus) || 'held',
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

export async function createSlotHold(input: CreateSlotHoldInput): Promise<BookingRecord> {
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

  const estimatedMinutes =
    typeof input.estimatedMinutes === 'number' && input.estimatedMinutes > 0
      ? Math.min(480, Math.max(5, Math.round(input.estimatedMinutes)))
      : 60;
  const slotCount =
    typeof input.slotCount === 'number' && input.slotCount >= 1
      ? Math.min(MAX_CONSECUTIVE_SLOTS, Math.max(1, Math.floor(input.slotCount)))
      : calculateRequiredSlots(estimatedMinutes);

  if (input.hour < 9 || input.hour + slotCount > CLOSING_HOUR) {
    throw new Error(
      `This visit needs ${slotCount} consecutive ${
        slotCount === 1 ? 'hour' : 'hours'
      } and extends past our 9:00 PM closing time. Please choose an earlier start hour.`
    );
  }

  const consecutiveHours = getConsecutiveHours(input.hour, slotCount);
  const slotKeys = consecutiveHours.map((hr) => buildSlotKey(input.date, hr));
  const primarySlotKey = slotKeys[0];
  const { bookingId, referenceCode } = generateBookingIds(input.date, input.hour);
  const { reminder24hDueAt, reminder2hDueAt } = computeReminderDueTimestamps(
    input.date,
    input.hour
  );

  const batch = writeBatch(db);
  const bookingRef = doc(db, 'bookings', bookingId);

  for (let i = 0; i < consecutiveHours.length; i++) {
    const hr = consecutiveHours[i];
    const sk = slotKeys[i];
    const lockRef = doc(db, 'slotLocks', sk);
    batch.set(lockRef, {
      date: input.date,
      hour: hr,
      status: 'held',
      bookingId,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(bookingRef, {
    referenceCode,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    date: input.date,
    hour: input.hour,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'held',
    confirmationChannel: 'none',
    reminder24hStatus: 'pending',
    reminder2hStatus: 'pending',
    reminder24hDueAt,
    reminder2hDueAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('already')) {
      throw new Error(
        slotCount > 1
          ? `One or more of the ${slotCount} consecutive hours was just reserved by another guest. Please select another open block.`
          : 'This time slot was just reserved by another guest. Please select another available hour.'
      );
    }
    handleFirestoreError(error, OperationType.WRITE, `slotLocks/${primarySlotKey}`);
  }

  return {
    id: bookingId,
    referenceCode,
    slotKey: primarySlotKey,
    slotCount,
    slotKeys,
    estimatedMinutes,
    date: input.date,
    hour: input.hour,
    serviceId: cleanServiceId,
    serviceName: cleanServiceName,
    priceLabel: cleanPrice,
    customerName: cleanName,
    customerPhone: cleanPhone,
    notes: cleanNotes,
    status: 'held',
    confirmationChannel: 'none',
    reminder24hStatus: 'pending',
    reminder2hStatus: 'pending',
    reminder24hDueAt,
    reminder2hDueAt,
  };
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

  linkedSlotKeys.forEach((sk, idx) => {
    const lockRef = doc(db, 'slotLocks', sk);
    batch.set(
      lockRef,
      {
        date: booking.date,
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
  currentlyBlocked: boolean
): Promise<void> {
  const slotKey = buildSlotKey(date, hour);
  const lockRef = doc(db, 'slotLocks', slotKey);
  try {
    if (currentlyBlocked) {
      await deleteDoc(lockRef);
    } else {
      await setDoc(lockRef, {
        date,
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
  const slotDisplay = `${formatPrettyDate(booking.date)} · ${slotRange}${
    slotCount > 1 ? ` (${slotCount} slots)` : ''
  }`;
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
