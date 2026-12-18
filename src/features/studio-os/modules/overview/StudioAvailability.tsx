import React from 'react';
import { ArrowRight, CalendarCheck, Lock, Unlock } from 'lucide-react';
import { ChairId, formatHourLabel } from '../../../../lib/bookingService';
import { formatChairWindowLabel, StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, AdminStatusBadge } from '../../components/ui';
import { getOverviewCopy } from './overviewI18n';
import type { ChairAvailabilitySummary, SlotOccupancyKind } from './overviewMetrics';

interface StudioAvailabilityProps {
  lang: PortalLanguage;
  settings: StudioSettingsRecord;
  salonSummary: ChairAvailabilitySummary;
  bridalSummary: ChairAvailabilitySummary;
  togglingKey: string | null;
  todayStr: string;
  onToggleChairHour: (chairId: ChairId, hour: number) => void;
  onViewCalendar: () => void;
}

function getSlotPillClasses(state: SlotOccupancyKind): string {
  switch (state) {
    case 'available':
      return 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer';
    case 'blocked':
      return 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer';
    case 'confirmed':
      return 'bg-[#0B3D2E] border-[#0B3D2E] text-white cursor-default';
    case 'held':
      return 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309] cursor-default';
    case 'holiday':
      return 'bg-[#FAF5EB] border-[#E7D8BA] text-[#9A7738] cursor-default';
    case 'past':
    default:
      return 'bg-[#F6F7F5] border-[#E2E8E5] text-[#94A3B8] cursor-default';
  }
}

export const StudioAvailability: React.FC<StudioAvailabilityProps> = ({
  lang,
  settings,
  salonSummary,
  bridalSummary,
  togglingKey,
  todayStr,
  onToggleChairHour,
  onViewCalendar,
}) => {
  const copy = getOverviewCopy(lang);
  const summaries = [
    { title: copy.availability.salonChair, data: salonSummary },
    { title: copy.availability.bridalSuite, data: bridalSummary },
  ];

  return (
    <AdminCard className="p-0 overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8E5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarCheck className="w-4 h-4 text-[#0B3D2E]" />
          <h3 className="text-base font-semibold text-[#172421]">{copy.availability.title}</h3>
        </div>
        <AdminButton
          variant="ghost"
          size="sm"
          icon={<ArrowRight className="w-3.5 h-3.5" />}
          onClick={onViewCalendar}
        >
          {copy.availability.viewCalendar}
        </AdminButton>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {summaries.map(({ title, data }) => {
          const windowLabel =
            data.chairId === 'bridal'
              ? formatChairWindowLabel(settings.bridalOpenHour, settings.bridalCloseHour)
              : formatChairWindowLabel(settings.salonOpenHour, settings.salonCloseHour);
          return (
            <div
              key={data.chairId}
              className="p-4 rounded-xl border border-[#E2E8E5] bg-[#FAFBF9] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-[#172421]">{title}</h4>
                  <p className="text-xs text-[#64748B]">
                    {copy.availability.operatingHours}: {windowLabel}
                  </p>
                </div>
                {data.isHoliday ? (
                  <AdminStatusBadge tone="gold" label={copy.availability.holidayClosed} />
                ) : (
                  <AdminStatusBadge
                    tone={data.remainingBookableHours > 0 ? 'success' : 'warning'}
                    label={`${copy.availability.utilization}: ${data.capacityUtilizationPct}%`}
                  />
                )}
              </div>

              {data.isHoliday ? (
                <p className="text-xs font-medium text-[#9A7738] bg-[#FAF5EB] border border-[#E7D8BA] rounded-lg px-3 py-2">
                  {data.holidayLabel}
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white border border-[#E2E8E5]">
                      <p className="text-[11px] text-[#64748B]">
                        {copy.availability.remainingHours}
                      </p>
                      <p className="text-sm font-semibold text-[#15803D] tabular-nums">
                        {copy.availability.hoursUnit(data.remainingBookableHours)}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#E2E8E5]">
                      <p className="text-[11px] text-[#64748B]">{copy.availability.reservedHours}</p>
                      <p className="text-sm font-semibold text-[#172421] tabular-nums">
                        {copy.availability.hoursUnit(data.reservedHours)}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#E2E8E5]">
                      <p className="text-[11px] text-[#64748B]">{copy.availability.blockedHours}</p>
                      <p className="text-sm font-semibold text-[#DC2626] tabular-nums">
                        {copy.availability.hoursUnit(data.blockedHours)}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#64748B]">
                    {copy.availability.nextOpen}:{' '}
                    <span className="font-semibold text-[#172421]">
                      {data.nextAvailableHour !== null
                        ? formatHourLabel(data.nextAvailableHour)
                        : copy.availability.noneOpen}
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {data.slotStates.map(({ hour, state }) => {
                      const toggleKey = `${todayStr}_${data.chairId}_${hour}`;
                      const isToggleable = state === 'available' || state === 'blocked';
                      const isBusy = togglingKey === toggleKey;
                      const stateLabel = copy.availability.states[state];
                      return (
                        <button
                          key={hour}
                          type="button"
                          disabled={!isToggleable || isBusy}
                          onClick={() => isToggleable && onToggleChairHour(data.chairId, hour)}
                          title={`${formatHourLabel(hour)} — ${stateLabel}`}
                          className={`min-h-[34px] px-2 py-1 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${getSlotPillClasses(
                            state
                          )}`}
                        >
                          <span>{formatHourLabel(hour)}</span>
                          {state === 'blocked' && <Lock className="w-3 h-3" />}
                          {state === 'available' && <Unlock className="w-3 h-3 opacity-60" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-4 sm:px-5 py-2.5 bg-[#F6F7F5] border-t border-[#E2E8E5] text-[11px] text-[#64748B]">
        {copy.availability.durationNote}
      </div>
    </AdminCard>
  );
};
