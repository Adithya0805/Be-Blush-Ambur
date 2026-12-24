import React, { useMemo, useState } from 'react';
import {
  BookingRecord,
  ChairId,
  DualChairDateLocksMap,
  formatSlotRange,
  getBookingSlotCount,
  WaitlistRequestRecord,
} from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import type { AdminSyncErrors } from '../../hooks/adminSessionState';
import { ActionCentre } from './ActionCentre';
import { AppointmentDetailDialog } from './AppointmentDetailDialog';
import { NextAppointmentCard } from './NextAppointmentCard';
import { OverviewHeader } from './OverviewHeader';
import { OverviewKpiGrid } from './OverviewKpiGrid';
import { StudioAvailability } from './StudioAvailability';
import { TodaySchedule } from './TodaySchedule';
import { WeeklyPerformance } from './WeeklyPerformance';
import {
  buildActionQueue,
  buildTodaySchedule,
  computeChairAvailability,
  computeOverviewKpis,
  findNextConfirmedAppointment,
} from './overviewMetrics';

interface BusinessOverviewModuleProps {
  lang: PortalLanguage;
  studioName: string;
  todayStr: string;
  nowMs: number;
  refreshNonce: number;
  settings: StudioSettingsRecord;
  bookings: BookingRecord[];
  waitlist: WaitlistRequestRecord[];
  todayDualLocks: DualChairDateLocksMap;
  loadingBookings: boolean;
  hasBookingsLoaded: boolean;
  syncError: string;
  syncErrors: AdminSyncErrors;
  busyBookingId: string | null;
  waitlistBusyId: string | null;
  togglingKey: string | null;
  onConfirmBooking: (booking: BookingRecord) => void;
  onRequestRejectBooking: (booking: BookingRecord) => void;
  onCompleteBooking: (booking: BookingRecord) => void;
  onToggleChairHour: (chairId: ChairId, hour: number) => void;
  onOpenWalkIn: (wl?: WaitlistRequestRecord) => void;
  onWaitlistContacted: (req: WaitlistRequestRecord) => void;
  onRequestDismissWaitlist: (req: WaitlistRequestRecord) => void;
  onNavigateCalendar: () => void;
  onNavigateAppointments: (filter?: { preset?: 'today' | 'upcoming'; status?: 'all' | 'held' }) => void;
  onNavigateCustomers: () => void;
  onRetrySync: () => void;
}

