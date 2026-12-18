import { useCallback, useState } from 'react';
import {
  batchToggleDayChairBlocks,
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  cancelAndReleaseBooking,
  ChairId,
  completeBooking,
  confirmBookingSlot,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  isSlotLockExpired,
  rejectBookingSlot,
  SlotLockRecord,
  toggleStudioHourBlock,
  updateWaitlistStatus,
  WaitlistRequestRecord,
} from '../../../lib/bookingService';
import { getAdminCopy } from '../../../components/admin/adminI18n';
import type { PortalLanguage } from '../../../onboarding/types';

export interface DecisionWhatsAppBanner {
  tone: 'confirmed' | 'rejected';
  title: string;
  note: string;
  whatsappUrl: string;
  ctaLabel: string;
}

export type PendingConfirmAction =
  | { kind: 'reject'; booking: BookingRecord }
  | { kind: 'cancel'; booking: BookingRecord }
  | { kind: 'dismiss_waitlist'; req: WaitlistRequestRecord }
  | {
      kind: 'batch_block';
      date: string;
      chairId: ChairId;
      mode: 'block_open' | 'unblock_all';
      locks: Record<number, SlotLockRecord>;
    }
  | null;

interface UseAdminActionsOptions {
  lang: PortalLanguage;
  todayStr: string;
  onMutated: () => void;
}

