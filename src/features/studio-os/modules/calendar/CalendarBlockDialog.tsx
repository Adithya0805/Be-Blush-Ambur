import React, { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import {
  BookingRecord,
  ChairId,
  DualChairDateLocksMap,
  formatHourLabel,
  formatPrettyDate,
} from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDialog } from '../../components/ui';
import { getCalendarCopy } from './calendarI18n';
import { buildChairTimeline } from './calendarRules';

interface CalendarBlockDialogProps {
  open: boolean;
  lang: PortalLanguage;
  selectedDate: string;
  todayStr: string;
  nowMs: number;
  settings: StudioSettingsRecord;
  bookings: BookingRecord[];
  locksForDate: DualChairDateLocksMap | undefined;
  dataReady: boolean;
  togglingKey: string | null;
  onClose: () => void;
  onToggleChairHour: (
    date: string,
    chairId: ChairId,
    hour: number,
    currentlyBlocked: boolean
  ) => void;
  onRequestBatchChairBlock: (
    date: string,
    chairId: ChairId,
    mode: 'block_open' | 'unblock_all',
    locks: Record<number, any>
  ) => void;
}

export const CalendarBlockDialog: React.FC<CalendarBlockDialogProps> = ({
  open,
  lang,
  selectedDate,
  todayStr,
  nowMs,
  settings,
  bookings,
  locksForDate,
  dataReady,
  togglingKey,
  onClose,
  onToggleChairHour,
  onRequestBatchChairBlock,
}) => {
  const copy = getCalendarCopy(lang);
  const [chairId, setChairId] = useState<ChairId>('salon');

  const timeline = buildChairTimeline({
    chairId,
    dateStr: selectedDate,
    todayStr,
    settings,
    bookings,
    locksForDate,
    dataReady,
    nowMs,
  });

  const chairLocks = locksForDate?.[chairId] ?? {};
  const openCount = timeline.filter((s) => s.state === 'available').length;
  const blockedCount = timeline.filter((s) => s.state === 'blocked').length;

  return (
    <AdminDialog
      open={open}
      title={`${copy.blockDialog.title} · ${formatPrettyDate(selectedDate, lang)}`}
      closeLabel={copy.blockDialog.close}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {openCount > 0 && (
              <AdminButton
                variant="danger"
                size="sm"
                onClick={() => {
                  onClose();
                  onRequestBatchChairBlock(selectedDate, chairId, 'block_open', chairLocks);
                }}
              >
                {copy.blockDialog.blockAllOpen}
              </AdminButton>
            )}
            {blockedCount > 0 && (
              <AdminButton
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onRequestBatchChairBlock(selectedDate, chairId, 'unblock_all', chairLocks);
                }}
              >
                {copy.blockDialog.unblockAll}
              </AdminButton>
            )}
          </div>
          <AdminButton variant="outline" size="sm" onClick={onClose}>
            {copy.blockDialog.close}
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(['salon', 'bridal'] as ChairId[]).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChairId(ch)}
              className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                chairId === ch
                  ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                  : 'bg-white border-[#E2E8E5] text-[#172421]'
              }`}
            >
              {ch === 'salon' ? copy.resources.salon : copy.resources.bridal}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#64748B]">{copy.blockDialog.hourListHint}</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {timeline.map((slot) => {
            const isToggleable = slot.state === 'available' || slot.state === 'blocked';
            const busy = togglingKey === `${selectedDate}_${chairId}_${slot.hour}`;
            return (
              <button
                key={slot.hour}
                type="button"
                disabled={!isToggleable || busy}
                onClick={() =>
                  isToggleable &&
                  onToggleChairHour(selectedDate, chairId, slot.hour, slot.state === 'blocked')
                }
                className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-1 ${
                  slot.state === 'available'
                    ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D] cursor-pointer'
                    : slot.state === 'blocked'
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626] cursor-pointer'
                    : 'bg-[#F6F7F5] border-[#E2E8E5] text-[#94A3B8] cursor-not-allowed'
                }`}
              >
                <span>{formatHourLabel(slot.hour)}</span>
                {slot.state === 'blocked' ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : slot.state === 'available' ? (
                  <Unlock className="w-3.5 h-3.5 opacity-60" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </AdminDialog>
  );
};