export const BusinessOverviewModule: React.FC<BusinessOverviewModuleProps> = ({
  lang,
  studioName,
  todayStr,
  nowMs,
  refreshNonce,
  settings,
  bookings,
  waitlist,
  todayDualLocks,
  loadingBookings,
  hasBookingsLoaded,
  syncError,
  syncErrors,
  busyBookingId,
  waitlistBusyId,
  togglingKey,
  onConfirmBooking,
  onRequestRejectBooking,
  onCompleteBooking,
  onToggleChairHour,
  onOpenWalkIn,
  onWaitlistContacted,
  onRequestDismissWaitlist,
  onNavigateCalendar,
  onNavigateAppointments,
  onNavigateCustomers,
  onRetrySync,
}) => {
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const selectedBooking = useMemo(
    () => (selectedBookingId ? bookings.find((b) => b.id === selectedBookingId) ?? null : null),
    [bookings, selectedBookingId]
  );

  const kpis = useMemo(
    () =>
      computeOverviewKpis({
        bookings,
        todayStr,
        nowMs,
        hasLoaded: hasBookingsLoaded && !syncErrors.bookings,
        syncError,
      }),
    [bookings, todayStr, nowMs, hasBookingsLoaded, syncErrors.bookings, syncError]
  );

  const actionQueue = useMemo(
    () => buildActionQueue({ bookings, waitlist, syncErrors, nowMs }),
    [bookings, waitlist, syncErrors, nowMs]
  );

  const nextAppointment = useMemo(
    () => findNextConfirmedAppointment({ bookings, todayStr, nowMs }),
    [bookings, todayStr, nowMs]
  );

  const todaySchedule = useMemo(
    () => buildTodaySchedule(bookings, todayStr),
    [bookings, todayStr]
  );

  const salonSummary = useMemo(
    () =>
      computeChairAvailability({
        chairId: 'salon',
        todayStr,
        settings,
        chairLocks: todayDualLocks.salon,
        nowMs,
      }),
    [todayStr, settings, todayDualLocks.salon, nowMs]
  );

  const bridalSummary = useMemo(
    () =>
      computeChairAvailability({
        chairId: 'bridal',
        todayStr,
        settings,
        chairLocks: todayDualLocks.bridal,
        nowMs,
      }),
    [todayStr, settings, todayDualLocks.bridal, nowMs]
  );

  const nextAppointmentLabel = nextAppointment
    ? formatSlotRange(
        nextAppointment.booking.hour,
        getBookingSlotCount(nextAppointment.booking)
      )
    : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      <OverviewHeader
        lang={lang}
        studioName={studioName}
        todayStr={todayStr}
        nowMs={nowMs}
        isDataReady={kpis.isDataReady}
        todayVisits={kpis.todayVisitsTotal}
        pendingCount={kpis.pendingRequestsTotal}
        nextAppointmentLabel={nextAppointmentLabel}
        onNewBooking={() => onOpenWalkIn()}
        onBlockTime={onNavigateCalendar}
        onAddCustomer={onNavigateCustomers}
        onViewCalendar={onNavigateCalendar}
      />

      <OverviewKpiGrid
        lang={lang}
        kpis={kpis}
        loading={loadingBookings}
        hasSyncError={Boolean(syncErrors.bookings)}
        onOpenPending={() => onNavigateAppointments({ preset: 'upcoming', status: 'held' })}
        onOpenTodayVisits={() => onNavigateAppointments({ preset: 'today', status: 'all' })}
      />

      {/* Operational 2-column grid on desktop; urgent Action Centre leads on mobile */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
        <div className="xl:col-span-7 space-y-4 sm:space-y-5">
          <ActionCentre
            lang={lang}
            items={actionQueue}
            busyBookingId={busyBookingId}
            waitlistBusyId={waitlistBusyId}
            onConfirmBooking={onConfirmBooking}
            onRejectBooking={onRequestRejectBooking}
            onViewBooking={(b) => setSelectedBookingId(b.id)}
            onConvertWaitlist={(req) => onOpenWalkIn(req)}
            onWaitlistContacted={onWaitlistContacted}
            onDismissWaitlist={onRequestDismissWaitlist}
            onRetrySync={onRetrySync}
          />

          <TodaySchedule
            lang={lang}
            todayStr={todayStr}
            nowMs={nowMs}
            bookings={todaySchedule}
            busyBookingId={busyBookingId}
            onCompleteBooking={onCompleteBooking}
            onViewBooking={(b) => setSelectedBookingId(b.id)}
            onViewAllAppointments={() => onNavigateAppointments({ preset: 'today', status: 'all' })}
          />
        </div>

        <div className="xl:col-span-5 space-y-4 sm:space-y-5">
          <NextAppointmentCard
            lang={lang}
            todayStr={todayStr}
            nowMs={nowMs}
            nextAppointment={nextAppointment}
            busyBookingId={busyBookingId}
            onCompleteBooking={onCompleteBooking}
            onViewBooking={(b) => setSelectedBookingId(b.id)}
          />

          <StudioAvailability
            lang={lang}
            settings={settings}
            salonSummary={salonSummary}
            bridalSummary={bridalSummary}
            togglingKey={togglingKey}
            todayStr={todayStr}
            onToggleChairHour={onToggleChairHour}
            onViewCalendar={onNavigateCalendar}
          />

          <WeeklyPerformance
            lang={lang}
            todayStr={todayStr}
            refreshNonce={refreshNonce}
          />
        </div>
      </div>

      <AppointmentDetailDialog
        lang={lang}
        todayStr={todayStr}
        nowMs={nowMs}
        booking={selectedBooking}
        busyBookingId={busyBookingId}
        onClose={() => setSelectedBookingId(null)}
        onConfirmBooking={onConfirmBooking}
        onRejectBooking={onRequestRejectBooking}
        onCompleteBooking={onCompleteBooking}
      />
    </div>
  );
};
