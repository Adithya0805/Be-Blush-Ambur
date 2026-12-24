import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { getAdminCacheSessionEpoch } from '../../../../lib/adminCache';
import {
  BookingRecord,
  classifyRescheduleError,
  clearPendingAdminReschedule,
  createEmptyDualChairLocks,
  DualChairDateLocksMap,
  fetchAdminSlotLocksByDateRange,
  formatHourLabel,
  getBookingSlotCount,
  getChairLabel,
  isLiveAdminRescheduleEnabled,
  type PendingAdminReschedule,
  readPendingAdminReschedule,
  reconcileAdminReschedule,
  rescheduleAdminBookingAtomic,
  savePendingAdminReschedule,
} from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDialog, AdminErrorState } from '../../components/ui';
import { canRescheduleBooking, evaluateRescheduleHours } from './appointmentRules';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentRescheduleDialogProps {
  open: boolean;
  lang: PortalLanguage;
  booking: BookingRecord | null;
  todayStr: string;
  nowMs: number;
  settings: StudioSettingsRecord;
  onClose: () => void;
  onRescheduled: () => void;
}

type UncertainRescheduleState = PendingAdminReschedule;

export const AppointmentRescheduleDialog: React.FC<AppointmentRescheduleDialogProps> = ({
  open,
  lang,
  booking,
  todayStr,
  nowMs,
  settings,
  onClose,
  onRescheduled,
}) => {
  const copy = getAppointmentsCopy(lang);
  const rescheduleEnabled = isLiveAdminRescheduleEnabled();

  const [targetDate, setTargetDate] = useState<string>(todayStr);
  const [initializedForId, setInitializedForId] = useState<string | null>(null);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [dateLocks, setDateLocks] = useState<DualChairDateLocksMap>(() =>
    createEmptyDualChairLocks()
  );
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [availabilityVerified, setAvailabilityVerified] = useState<boolean>(false);
  const [slotsError, setSlotsError] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [reconciling, setReconciling] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [reconcileNotice, setReconcileNotice] = useState<string>('');
  const [uncertain, setUncertain] = useState<UncertainRescheduleState | null>(null);

  const loadTicketRef = useRef(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!open || !booking) {
      setInitializedForId(null);
      return;
    }
    const existingPending = readPendingAdminReschedule(booking.id, getAdminCacheSessionEpoch());
    const initialDate = existingPending
      ? existingPending.targetDate
      : booking.date >= todayStr
        ? booking.date
        : todayStr;
    setTargetDate(initialDate);
    setSelectedHour(existingPending ? existingPending.targetHour : booking.hour);
    setError(existingPending ? copy.reschedule.errors.unknown : '');
    setSlotsError('');
    setReconcileNotice('');
    setUncertain(existingPending);
    setAvailabilityVerified(false);
    setInitializedForId(booking.id);
  }, [open, booking?.id, todayStr, copy.reschedule.errors.unknown]);

  const loadFreshAvailability = useCallback(
    async (date: string) => {
      if (!booking) return;
      const ticket = ++loadTicketRef.current;
      const epoch = getAdminCacheSessionEpoch();
      const isCurrent = () => ticket === loadTicketRef.current && epoch === getAdminCacheSessionEpoch();

      setLoadingSlots(true);
      setAvailabilityVerified(false);
      setSlotsError('');

      try {
        const res = await fetchAdminSlotLocksByDateRange(date, date, { forceRefresh: true });
        if (!isCurrent()) return;
        setDateLocks(res.locksByDate[date] ?? createEmptyDualChairLocks());
        setAvailabilityVerified(true);
      } catch {
        if (!isCurrent()) return;
        setDateLocks(createEmptyDualChairLocks());
        setAvailabilityVerified(false);
        setSlotsError(copy.reschedule.availabilityError);
      } finally {
        if (isCurrent()) setLoadingSlots(false);
      }
    },
    [booking, copy.reschedule.availabilityError]
  );

  useEffect(() => {
    if (!open || !booking || !targetDate || initializedForId !== booking.id) return;
    void loadFreshAvailability(targetDate);
    return () => {
      loadTicketRef.current += 1;
    };
  }, [open, booking, targetDate, initializedForId, loadFreshAvailability]);

  const hourOptions = useMemo(() => {
    if (!booking) return [];
    return evaluateRescheduleHours({
      booking,
      targetDate,
      todayStr,
      settings,
      locksByChair: dateLocks,
      nowMs,
    });
  }, [booking, targetDate, todayStr, settings, dateLocks, nowMs]);

  const availableHours = useMemo(
    () => hourOptions.filter((o) => o.available),
    [hourOptions]
  );

  const eligible = Boolean(booking && canRescheduleBooking(booking, nowMs));
  const currentEpoch = getAdminCacheSessionEpoch();
  const activeUncertain = booking
    ? readPendingAdminReschedule(booking.id, currentEpoch) ??
      (uncertain && uncertain.epoch === currentEpoch && uncertain.booking.id === booking.id
        ? uncertain
        : null)
    : null;

  const isSelectedSlotValid =
    selectedHour !== null && availableHours.some((o) => o.hour === selectedHour);

  const canConfirm =
    rescheduleEnabled &&
    eligible &&
    availabilityVerified &&
    !loadingSlots &&
    !slotsError &&
    !busy &&
    !reconciling &&
    !activeUncertain &&
    isSelectedSlotValid;

  const handleConfirm = async () => {
    if (!booking || selectedHour === null || !canConfirm || submittingRef.current) return;

    const epoch = getAdminCacheSessionEpoch();
    if (readPendingAdminReschedule(booking.id, epoch)) {
      setUncertain(readPendingAdminReschedule(booking.id, epoch));
      setError(copy.reschedule.errors.unknown);
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    setError('');
    setReconcileNotice('');

    try {
      // 1. Re-verify fresh availability immediately before RPC submission
      let freshLocks: DualChairDateLocksMap;
      try {
        const res = await fetchAdminSlotLocksByDateRange(targetDate, targetDate, {
          forceRefresh: true,
        });
        if (epoch !== getAdminCacheSessionEpoch()) return;
        freshLocks = res.locksByDate[targetDate] ?? createEmptyDualChairLocks();
        setDateLocks(freshLocks);
        setAvailabilityVerified(true);
        setSlotsError('');
      } catch {
        if (epoch !== getAdminCacheSessionEpoch()) return;
        setAvailabilityVerified(false);
        setSlotsError(copy.reschedule.availabilityError);
        setError(copy.reschedule.availabilityError);
        return;
      }

      const freshOptions = evaluateRescheduleHours({
        booking,
        targetDate,
        todayStr,
        settings,
        locksByChair: freshLocks,
        nowMs: Date.now(),
      });
      const chosen = freshOptions.find((o) => o.hour === selectedHour);
      if (!chosen || !chosen.available) {
        const reasonKey =
          chosen?.reason === 'holiday'
            ? 'holiday'
            : chosen?.reason === 'blocked'
              ? 'blocked'
              : chosen?.reason === 'occupied'
                ? 'occupied'
                : chosen?.reason === 'past'
                  ? 'past'
                  : 'out_of_hours';
        setError(copy.reschedule.errors[reasonKey]);
        return;
      }

      // 2. Final session-epoch check immediately BEFORE calling the atomic RPC
      if (epoch !== getAdminCacheSessionEpoch()) {
        setError(copy.reschedule.sessionChanged);
        return;
      }

      // 3. Call atomic PostgreSQL RPC (ZERO fallback to legacy client-side deletes/inserts)
      await rescheduleAdminBookingAtomic(booking, targetDate, selectedHour, booking.chairId);

      if (epoch !== getAdminCacheSessionEpoch()) return;
      onRescheduled();
      onClose();
    } catch (err) {
      if (epoch !== getAdminCacheSessionEpoch()) return;
      const classified = classifyRescheduleError(err);
      if (classified.uncertain) {
        const pendingRecord: PendingAdminReschedule = {
          epoch,
          booking,
          targetDate,
          targetHour: selectedHour,
          targetChair: booking.chairId,
        };
        if (savePendingAdminReschedule(pendingRecord, getAdminCacheSessionEpoch())) {
          setUncertain(pendingRecord);
        }
        setError(copy.reschedule.errors.unknown);
      } else {
        setError(copy.reschedule.errors[classified.kind]);
        // Refresh availability so any competing change is visible immediately
        void loadFreshAvailability(targetDate);
      }
    } finally {
      submittingRef.current = false;
      if (epoch === getAdminCacheSessionEpoch()) {
        setBusy(false);
      }
    }
  };

  const handleReconcile = async () => {
    if (!activeUncertain || submittingRef.current) return;
    const epoch = getAdminCacheSessionEpoch();
    submittingRef.current = true;
    setReconciling(true);
    setError('');
    setReconcileNotice('');

    try {
      const outcome = await reconcileAdminReschedule(
        activeUncertain.booking,
        activeUncertain.targetDate,
        activeUncertain.targetHour,
        activeUncertain.booking.chairId
      );
      if (epoch !== getAdminCacheSessionEpoch()) return;

      if (outcome.status === 'committed') {
        clearPendingAdminReschedule(activeUncertain.booking.id, getAdminCacheSessionEpoch());
        setUncertain(null);
        onRescheduled();
        onClose();
      } else if (outcome.status === 'unchanged') {
        clearPendingAdminReschedule(activeUncertain.booking.id, getAdminCacheSessionEpoch());
        setUncertain(null);
        setReconcileNotice(copy.reschedule.reconcileUnchanged);
        void loadFreshAvailability(targetDate);
      } else if (outcome.status === 'mismatch') {
        setError(copy.reschedule.reconcileMismatch);
      } else {
        setError(copy.reschedule.reconcileReadFailed);
      }
    } finally {
      submittingRef.current = false;
      if (epoch === getAdminCacheSessionEpoch()) {
        setReconciling(false);
      }
    }
  };

  if (!booking) {
    return (
      <AdminDialog
        open={false}
        title={copy.reschedule.title}
        closeLabel={copy.reschedule.close}
        onClose={onClose}
      >
        {null}
      </AdminDialog>
    );
  }

  const slotCount = getBookingSlotCount(booking);
  const estimatedMinutes = booking.estimatedMinutes ?? slotCount * 60;
  const controlsLocked = busy || reconciling || Boolean(activeUncertain);

  return (
    <AdminDialog
      open={open}
      title={copy.reschedule.title}
      closeLabel={copy.reschedule.close}
      onClose={() => {
        if (!busy && !reconciling) onClose();
      }}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <AdminButton variant="outline" disabled={busy || reconciling} onClick={onClose}>
            {copy.reschedule.cancelCta}
          </AdminButton>
          {activeUncertain ? (
            <AdminButton
              variant="primary"
              loading={reconciling}
              disabled={reconciling}
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => void handleReconcile()}
            >
              {copy.reschedule.reconcileCta}
            </AdminButton>
          ) : (
            <AdminButton
              variant="primary"
              loading={busy}
              disabled={!canConfirm}
              onClick={() => void handleConfirm()}
            >
              {busy ? copy.reschedule.processing : copy.reschedule.confirmCta}
            </AdminButton>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="p-3 rounded-lg bg-[#F6F7F5] border border-[#E2E8E5] text-xs space-y-1">
          <p className="font-semibold text-[#172421]">
            {booking.customerName} · {booking.referenceCode}
          </p>
          <p className="text-[#64748B]">{booking.serviceName}</p>
          <p className="text-[#0B3D2E] font-medium">
            {copy.reschedule.preservedMeta(
              booking.priceLabel,
              estimatedMinutes,
              slotCount,
              getChairLabel(booking.chairId, lang)
            )}
          </p>
        </div>

        {!rescheduleEnabled && (
          <div
            role="status"
            className="rounded-lg border border-[#FDE68A] bg-[#FEF3C7] p-3 text-xs text-[#92400E]"
          >
            {copy.reschedule.disabled}
          </div>
        )}

        {activeUncertain && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1"
          >
            <p className="font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {copy.reschedule.reconcileTitle}
            </p>
            <p>{copy.reschedule.reconcileBody}</p>
          </div>
        )}

        {reconcileNotice && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950"
          >
            {reconcileNotice}
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#172421]">
            {copy.reschedule.selectDate}
          </span>
          <input
            type="date"
            min={todayStr}
            value={targetDate}
            disabled={controlsLocked || !rescheduleEnabled}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white text-sm text-[#172421] disabled:bg-[#F6F7F5] disabled:text-[#64748B]"
          />
        </label>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#172421]">
            {copy.reschedule.selectHour}
          </span>

          {loadingSlots ? (
            <p className="text-xs text-[#64748B]">{copy.reschedule.loadingSlots}</p>
          ) : slotsError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900 space-y-2">
              <p>{slotsError}</p>
              <AdminButton
                variant="outline"
                size="sm"
                disabled={controlsLocked}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => void loadFreshAvailability(targetDate)}
              >
                {copy.reschedule.retryAvailability}
              </AdminButton>
            </div>
          ) : availableHours.length === 0 ? (
            <p className="text-xs font-medium text-[#D97706] bg-[#FEF3C7] border border-[#FDE68A] rounded-lg px-3 py-2">
              {hourOptions[0]?.reason === 'holiday'
                ? copy.reschedule.holidayReason
                : copy.reschedule.noSlots}
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {availableHours.map((opt) => {
                const active = selectedHour === opt.hour;
                return (
                  <button
                    key={opt.hour}
                    type="button"
                    disabled={controlsLocked || !rescheduleEnabled}
                    onClick={() => setSelectedHour(opt.hour)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                        : 'bg-white border-[#E2E8E5] text-[#172421] hover:bg-[#F6F7F5]'
                    }`}
                  >
                    {formatHourLabel(opt.hour)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && <AdminErrorState title={copy.reschedule.title} message={error} />}
      </div>
    </AdminDialog>
  );
};
