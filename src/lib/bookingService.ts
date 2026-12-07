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
  serviceId: string;
  serviceName: string;
  priceLabel: string;
  customerName: string;
  customerPhone: string;
  notes: string;
}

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

export function formatHourLabel(hour: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${period}`;
}

export function formatSlotRange(hour: number): string {
  return `${formatHourLabel(hour)} – ${formatHourLabel(hour + 1)}`;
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
  notes?: string;
}): string {
  const text =
    `Hi BE BLUSH Ambur, I just placed a live slot hold on your website!\n\n` +
    `Ref: ${booking.referenceCode}\n` +
    `Name: ${booking.customerName}\n` +
    `Service: ${booking.serviceName}\n` +
    `Slot: ${formatPrettyDate(booking.date)} · ${formatSlotRange(booking.hour)}` +
    `${booking.notes ? `\nNotes: ${booking.notes}` : ''}\n\n` +
    `Please confirm my appointment slot.`;
  return `https://wa.me/918825438080?text=${encodeURIComponent(text)}`;
}

export function buildOwnerWhatsAppUrl(
  type: 'confirmation' | 'reminder_24h' | 'reminder_2h',
  booking: BookingRecord
): string {
  const slotDisplay = `${formatPrettyDate(booking.date)}, ${formatSlotRange(booking.hour)}`;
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
        items.push({
          id: docSnap.id,
          referenceCode: String(d.referenceCode || ''),
          slotKey: String(d.slotKey || ''),
          date: String(d.date || ''),
          hour: Number(d.hour || 9),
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

  const slotKey = buildSlotKey(input.date, input.hour);
  const { bookingId, referenceCode } = generateBookingIds(input.date, input.hour);
  const { reminder24hDueAt, reminder2hDueAt } = computeReminderDueTimestamps(
    input.date,
    input.hour
  );

  const batch = writeBatch(db);
  const lockRef = doc(db, 'slotLocks', slotKey);
  const bookingRef = doc(db, 'bookings', bookingId);

  batch.set(lockRef, {
    date: input.date,
    hour: input.hour,
    status: 'held',
    bookingId,
    updatedAt: serverTimestamp(),
  });

  batch.set(bookingRef, {
    referenceCode,
    slotKey,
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
        'This time slot was just reserved by another guest. Please select another available hour.'
      );
    }
    handleFirestoreError(error, OperationType.WRITE, `slotLocks/${slotKey}`);
  }

  return {
    id: bookingId,
    referenceCode,
    slotKey,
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
  const lockRef = doc(db, 'slotLocks', booking.slotKey);

  batch.update(bookingRef, {
    status: 'confirmed',
    confirmationChannel,
    updatedAt: serverTimestamp(),
  });

  batch.set(
    lockRef,
    {
      date: booking.date,
      hour: booking.hour,
      status: 'confirmed',
      bookingId: booking.id,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function cancelAndReleaseBooking(booking: BookingRecord): Promise<void> {
  const batch = writeBatch(db);
  const bookingRef = doc(db, 'bookings', booking.id);
  const lockRef = doc(db, 'slotLocks', booking.slotKey);

  batch.update(bookingRef, {
    status: 'cancelled',
    reminder24hStatus: 'skipped',
    reminder2hStatus: 'skipped',
    updatedAt: serverTimestamp(),
  });

  batch.delete(lockRef);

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
  const slotDisplay = `${formatPrettyDate(booking.date)} · ${formatSlotRange(booking.hour)}`;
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
