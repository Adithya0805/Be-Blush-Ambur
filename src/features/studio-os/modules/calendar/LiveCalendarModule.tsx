import React, { useState } from 'react';
import {
  BookingRecord,
  ChairId,
  SlotLockRecord,
} from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard, AdminErrorState, AdminSkeleton } from '../../components/ui';
import type { DataFreshnessState } from '../../types';
import { AppointmentDetailDrawer } from '../appointments/AppointmentDetailDrawer';
import { AppointmentRescheduleDialog } from '../appointments/AppointmentRescheduleDialog';
import { getAppointmentsCopy } from '../appointments/appointmentsI18n';
import { CalendarAgendaView } from './CalendarAgendaView';
import { CalendarBlockDialog } from './CalendarBlockDialog';
import { CalendarDayView } from './CalendarDayView';
import { CalendarLegend } from './CalendarLegend';
import { CalendarMonthView } from './CalendarMonthView';
import { CalendarToolbar } from './CalendarToolbar';
import { CalendarWeekView } from './CalendarWeekView';
import { getCalendarCopy } from './calendarI18n';
import { CalendarSeedNavigation, useStudioCalendar } from './useStudioCalendar';

interface LiveCalendarModuleProps {
  lang: PortalLanguage;
  todayStr: string;
  nowMs: number;
  refreshNonce: number;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  settings: StudioSettingsRecord;
  busyBookingId: string | null;
  togglingKey: string | null;
  seedNavigation: CalendarSeedNavigation | null;
  onSeedConsumed: () => void;
  onConfirmBooking: (b: BookingRecord) => void;
  onRequestRejectBooking: (b: BookingRecord) => void;
  onCompleteBooking: (b: BookingRecord) => void;
  onRequestCancelBooking: (b: BookingRecord) => void;
  onToggleChairHour: (
    date: string,
    chairId: ChairId,
    hour: number,
    existingSlotKey?: string,
    currentlyBlocked?: boolean
  ) => void;
  onRequestBatchChairBlock: (
    date: string,
    chairId: ChairId,
    mode: 'block_open' | 'unblock_all',
    locks: Record<number, SlotLockRecord>
  ) => void;
  onOpenWalkInOnDate: (
    date: string,
    chairId?: ChairId,
    hour?: number | null,
    name?: string,
    phone?: string
  ) => void;
  onMutated?: () => void;
  onToast?: (msg: string) => void;
}

