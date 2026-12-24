import React, { useState } from 'react';
import type { BookingRecord, ChairId } from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import type { DataFreshnessState } from '../../types';
import { buildAppointmentsCsv } from './appointmentRules';
import { AppointmentDetailDrawer } from './AppointmentDetailDrawer';
import { AppointmentFilterBar } from './AppointmentFilterBar';
import { AppointmentHeader } from './AppointmentHeader';
import { AppointmentMetrics } from './AppointmentMetrics';
import { AppointmentMobileCard } from './AppointmentMobileCard';
import { AppointmentPagination } from './AppointmentPagination';
import { AppointmentRescheduleDialog } from './AppointmentRescheduleDialog';
import { AppointmentTable } from './AppointmentTable';
import { getAppointmentsCopy } from './appointmentsI18n';
import { AppointmentFilterPresetSeed, useAppointments } from './useAppointments';

interface AppointmentsModuleProps {
  lang: PortalLanguage;
  todayStr: string;
  nowMs: number;
  refreshNonce: number;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  settings: StudioSettingsRecord;
  busyBookingId: string | null;
  seedFilter: AppointmentFilterPresetSeed | null;
  onSeedConsumed: () => void;
  onConfirmBooking: (b: BookingRecord) => void;
  onRequestRejectBooking: (b: BookingRecord) => void;
  onCompleteBooking: (b: BookingRecord) => void;
  onRequestCancelBooking: (b: BookingRecord) => void;
  onOpenWalkIn: (name?: string, phone?: string, chairId?: ChairId) => void;
  onViewInCalendar?: (booking: BookingRecord) => void;
  onMutated: () => void;
  onToast: (msg: string) => void;
}