export function useAdminActions({ lang, todayStr, onMutated }: UseAdminActionsOptions) {
  const t = getAdminCopy(lang);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [waitlistBusyId, setWaitlistBusyId] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction>(null);
  const [confirmBusy, setConfirmBusy] = useState<boolean>(false);
  const [actionToast, setActionToast] = useState<string>('');
  const [confirmError, setConfirmError] = useState<string>('');
  const [decisionBanner, setDecisionBanner] = useState<DecisionWhatsAppBanner | null>(null);

  const showToast = useCallback((msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => setActionToast((cur) => (cur === msg ? '' : cur)), 3200);
  }, []);

  const handleConfirmBooking = useCallback(
    async (booking: BookingRecord) => {
      if (busyBookingId) return;
      setConfirmError('');
      if (
        booking.status === 'held' &&
        isSlotLockExpired({ status: 'held', expiresAtMs: booking.expiresAtMs }, Date.now())
      ) {
        setConfirmError(t.holdExpiredWarn);
        return;
      }

      setBusyBookingId(booking.id);
      try {
        await confirmBookingSlot(booking);
        const slotRange = formatSlotRange(booking.hour, getBookingSlotCount(booking));
        const chairLabel = getChairLabel(booking.chairId, lang);
        const whatsappUrl = buildOwnerDecisionWhatsAppUrl(
          'confirmed',
          {
            referenceCode: booking.referenceCode,
            customerName: booking.customerName,
            customerPhone: booking.customerPhone,
            chairId: booking.chairId,
            serviceName: booking.serviceName,
            date: booking.date,
            hour: booking.hour,
            slotCount: getBookingSlotCount(booking),
          },
          lang
        );
        setDecisionBanner({
          tone: 'confirmed',
          title:
            lang === 'ta'
              ? `${booking.customerName} முன்பதிவு உறுதி செய்யப்பட்டது`
              : `Confirmed for ${booking.customerName}`,
          note: `${chairLabel} · ${formatPrettyDate(booking.date, lang)} · ${slotRange} (${booking.referenceCode})`,
          whatsappUrl,
          ctaLabel: t.sendWaConfirm,
        });
        showToast(
          lang === 'ta'
            ? `${booking.customerName} (${slotRange}) உறுதி செய்யப்பட்டது`
            : `Confirmed ${booking.customerName} (${slotRange})`
        );
        onMutated();
      } catch (err) {
        setConfirmError(err instanceof Error ? err.message : 'Unable to confirm booking.');
      } finally {
        setBusyBookingId(null);
      }
    },
    [busyBookingId, lang, onMutated, showToast, t]
  );

  const handleCompleteBooking = useCallback(
    async (booking: BookingRecord) => {
      if (busyBookingId) return;
      const slotCount = getBookingSlotCount(booking);
      const startMs = Date.parse(
        `${booking.date}T${String(Math.max(0, Math.min(23, booking.hour))).padStart(2, '0')}:00:00+05:30`
      );
      const endMs = Number.isFinite(startMs) ? startMs + slotCount * 3_600_000 : 0;
      if (booking.date > todayStr || (endMs > 0 && Date.now() < endMs)) {
        setConfirmError(
          lang === 'ta'
            ? 'சேவை முடியும் நேரத்திற்கு முன் முன்பதிவை முடிந்ததாகக் குறிக்க முடியாது.'
            : 'Appointments cannot be marked completed before their scheduled end time.'
        );
        return;
      }
      setBusyBookingId(booking.id);
      try {
        await completeBooking(booking);
        showToast(
          lang === 'ta'
            ? `${booking.customerName} வருகை முடிந்தது`
            : `Marked ${booking.customerName} completed`
        );
        onMutated();
      } catch (err) {
        setConfirmError(err instanceof Error ? err.message : 'Unable to complete booking.');
      } finally {
        setBusyBookingId(null);
      }
    },
    [busyBookingId, lang, onMutated, showToast, todayStr]
  );

  const handleToggleSlotBlock = useCallback(
    async (
      date: string,
      chairId: ChairId,
      hour: number,
      existingSlotKey?: string,
      currentlyBlocked?: boolean
    ) => {
      const key = existingSlotKey || `${date}_${chairId}_${hour}`;
      if (togglingKey) return;
      setTogglingKey(key);
      try {
        await toggleStudioHourBlock(date, hour, Boolean(currentlyBlocked), chairId);
        showToast(
          currentlyBlocked
            ? lang === 'ta'
              ? `${formatHourLabel(hour)} திறக்கப்பட்டது`
              : `Unblocked ${formatHourLabel(hour)}`
            : lang === 'ta'
            ? `${formatHourLabel(hour)} தடுக்கப்பட்டது`
            : `Blocked ${formatHourLabel(hour)}`
        );
        onMutated();
      } catch (err) {
        setConfirmError(err instanceof Error ? err.message : 'Unable to update studio slot block.');
      } finally {
        setTogglingKey(null);
      }
    },
    [onMutated, showToast, t, togglingKey]
  );

  const handleWaitlistContacted = useCallback(
    async (req: WaitlistRequestRecord) => {
      if (waitlistBusyId) return;
      setWaitlistBusyId(req.id);
      try {
        await updateWaitlistStatus(req.id, 'contacted');
        showToast(
          lang === 'ta'
            ? `${req.customerName} தொடர்பு கொள்ளப்பட்டதாக குறிக்கப்பட்டது`
            : `Marked ${req.customerName} as contacted`
        );
        onMutated();
      } catch (err) {
        setConfirmError(err instanceof Error ? err.message : 'Unable to update waitlist.');
      } finally {
        setWaitlistBusyId(null);
      }
    },
    [onMutated, showToast, t, waitlistBusyId]
  );

  const executeConfirmedAction = useCallback(async () => {
    if (!confirmAction || confirmBusy) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.kind === 'reject') {
        const b = confirmAction.booking;
        await rejectBookingSlot(b);
        const whatsappUrl = buildOwnerDecisionWhatsAppUrl(
          'rejected',
          {
            referenceCode: b.referenceCode,
            customerName: b.customerName,
            customerPhone: b.customerPhone,
            chairId: b.chairId,
            serviceName: b.serviceName,
            date: b.date,
            hour: b.hour,
            slotCount: getBookingSlotCount(b),
          },
          lang
        );
        setDecisionBanner({
          tone: 'rejected',
          title:
            lang === 'ta'
              ? `${b.customerName} கோரிக்கை நிராகரிக்கப்பட்டது`
              : `Rejected ${b.customerName}`,
          note: `${formatPrettyDate(b.date, lang)} · ${formatHourLabel(b.hour)} (${b.referenceCode})`,
          whatsappUrl,
          ctaLabel: t.sendWaReject,
        });
        showToast(
          lang === 'ta' ? `${b.customerName} நிராகரிக்கப்பட்டது` : `Rejected ${b.customerName}`
        );
      } else if (confirmAction.kind === 'cancel') {
        const b = confirmAction.booking;
        await cancelAndReleaseBooking(b);
        showToast(
          lang === 'ta' ? `${b.customerName} ரத்து செய்யப்பட்டது` : `Cancelled ${b.customerName}`
        );
      } else if (confirmAction.kind === 'dismiss_waitlist') {
        await updateWaitlistStatus(confirmAction.req.id, 'dismissed');
        showToast(lang === 'ta' ? 'காத்திருப்பு நீக்கப்பட்டது' : 'Waitlist request dismissed');
      } else if (confirmAction.kind === 'batch_block') {
        const updated = await batchToggleDayChairBlocks(
          confirmAction.date,
          confirmAction.chairId,
          confirmAction.mode,
          confirmAction.locks
        );
        const chairLbl = getChairLabel(confirmAction.chairId, lang);
        showToast(
          confirmAction.mode === 'block_open'
            ? `${updated} open hours blocked (${chairLbl})`
            : `${updated} hours reopened (${chairLbl})`
        );
      }
      setConfirmAction(null);
      onMutated();
    } catch (err) {
      setConfirmError(err instanceof Error ? err.message : 'Unable to complete action.');
    } finally {
      setConfirmBusy(false);
    }
  }, [confirmAction, confirmBusy, lang, onMutated, showToast, t]);

  const handleToggleTodayChairHour = useCallback(
    (chairId: ChairId, hour: number, locks: Record<number, SlotLockRecord>) => {
      const lock = locks[hour];
      const currentlyBlocked = lock?.status === 'blocked';
      void handleToggleSlotBlock(todayStr, chairId, hour, lock?.slotKey, currentlyBlocked);
    },
    [handleToggleSlotBlock, todayStr]
  );

  return {
    busyBookingId,
    waitlistBusyId,
    togglingKey,
    confirmAction,
    setConfirmAction,
    confirmBusy,
    actionToast,
    showToast,
    confirmError,
    setConfirmError,
    decisionBanner,
    setDecisionBanner,
    handleConfirmBooking,
    handleCompleteBooking,
    handleToggleSlotBlock,
    handleToggleTodayChairHour,
    handleWaitlistContacted,
    executeConfirmedAction,
  };
}