export const LiveCalendarModule: React.FC<LiveCalendarModuleProps> = ({
  lang,
  todayStr,
  nowMs,
  refreshNonce,
  freshnessState,
  lastSyncedAtMs,
  settings,
  busyBookingId,
  togglingKey,
  seedNavigation,
  onSeedConsumed,
  onConfirmBooking,
  onRequestRejectBooking,
  onCompleteBooking,
  onRequestCancelBooking,
  onToggleChairHour,
  onRequestBatchChairBlock,
  onOpenWalkInOnDate,
  onMutated,
  onToast,
}) => {
  const copy = getCalendarCopy(lang);
  const apptCopy = getAppointmentsCopy(lang);
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingRecord | null>(null);
  const cal = useStudioCalendar({
    todayStr,
    refreshNonce,
    seedNavigation,
    onSeedConsumed,
  });

  const effectiveFreshness: DataFreshnessState = cal.error
    ? 'error'
    : !cal.dataReady
    ? 'refreshing'
    : cal.fromCache
    ? 'cached'
    : freshnessState;

  // Treat cached or incomplete occupancy as unverified when displaying live availability
  const isVerifiedAvailability = cal.dataReady && !cal.fromCache;

  const selectedLocks = cal.locksByDate[cal.selectedDate];

  const handleToggleHour = (
    date: string,
    chairId: ChairId,
    hour: number,
    currentlyBlocked: boolean
  ) => {
    const existing = cal.locksByDate[date]?.[chairId]?.[hour];
    onToggleChairHour(date, chairId, hour, existing?.slotKey, currentlyBlocked);
  };

  return (
    <div className="space-y-4">
      <CalendarToolbar
        lang={lang}
        viewMode={cal.viewMode}
        selectedDate={cal.selectedDate}
        resourceFilter={cal.resourceFilter}
        freshnessState={effectiveFreshness}
        lastSyncedAtMs={lastSyncedAtMs}
        onChangeView={cal.setViewMode}
        onChangeDate={cal.setSelectedDate}
        onChangeResource={cal.setResourceFilter}
        onPrev={cal.goPrev}
        onNext={cal.goNext}
        onToday={cal.goToday}
        onRefresh={cal.refresh}
        onOpenBlockDialog={() => cal.setBlockDialogOpen(true)}
        onNewBooking={() =>
          onOpenWalkInOnDate(
            cal.selectedDate,
            cal.resourceFilter === 'all' ? 'salon' : cal.resourceFilter,
            null
          )
        }
      />

      <CalendarLegend lang={lang} />

      {cal.isTruncated && (
        <AdminCard className="p-3 border-[#FDE68A] bg-[#FEF3C7] text-xs font-medium text-[#92400E]">
          {copy.truncatedWarning}
        </AdminCard>
      )}

      {cal.error ? (
        <AdminErrorState
          title={copy.syncErrorTitle}
          message={cal.error}
          onRetry={cal.refresh}
          retryLabel={copy.retry}
        />
      ) : cal.loading && !cal.dataReady ? (
        <AdminCard>
          <AdminSkeleton rows={6} />
        </AdminCard>
      ) : (
        <>
          {cal.viewMode === 'day' && (
            <CalendarDayView
              lang={lang}
              selectedDate={cal.selectedDate}
              todayStr={todayStr}
              nowMs={nowMs}
              resourceFilter={cal.resourceFilter}
              settings={settings}
              bookings={cal.bookings}
              locksForDate={selectedLocks}
              dataReady={isVerifiedAvailability}
              onSelectBooking={(b) => cal.setSelectedBookingId(b.id)}
              onQuickBook={(date, chairId, hour) => onOpenWalkInOnDate(date, chairId, hour)}
              onToggleBlock={handleToggleHour}
            />
          )}

          {cal.viewMode === 'week' && (
            <CalendarWeekView
              lang={lang}
              dates={cal.dateBounds.dates}
              selectedDate={cal.selectedDate}
              todayStr={todayStr}
              nowMs={nowMs}
              resourceFilter={cal.resourceFilter}
              settings={settings}
              bookings={cal.bookings}
              onSelectDate={cal.setSelectedDate}
              onOpenDayView={(d) => {
                cal.setSelectedDate(d);
                cal.setViewMode('day');
              }}
              onSelectBooking={(b) => cal.setSelectedBookingId(b.id)}
            />
          )}

          {cal.viewMode === 'month' && (
            <CalendarMonthView
              lang={lang}
              selectedDate={cal.selectedDate}
              todayStr={todayStr}
              nowMs={nowMs}
              resourceFilter={cal.resourceFilter}
              settings={settings}
              bookings={cal.bookings}
              onOpenDayView={(d) => {
                cal.setSelectedDate(d);
                cal.setViewMode('day');
              }}
            />
          )}

          {cal.viewMode === 'agenda' && (
            <CalendarAgendaView
              lang={lang}
              selectedDate={cal.selectedDate}
              todayStr={todayStr}
              nowMs={nowMs}
              resourceFilter={cal.resourceFilter}
              settings={settings}
              bookings={cal.bookings}
              locksForDate={selectedLocks}
              dataReady={isVerifiedAvailability}
              onSelectBooking={(b) => cal.setSelectedBookingId(b.id)}
              onQuickBook={(date, chairId, hour) => onOpenWalkInOnDate(date, chairId, hour)}
              onToggleBlock={handleToggleHour}
            />
          )}
        </>
      )}

      <CalendarBlockDialog
        open={cal.blockDialogOpen}
        lang={lang}
        selectedDate={cal.selectedDate}
        todayStr={todayStr}
        nowMs={nowMs}
        settings={settings}
        bookings={cal.bookings}
        locksForDate={selectedLocks}
        dataReady={cal.dataReady}
        togglingKey={togglingKey}
        onClose={() => cal.setBlockDialogOpen(false)}
        onToggleChairHour={handleToggleHour}
        onRequestBatchChairBlock={onRequestBatchChairBlock}
      />

      <AppointmentDetailDrawer
        open={Boolean(cal.selectedBookingId)}
        lang={lang}
        booking={cal.selectedBooking}
        todayStr={todayStr}
        nowMs={nowMs}
        busyBookingId={busyBookingId}
        onClose={() => cal.setSelectedBookingId(null)}
        onConfirm={onConfirmBooking}
        onReject={onRequestRejectBooking}
        onComplete={onCompleteBooking}
        onCancel={onRequestCancelBooking}
        onReschedule={(b) => setRescheduleTarget(b)}
        onRebook={(b) =>
          onOpenWalkInOnDate(cal.selectedDate, b.chairId, null, b.customerName, b.customerPhone)
        }
      />

      <AppointmentRescheduleDialog
        open={Boolean(rescheduleTarget)}
        lang={lang}
        booking={rescheduleTarget}
        todayStr={todayStr}
        nowMs={nowMs}
        settings={settings}
        onClose={() => setRescheduleTarget(null)}
        onRescheduled={() => {
          onToast?.(apptCopy.reschedule.success);
          cal.refresh();
          onMutated?.();
        }}
      />
    </div>
  );
};