export const AppointmentsModule: React.FC<AppointmentsModuleProps> = ({
  lang,
  todayStr,
  nowMs,
  refreshNonce,
  freshnessState,
  lastSyncedAtMs,
  settings,
  busyBookingId,
  seedFilter,
  onSeedConsumed,
  onConfirmBooking,
  onRequestRejectBooking,
  onCompleteBooking,
  onRequestCancelBooking,
  onOpenWalkIn,
  onViewInCalendar,
  onMutated,
  onToast,
}) => {
  const copy = getAppointmentsCopy(lang);
  const state = useAppointments({
    todayStr,
    nowMs,
    refreshNonce,
    seedFilter,
    onSeedConsumed,
  });

  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null);
  const rescheduleTarget = rescheduleTargetId
    ? state.rows.find((r) => r.id === rescheduleTargetId) ?? null
    : null;

  const scopeLabel = `${copy.datePresets[state.preset]} (${state.dateBounds.startDate} – ${state.dateBounds.endDate})`;

  const handleExportCsv = () => {
    const csv = buildAppointmentsCsv({
      bookings: state.rows,
      scopeLabel,
      totalCount: state.totalCount,
      includePhone: false,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beblush-appointments-${state.dateBounds.startDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    if (state.totalCount > state.rows.length) {
      onToast(copy.table.partialExportNote(state.rows.length, state.totalCount));
    } else {
      onToast(copy.table.fullExportNote(state.rows.length));
    }
  };

  return (
    <div className="space-y-4">
      <AppointmentHeader
        lang={lang}
        todayStr={todayStr}
        freshnessState={freshnessState}
        lastSyncedAtMs={lastSyncedAtMs}
        canExport={state.hasLoaded && !state.loading && !state.error && state.rows.length > 0}
        onRefresh={state.retryLoad}
        onExportCsv={handleExportCsv}
        onNewBooking={() => onOpenWalkIn()}
      />

      <AppointmentMetrics
        lang={lang}
        metrics={state.metrics}
        scopeLabel={scopeLabel}
        loading={state.loading}
        hasError={Boolean(state.error)}
      />

      <AppointmentFilterBar
        lang={lang}
        preset={state.preset}
        customStart={state.customStart}
        customEnd={state.customEnd}
        statusFilter={state.statusFilter}
        chairFilter={state.chairFilter}
        sourceFilter={state.sourceFilter}
        searchInput={state.searchInput}
        activeFilterCount={state.activeFilterCount}
        onChangePreset={state.setPreset}
        onChangeCustomStart={state.setCustomStart}
        onChangeCustomEnd={state.setCustomEnd}
        onChangeStatus={state.setStatusFilter}
        onChangeChair={state.setChairFilter}
        onChangeSource={state.setSourceFilter}
        onChangeSearch={state.setSearchInput}
        onClearFilters={state.clearFilters}
      />

      {/* Desktop Dense Table */}
      <div className="hidden md:block">
        <AppointmentTable
          lang={lang}
          bookings={state.rows}
          todayStr={todayStr}
          nowMs={nowMs}
          loading={state.loading}
          error={state.error}
          busyBookingId={busyBookingId}
          onRetry={state.retryLoad}
          onConfirm={onConfirmBooking}
          onReject={onRequestRejectBooking}
          onComplete={onCompleteBooking}
          onCancel={onRequestCancelBooking}
          onReschedule={(b) => setRescheduleTargetId(b.id)}
          onRebook={(b) => onOpenWalkIn(b.customerName, b.customerPhone, b.chairId)}
          onViewDetails={(b) => state.setSelectedBookingId(b.id)}
        />
      </div>

      {/* Mobile Touch Cards */}
      <div className="md:hidden space-y-3">
        {state.rows.length === 0 ? (
          <AppointmentTable
            lang={lang}
            bookings={state.rows}
            todayStr={todayStr}
            nowMs={nowMs}
            loading={state.loading}
            error={state.error}
            busyBookingId={busyBookingId}
            onRetry={state.retryLoad}
            onConfirm={onConfirmBooking}
            onReject={onRequestRejectBooking}
            onComplete={onCompleteBooking}
            onCancel={onRequestCancelBooking}
            onReschedule={(b) => setRescheduleTargetId(b.id)}
            onRebook={(b) => onOpenWalkIn(b.customerName, b.customerPhone, b.chairId)}
            onViewDetails={(b) => state.setSelectedBookingId(b.id)}
          />
        ) : (
          state.rows.map((b) => (
            <AppointmentMobileCard
              key={b.id}
              lang={lang}
              booking={b}
              todayStr={todayStr}
              nowMs={nowMs}
              busyBookingId={busyBookingId}
              onConfirm={onConfirmBooking}
              onReject={onRequestRejectBooking}
              onComplete={onCompleteBooking}
              onCancel={onRequestCancelBooking}
              onReschedule={(bk) => setRescheduleTargetId(bk.id)}
              onRebook={(bk) => onOpenWalkIn(bk.customerName, bk.customerPhone, bk.chairId)}
              onViewDetails={(bk) => state.setSelectedBookingId(bk.id)}
            />
          ))
        )}
      </div>

      <AppointmentPagination
        lang={lang}
        page={state.page}
        pageSize={state.pageSize}
        totalCount={state.totalCount}
        rowCount={state.rows.length}
        hasMore={state.hasMore}
        onPageChange={state.setPage}
      />

      <AppointmentDetailDrawer
        open={Boolean(state.selectedBookingId)}
        lang={lang}
        booking={state.selectedBooking}
        todayStr={todayStr}
        nowMs={nowMs}
        busyBookingId={busyBookingId}
        onClose={() => state.setSelectedBookingId(null)}
        onConfirm={onConfirmBooking}
        onReject={onRequestRejectBooking}
        onComplete={onCompleteBooking}
        onCancel={onRequestCancelBooking}
        onReschedule={(b) => setRescheduleTargetId(b.id)}
        onRebook={(b) => onOpenWalkIn(b.customerName, b.customerPhone, b.chairId)}
        onViewInCalendar={onViewInCalendar}
      />

      <AppointmentRescheduleDialog
        open={Boolean(rescheduleTarget)}
        lang={lang}
        booking={rescheduleTarget}
        todayStr={todayStr}
        nowMs={nowMs}
        settings={settings}
        onClose={() => setRescheduleTargetId(null)}
        onRescheduled={() => {
          onToast(copy.reschedule.success);
          onMutated();
        }}
      />
    </div>
  );
};
