import React, { useState } from 'react';
import { Filter, Search, X } from 'lucide-react';
import type { BookingRecord, ChairId } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, AdminDrawer } from '../../components/ui';
import type { AppointmentDatePreset } from './appointmentRules';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentFilterBarProps {
  lang: PortalLanguage;
  preset: AppointmentDatePreset;
  customStart: string;
  customEnd: string;
  statusFilter: BookingRecord['status'] | 'all';
  chairFilter: ChairId | 'all';
  sourceFilter: BookingRecord['source'] | 'all';
  searchInput: string;
  activeFilterCount: number;
  onChangePreset: (p: AppointmentDatePreset) => void;
  onChangeCustomStart: (v: string) => void;
  onChangeCustomEnd: (v: string) => void;
  onChangeStatus: (v: BookingRecord['status'] | 'all') => void;
  onChangeChair: (v: ChairId | 'all') => void;
  onChangeSource: (v: BookingRecord['source'] | 'all') => void;
  onChangeSearch: (v: string) => void;
  onClearFilters: () => void;
}

const PRESETS: AppointmentDatePreset[] = ['today', 'tomorrow', 'upcoming', 'history', 'custom'];

export const AppointmentFilterBar: React.FC<AppointmentFilterBarProps> = ({
  lang,
  preset,
  customStart,
  customEnd,
  statusFilter,
  chairFilter,
  sourceFilter,
  searchInput,
  activeFilterCount,
  onChangePreset,
  onChangeCustomStart,
  onChangeCustomEnd,
  onChangeStatus,
  onChangeChair,
  onChangeSource,
  onChangeSearch,
  onClearFilters,
}) => {
  const copy = getAppointmentsCopy(lang);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const renderSelects = (mobile = false) => (
    <div className={mobile ? 'space-y-3' : 'flex flex-wrap items-center gap-2'}>
      <select
        aria-label={copy.allStatuses}
        value={statusFilter}
        onChange={(e) => onChangeStatus(e.target.value as BookingRecord['status'] | 'all')}
        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white text-xs font-medium text-[#172421] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] w-full sm:w-auto"
      >
        <option value="all">{copy.allStatuses}</option>
        <option value="held">{copy.statuses.held}</option>
        <option value="confirmed">{copy.statuses.confirmed}</option>
        <option value="completed">{copy.statuses.completed}</option>
        <option value="cancelled">{copy.statuses.cancelled}</option>
        <option value="rejected">{copy.statuses.rejected}</option>
      </select>

      <select
        aria-label={copy.allResources}
        value={chairFilter}
        onChange={(e) => onChangeChair(e.target.value as ChairId | 'all')}
        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white text-xs font-medium text-[#172421] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] w-full sm:w-auto"
      >
        <option value="all">{copy.allResources}</option>
        <option value="salon">{lang === 'ta' ? 'சலூன் இருக்கை' : 'Salon Chair'}</option>
        <option value="bridal">{lang === 'ta' ? 'மணப்பெண் அறை' : 'Bridal Suite'}</option>
      </select>

      <select
        aria-label={copy.allSources}
        value={sourceFilter}
        onChange={(e) => onChangeSource(e.target.value as BookingRecord['source'] | 'all')}
        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white text-xs font-medium text-[#172421] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] w-full sm:w-auto"
      >
        <option value="all">{copy.allSources}</option>
        <option value="online">{copy.sources.online}</option>
        <option value="walkin">{copy.sources.walkin}</option>
        <option value="waitlist">{copy.sources.waitlist}</option>
      </select>
    </div>
  );

  return (
    <AdminCard className="p-3.5 sm:p-4 space-y-3">
      {/* Row 1: Search + Mobile Filter Trigger */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-3 py-2 rounded-lg border border-[#E2E8E5] bg-[#F6F7F5] focus:bg-white text-sm text-[#172421] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]"
          />
        </div>

        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="md:hidden min-h-[44px] px-3 rounded-lg border border-[#E2E8E5] bg-white text-xs font-semibold text-[#172421] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Filter className="w-4 h-4 text-[#0B3D2E]" />
          <span>{copy.filters}</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#0B3D2E] text-white text-[10px] font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>

        {activeFilterCount > 0 && (
          <AdminButton
            variant="ghost"
            size="sm"
            icon={<X className="w-3.5 h-3.5" />}
            onClick={onClearFilters}
            className="hidden md:inline-flex"
          >
            {copy.clearFilters} ({activeFilterCount})
          </AdminButton>
        )}
      </div>

      {/* Row 2: Date Presets + Desktop Selects */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Date presets">
          {PRESETS.map((p) => {
            const active = preset === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onChangePreset(p)}
                aria-pressed={active}
                className={`min-h-[38px] sm:min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                    : 'bg-white border-[#E2E8E5] text-[#172421] hover:bg-[#F6F7F5]'
                }`}
              >
                {copy.datePresets[p]}
              </button>
            );
          })}
        </div>

        <div className="hidden md:block">{renderSelects(false)}</div>
      </div>

      {/* Custom Date Bounds */}
      {preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <label className="text-xs font-medium text-[#64748B] flex items-center gap-1.5">
            <span>{copy.fromDate}</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => onChangeCustomStart(e.target.value)}
              className="min-h-[38px] px-2.5 py-1 rounded-lg border border-[#E2E8E5] bg-white text-xs text-[#172421]"
            />
          </label>
          <label className="text-xs font-medium text-[#64748B] flex items-center gap-1.5">
            <span>{copy.toDate}</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => onChangeCustomEnd(e.target.value)}
              className="min-h-[38px] px-2.5 py-1 rounded-lg border border-[#E2E8E5] bg-white text-xs text-[#172421]"
            />
          </label>
        </div>
      )}

      {/* Mobile Filter Sheet */}
      <AdminDrawer
        open={mobileFilterOpen}
        title={copy.filters}
        closeLabel={copy.drawer.close}
        onClose={() => setMobileFilterOpen(false)}
        footer={
          <div className="flex items-center justify-between gap-2">
            <AdminButton variant="outline" onClick={onClearFilters}>
              {copy.clearFilters}
            </AdminButton>
            <AdminButton variant="primary" onClick={() => setMobileFilterOpen(false)}>
              {lang === 'ta' ? 'பயன்படுத்து' : 'Apply'}
            </AdminButton>
          </div>
        }
      >
        <div className="space-y-4">
          {renderSelects(true)}
        </div>
      </AdminDrawer>
    </AdminCard>
  );
};
