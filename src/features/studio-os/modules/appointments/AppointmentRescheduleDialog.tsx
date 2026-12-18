import React, { useEffect, useMemo, useState } from 'react';
import {
  BookingRecord,
  createEmptyDualChairLocks,
  DualChairDateLocksMap,
  fetchAdminSlotLocksByDateRange,
  formatHourLabel,
  getBookingSlotCount,
  rescheduleAdminBooking,
} from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDialog, AdminErrorState } from '../../components/ui';
import { evaluateRescheduleHours } from './appointmentRules';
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
  const [targetDate, setTargetDate] = useState<string>(todayStr);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [dateLocks, setDateLocks] = useState<DualChairDateLocksMap>(() =>
    createEmptyDualChairLocks()
  );
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!open || !booking) return;
    setTargetDate(booking.date >= todayStr ? booking.date : todayStr);
    setSelectedHour(booking.hour);
    setError('');
  }, [open, booking, todayStr]);

  useEffect(() => {
    if (!open || !booking || !targetDate) return;
    let active = true;
    setLoadingSlots(true);
    setError('');
    void fetchAdminSlotLocksByDateRange(targetDate, targetDate, { forceRefresh: true })
      .then((res) => {
        if (!active) return;
        setDateLocks(res.locksByDate[targetDate] ?? createEmptyDualChairLocks());
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : copy.reschedule.noSlots);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [open, booking, targetDate, copy.reschedule.noSlots]);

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

  const handleConfirm = async () => {
    if (!booking || selectedHour === null) return;
    setBusy(true);
    setError('');
    try {
      await rescheduleAdminBooking(booking, targetDate, selectedHour);
      onRescheduled();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reschedule booking.');
    } finally {
      setBusy(false);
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

  return (
    <AdminDialog
      open={open}
      title={copy.reschedule.title}
      closeLabel={copy.reschedule.close}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <AdminButton variant="outline" disabled={busy} onClick={onClose}>
            {copy.reschedule.cancelCta}
          </AdminButton>
          <AdminButton
            variant="primary"
            loading={busy}
            disabled={
              loadingSlots ||
              selectedHour === null ||
              !availableHours.some((o) => o.hour === selectedHour)
            }
            onClick={() => void handleConfirm()}
          >
            {copy.reschedule.confirmCta}
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="p-3 rounded-lg bg-[#F6F7F5] border border-[#E2E8E5] text-xs space-y-1">
          <p className="font-semibold text-[#172421]">
            {booking.customerName} · {booking.referenceCode}
          </p>
          <p className="text-[#64748B]">
            {booking.serviceName} ({getBookingSlotCount(booking)} hr)
          </p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#172421]">
            {copy.reschedule.selectDate}
          </span>
          <input
            type="date"
            min={todayStr}
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white text-sm text-[#172421]"
          />
        </label>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#172421]">
            {copy.reschedule.selectHour}
          </span>

          {loadingSlots ? (
            <p className="text-xs text-[#64748B]">{copy.reschedule.loadingSlots}</p>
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
                    onClick={() => setSelectedHour(opt.hour)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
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
