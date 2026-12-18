import React from 'react';
import { ChevronLeft, ChevronRight, Lock, Plus, RefreshCw } from 'lucide-react';
import { formatPrettyDate } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, DataFreshnessIndicator } from '../../components/ui';
import type { DataFreshnessState } from '../../types';
import { getCalendarCopy } from './calendarI18n';
import type { CalendarResourceFilter, CalendarViewMode } from './calendarRules';

interface CalendarToolbarProps {
  lang: PortalLanguage;
  viewMode: CalendarViewMode;
  selectedDate: string;
  resourceFilter: CalendarResourceFilter;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  onChangeView: (v: CalendarViewMode) => void;
  onChangeDate: (d: string) => void;
  onChangeResource: (r: CalendarResourceFilter) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onRefresh: () => void;
  onOpenBlockDialog: () => void;
  onNewBooking: () => void;
}

const VIEW_MODES: CalendarViewMode[] = ['day', 'week', 'month', 'agenda'];
const RESOURCES: CalendarResourceFilter[] = ['all', 'salon', 'bridal'];

export const CalendarToolbar: React.FC<CalendarToolbarProps> = ({
  lang,
  viewMode,
  selectedDate,
  resourceFilter,
  freshnessState,
  lastSyncedAtMs,
  onChangeView,
  onChangeDate,
  onChangeResource,
  onPrev,
  onNext,
  onToday,
  onRefresh,
  onOpenBlockDialog,
  onNewBooking,
}) => {
  const copy = getCalendarCopy(lang);

  return (
    <AdminCard className="p-3.5 sm:p-4 space-y-3">
      {/* Top Row: Title + Freshness + Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold text-[#172421] tracking-tight">
            {copy.title}
          </h2>
          <p className="text-xs text-[#64748B]">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <DataFreshnessIndicator
            lang={lang}
            state={freshnessState}
            lastSyncedAtMs={lastSyncedAtMs}
            onRefresh={onRefresh}
          />
          <AdminButton
            variant="outline"
            size="sm"
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={onRefresh}
          >
            {copy.refresh}
          </AdminButton>
          <AdminButton
            variant="outline"
            size="sm"
            icon={<Lock className="w-3.5 h-3.5" />}
            onClick={onOpenBlockDialog}
          >
            {copy.blockTime}
          </AdminButton>
          <AdminButton
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={onNewBooking}
          >
            {copy.newBooking}
          </AdminButton>
        </div>
      </div>

      {/* Bottom Row: Date Navigation + View Switcher + Resource Filter */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 pt-2 border-t border-[#E2E8E5]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-[#E2E8E5] bg-white overflow-hidden">
            <button
              type="button"
              onClick={onPrev}
              aria-label={copy.prev}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-[#F6F7F5] text-[#172421] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToday}
              className="min-h-[40px] px-3 text-xs font-semibold text-[#0B3D2E] hover:bg-[#F6F7F5] border-x border-[#E2E8E5] cursor-pointer"
            >
              {copy.today}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label={copy.next}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-[#F6F7F5] text-[#172421] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <input
            type="date"
            aria-label={formatPrettyDate(selectedDate, lang)}
            value={selectedDate}
            onChange={(e) => e.target.value && onChangeDate(e.target.value)}
            className="min-h-[40px] px-2.5 py-1 rounded-lg border border-[#E2E8E5] bg-white text-xs font-medium text-[#172421]"
          />

          <span className="text-xs font-semibold text-[#172421] hidden sm:inline">
            {formatPrettyDate(selectedDate, lang)} (IST)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-[#E2E8E5] bg-[#F6F7F5] p-0.5"
            role="group"
            aria-label="Calendar view mode"
          >
            {VIEW_MODES.map((m) => {
              const active = viewMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeView(m)}
                  aria-pressed={active}
                  className={`min-h-[36px] px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    active ? 'bg-[#0B3D2E] text-white' : 'text-[#64748B] hover:text-[#172421]'
                  }`}
                >
                  {copy.views[m]}
                </button>
              );
            })}
          </div>

          <select
            aria-label={copy.resources.all}
            value={resourceFilter}
            onChange={(e) => onChangeResource(e.target.value as CalendarResourceFilter)}
            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white text-xs font-medium text-[#172421]"
          >
            {RESOURCES.map((r) => (
              <option key={r} value={r}>
                {copy.resources[r]}
              </option>
            ))}
          </select>
        </div>
      </div>
    </AdminCard>
  );
};
