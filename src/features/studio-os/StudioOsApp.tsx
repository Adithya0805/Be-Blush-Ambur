import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Clock, ExternalLink, MessageCircle, X } from 'lucide-react';
import { ConfirmActionModal } from '../../components/admin/ConfirmActionModal';
import { WalkInBookingModal } from '../../components/admin/WalkInBookingModal';
import { getAdminCopy } from '../../components/admin/adminI18n';
import type { AppointmentFilterPresetSeed } from './modules/appointments/useAppointments';
import type { CalendarSeedNavigation } from './modules/calendar/useStudioCalendar';

const AppointmentsModule = lazy(() =>
  import('./modules/appointments/AppointmentsModule').then((m) => ({
    default: m.AppointmentsModule,
  }))
);
const LiveCalendarModule = lazy(() =>
  import('./modules/calendar/LiveCalendarModule').then((m) => ({
    default: m.LiveCalendarModule,
  }))
);
const CustomersModule = lazy(() =>
  import('./modules/customers/CustomersModule').then((m) => ({
    default: m.CustomersModule,
  }))
);
const ServicesModule = lazy(() =>
  import('./modules/services/ServicesModule').then((m) => ({
    default: m.ServicesModule,
  }))
);
const NewVisitDrawer = lazy(() =>
  import('./modules/visits/NewVisitDrawer').then((m) => ({
    default: m.NewVisitDrawer,
  }))
);
const VisitsModule = lazy(() =>
  import('./modules/visits/VisitsModule').then((m) => ({
    default: m.VisitsModule,
  }))
);
const AdminReportsTab = lazy(() =>
  import('../../components/admin/AdminReportsTab').then((m) => ({
    default: m.AdminReportsTab,
  }))
);
const AdminSettingsTab = lazy(() =>
  import('../../components/admin/AdminSettingsTab').then((m) => ({
    default: m.AdminSettingsTab,
  }))
);
import {
  ChairId,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  WaitlistRequestRecord,
} from '../../lib/bookingService';
import { useStudioSettings } from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';
import { buildStudioConfig } from './config/studioConfig';
import { STUDIO_NAV_ITEMS } from './config/navigation';
import { useAdminActions } from './hooks/useAdminActions';
import { useAdminAuth } from './hooks/useAdminAuth';
import { useAdminRealtime } from './hooks/useAdminRealtime';
import { getStudioOsCopy } from './i18n/studioOsI18n';
import { NotificationCentreDrawer } from './components/NotificationCentreDrawer';
import { StudioAdminLogin } from './components/StudioAdminLogin';
import { StudioOsShell } from './components/layout/StudioOsShell';
import { BusinessOverviewModule } from './modules/overview/BusinessOverviewModule';
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminErrorState,
  AdminStatusBadge,
  AdminToast,
} from './components/ui';
import './styles/studio-os.css';
import type { StudioModuleId } from './types';

interface StudioOsAppProps {
  lang?: PortalLanguage;
  onChangeLang?: (lang: PortalLanguage) => void;
  onBackHome?: () => void;
}

const INTER_FONT_ID = 'beblush-studio-os-inter-font';

export const StudioOsApp: React.FC<StudioOsAppProps> = ({
  lang: controlledLang,
  onChangeLang,
  onBackHome,
}) => {
  const [localLang, setLocalLang] = useState<PortalLanguage>('en');
  const lang = controlledLang ?? localLang;
  const setLang = (next: PortalLanguage) => {
    setLocalLang(next);
    onChangeLang?.(next);
  };

  // Load Inter font lazily only when Studio OS mounts
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById(INTER_FONT_ID)) return;
    const link = document.createElement('link');
    link.id = INTER_FONT_ID;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  const studioSettings = useStudioSettings();
  const brand = buildStudioConfig(studioSettings, lang);
  const copy = getStudioOsCopy(lang);
  const t = getAdminCopy(lang);

  const auth = useAdminAuth();
  const realtime = useAdminRealtime({ enabled: auth.isAuthorizedOwner, lang });

  const [activeModule, setActiveModule] = useState<StudioModuleId>('overview');
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [newVisitOpen, setNewVisitOpen] = useState<boolean>(false);
  const [appointmentSeed, setAppointmentSeed] = useState<AppointmentFilterPresetSeed | null>(null);
  const [calendarSeed, setCalendarSeed] = useState<CalendarSeedNavigation | null>(null);

  // Walk-In Modal State
  const [walkInOpen, setWalkInOpen] = useState<boolean>(false);
  const [walkInDate, setWalkInDate] = useState<string>(realtime.todayStr);
  const [walkInChairId, setWalkInChairId] = useState<ChairId>('salon');
  const [walkInHour, setWalkInHour] = useState<number | null>(null);
  const [walkInCustomerName, setWalkInCustomerName] = useState<string>('');
  const [walkInCustomerPhone, setWalkInCustomerPhone] = useState<string>('');
  const [walkInWaitlistTarget, setWalkInWaitlistTarget] = useState<WaitlistRequestRecord | null>(
    null
  );

  const actions = useAdminActions({
    lang,
    todayStr: realtime.todayStr,
    onMutated: realtime.manualRefresh,
  });

  const handleOpenWebsite = () => {
    if (onBackHome) {
      onBackHome();
    } else {
      window.location.hash = '#home';
    }
  };

  const openWalkIn = (
    date = realtime.todayStr,
    chairId: ChairId = 'salon',
    hour: number | null = null,
    customerName = '',
    customerPhone = '',
    waitlistTarget: WaitlistRequestRecord | null = null
  ) => {
    setWalkInDate(date);
    setWalkInChairId(chairId);
    setWalkInHour(hour);
    setWalkInCustomerName(customerName);
    setWalkInCustomerPhone(customerPhone);
    setWalkInWaitlistTarget(waitlistTarget);
    setWalkInOpen(true);
  };

  if (!auth.authReady || !auth.isAuthorizedOwner) {
    return (
      <StudioAdminLogin
        lang={lang}
        authReady={auth.authReady}
        userEmail={auth.user?.email}
        isSignedInUnauthorized={Boolean(auth.authReady && auth.user && !auth.isAuthorizedOwner)}
        authError={auth.authError}
        loginBusy={auth.loginBusy}
        onChangeLang={setLang}
        onSignIn={auth.signIn}
        onSignOut={auth.signOut}
        onBackToWebsite={handleOpenWebsite}
      />
    );
  }

  const activeNavDef = STUDIO_NAV_ITEMS.find((n) => n.id === activeModule);

  const renderPlannedPlaceholder = () => (
    <AdminCard className="max-w-2xl">
      <div className="space-y-4">
        <AdminStatusBadge tone="gold" label={copy.plannedBadge} icon={<Clock className="w-3 h-3" />} />
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold text-[#172421]">
            {lang === 'ta' ? activeNavDef?.ta : activeNavDef?.en} — {copy.plannedModuleTitle}
          </h3>
          <p className="text-sm text-[#64748B] leading-relaxed">{copy.plannedModuleBody}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminButton variant="primary" onClick={() => setActiveModule('overview')}>
            {copy.goToOverview}
          </AdminButton>
          <AdminButton variant="outline" onClick={() => setActiveModule('settings')}>
            {copy.goToSettings}
          </AdminButton>
        </div>
      </div>
    </AdminCard>
  );

  return (
    <StudioOsShell
      lang={lang}
      studioName={brand.studioName}
      activeModule={activeModule}
      freshnessState={realtime.freshnessState}
      lastSyncedAtMs={realtime.lastSyncedAtMs}
      pendingCount={realtime.pendingHoldsCount}
      notificationCount={realtime.notifications.length}
      userEmail={auth.user?.email || ''}
      onSelectModule={(id) => {
        if (id === 'notifications') {
          setNotifOpen(true);
          return;
        }
        setActiveModule(id);
      }}
      onChangeLang={setLang}
      onRefresh={realtime.manualRefresh}
      onOpenNotifications={() => setNotifOpen(true)}
      onNewBooking={() => openWalkIn()}
      onNewVisit={() => setNewVisitOpen(true)}
      onOpenWebsite={handleOpenWebsite}
      onSignOut={() => void auth.signOut()}
    >
      {/* Sync Error Banner */}
      {realtime.syncError && (
        <AdminErrorState
          title={copy.syncErrorLabel}
          message={realtime.syncError}
          onRetry={realtime.manualRefresh}
          retryLabel={copy.refresh}
        />
      )}

      {/* Action / Confirm Error Banner */}
      {actions.confirmError && (
        <AdminErrorState
          title={t.confirmationBlocked}
          message={actions.confirmError}
          onRetry={() => actions.setConfirmError('')}
          retryLabel={t.dismiss}
        />
      )}

      {/* WhatsApp Decision Banner (manual handoff preserved) */}
      {actions.decisionBanner && (
        <AdminCard className="border-[#BBF7D0] bg-[#ECFDF3]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#172421]">{actions.decisionBanner.title}</p>
              <p className="text-xs text-[#64748B] mt-0.5">{actions.decisionBanner.note}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={actions.decisionBanner.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{actions.decisionBanner.ctaLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => actions.setDecisionBanner(null)}
                aria-label={t.dismiss}
                className="min-w-[44px] min-h-[44px] rounded-lg text-[#64748B] hover:text-[#172421] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </AdminCard>
      )}

      {/* Phase 1B Live Business Command Centre */}
      {activeModule === 'overview' && (
        <BusinessOverviewModule
          lang={lang}
          studioName={brand.studioName}
          todayStr={realtime.todayStr}
          nowMs={realtime.nowMs}
          refreshNonce={realtime.refreshNonce}
          settings={studioSettings}
          bookings={realtime.bookings}
          waitlist={realtime.waitlist}
          todayDualLocks={realtime.todayDualLocks}
          loadingBookings={realtime.loadingBookings}
          hasBookingsLoaded={realtime.hasBookingsLoaded}
          syncError={realtime.syncError}
          syncErrors={realtime.syncErrors}
          busyBookingId={actions.busyBookingId}
          waitlistBusyId={actions.waitlistBusyId}
          togglingKey={actions.togglingKey}
          onConfirmBooking={actions.handleConfirmBooking}
          onRequestRejectBooking={(b) => actions.setConfirmAction({ kind: 'reject', booking: b })}
          onCompleteBooking={actions.handleCompleteBooking}
          onToggleChairHour={(chairId, hour) =>
            actions.handleToggleTodayChairHour(chairId, hour, realtime.todayDualLocks[chairId])
          }
          onOpenWalkIn={(wl) =>
            openWalkIn(
              wl?.date || realtime.todayStr,
              wl?.chairId || 'salon',
              null,
              wl?.customerName || '',
              wl?.customerPhone || '',
              wl || null
            )
          }
          onWaitlistContacted={actions.handleWaitlistContacted}
          onRequestDismissWaitlist={(req) =>
            actions.setConfirmAction({ kind: 'dismiss_waitlist', req })
          }
          onNavigateCalendar={() => {
            setCalendarSeed({ date: realtime.todayStr });
            setActiveModule('calendar');
          }}
          onNavigateAppointments={(filter) => {
            if (filter) setAppointmentSeed(filter);
            setActiveModule('appointments');
          }}
          onNavigateCustomers={() => setActiveModule('customers')}
          onRetrySync={realtime.manualRefresh}
        />
      )}

      {/* Phase 1C Professional Appointment Command Centre (Lazy Loaded) */}
      {activeModule === 'appointments' && (
        <Suspense fallback={<AdminCard className="p-6 text-sm text-[#64748B]">Loading...</AdminCard>}>
          <AppointmentsModule
            lang={lang}
            todayStr={realtime.todayStr}
            nowMs={realtime.nowMs}
            refreshNonce={realtime.refreshNonce}
            freshnessState={realtime.freshnessState}
            lastSyncedAtMs={realtime.lastSyncedAtMs}
            settings={studioSettings}
            busyBookingId={actions.busyBookingId}
            seedFilter={appointmentSeed}
            onSeedConsumed={() => setAppointmentSeed(null)}
            onConfirmBooking={actions.handleConfirmBooking}
            onRequestRejectBooking={(b) => actions.setConfirmAction({ kind: 'reject', booking: b })}
            onCompleteBooking={actions.handleCompleteBooking}
            onRequestCancelBooking={(b) => actions.setConfirmAction({ kind: 'cancel', booking: b })}
            onOpenWalkIn={(name = '', phone = '', chairId = 'salon') =>
              openWalkIn(realtime.todayStr, chairId, null, name, phone)
            }
            onViewInCalendar={(b) => {
              setCalendarSeed({ date: b.date, resource: b.chairId });
              setActiveModule('calendar');
            }}
            onMutated={realtime.manualRefresh}
            onToast={actions.showToast}
          />
        </Suspense>
      )}

      {activeModule === 'calendar' && (
        <Suspense fallback={<AdminCard className="p-6 text-sm text-[#64748B]">Loading...</AdminCard>}>
          <LiveCalendarModule
            lang={lang}
            todayStr={realtime.todayStr}
            nowMs={realtime.nowMs}
            refreshNonce={realtime.refreshNonce + realtime.externalRevision}
            freshnessState={realtime.freshnessState}
            lastSyncedAtMs={realtime.lastSyncedAtMs}
            settings={studioSettings}
            busyBookingId={actions.busyBookingId}
            togglingKey={actions.togglingKey}
            seedNavigation={calendarSeed}
            onSeedConsumed={() => setCalendarSeed(null)}
            onConfirmBooking={actions.handleConfirmBooking}
            onRequestRejectBooking={(b) => actions.setConfirmAction({ kind: 'reject', booking: b })}
            onCompleteBooking={actions.handleCompleteBooking}
            onRequestCancelBooking={(b) => actions.setConfirmAction({ kind: 'cancel', booking: b })}
            onToggleChairHour={actions.handleToggleSlotBlock}
            onRequestBatchChairBlock={(date, chairId, mode, locks) =>
              actions.setConfirmAction({ kind: 'batch_block', date, chairId, mode, locks })
            }
            onOpenWalkInOnDate={(date, chairId = 'salon', hour = null, name = '', phone = '') =>
              openWalkIn(date, chairId, hour, name, phone)
            }
            onMutated={realtime.manualRefresh}
            onToast={actions.showToast}
          />
        </Suspense>
      )}

      {activeModule === 'customers' && (
        <Suspense fallback={<AdminCard className="p-6 text-sm text-[#64748B]">Loading...</AdminCard>}>
          <CustomersModule
            lang={lang}
            todayStr={realtime.todayStr}
            nowMs={realtime.nowMs}
            refreshNonce={realtime.refreshNonce + realtime.externalRevision}
            studioName={brand.studioName}
            freshnessState={realtime.freshnessState}
            lastSyncedAtMs={realtime.lastSyncedAtMs}
            busyBookingId={actions.busyBookingId}
            onBookCustomer={(name, phone, chairId) =>
              openWalkIn(realtime.todayStr, chairId, null, name, phone)
            }
            onConfirmBooking={actions.handleConfirmBooking}
            onRequestRejectBooking={(b) => actions.setConfirmAction({ kind: 'reject', booking: b })}
            onCompleteBooking={actions.handleCompleteBooking}
            onRequestCancelBooking={(b) => actions.setConfirmAction({ kind: 'cancel', booking: b })}
            onMutated={realtime.manualRefresh}
            onToast={actions.showToast}
          />
        </Suspense>
      )}

      {activeModule === 'services' && (
        <Suspense fallback={<AdminCard className="p-6 text-sm text-[#64748B]">Loading...</AdminCard>}>
          <ServicesModule
            lang={lang}
            reloadSignal={realtime.refreshNonce}
            onToast={actions.showToast}
          />
        </Suspense>
      )}

      {activeModule === 'visits' && (
        <Suspense fallback={<AdminCard className="p-6 text-sm text-[#64748B]">Loading...</AdminCard>}>
          <VisitsModule
            lang={lang}
            reloadSignal={realtime.refreshNonce}
            onMutated={realtime.manualRefresh}
            onToast={actions.showToast}
            onOpenPreviewDrawer={() => setNewVisitOpen(true)}
          />
        </Suspense>
      )}

      {activeModule === 'finance' && (
        <Suspense fallback={<AdminCard className="p-6 text-sm text-[#64748B]">Loading...</AdminCard>}>
          <AdminReportsTab
            lang={lang}
            todayStr={realtime.todayStr}
            reloadSignal={realtime.refreshNonce}
            studioName={brand.studioName}
            whatsappNumber={brand.whatsappNumber}
            onToast={actions.showToast}
          />
        </Suspense>
      )}

      {activeModule === 'settings' && (
        <Suspense fallback={<AdminCard className="p-6 text-sm text-[#64748B]">Loading...</AdminCard>}>
          <AdminSettingsTab
            lang={lang}
            reloadSignal={realtime.refreshNonce}
            onToast={actions.showToast}
          />
        </Suspense>
      )}

      {activeModule === 'notifications' && (
        <AdminEmptyState
          title={copy.notifications}
          description={copy.noPendingAlertsHint}
          action={
            <AdminButton variant="primary" onClick={() => setNotifOpen(true)}>
              {copy.notifications} ({realtime.notifications.length})
            </AdminButton>
          }
        />
      )}

      {(activeModule === 'waitlist' ||
        activeModule === 'bridal' ||
        activeModule === 'content' ||
        activeModule === 'security') &&
        renderPlannedPlaceholder()}

      <NotificationCentreDrawer
        open={notifOpen}
        lang={lang}
        notifications={realtime.notifications}
        onClose={() => setNotifOpen(false)}
        onNavigateModule={(mod, bookingId) => {
          if (mod === 'appointments' && bookingId) {
            setAppointmentSeed({ preset: 'upcoming', selectedBookingId: bookingId });
          }
          setActiveModule(mod);
        }}
        onRefresh={realtime.manualRefresh}
      />

      {newVisitOpen && (
        <Suspense fallback={null}>
          <NewVisitDrawer
            open={newVisitOpen}
            lang={lang}
            onChangeLang={setLang}
            onClose={() => setNewVisitOpen(false)}
          />
        </Suspense>
      )}

      <WalkInBookingModal
        isOpen={walkInOpen}
        lang={lang}
        initialDate={walkInDate}
        initialChairId={walkInChairId}
        initialHour={walkInHour}
        initialCustomerName={walkInCustomerName}
        initialCustomerPhone={walkInCustomerPhone}
        initialWaitlist={walkInWaitlistTarget}
        onClose={() => setWalkInOpen(false)}
        onCreated={(booking) => {
          setWalkInOpen(false);
          actions.showToast(
            lang === 'ta'
              ? `${booking.customerName} (${getChairLabel(booking.chairId, lang)}) பதிவு செய்யப்பட்டது`
              : `Booked ${booking.customerName} (${getChairLabel(booking.chairId, lang)} · ${formatSlotRange(
                  booking.hour,
                  getBookingSlotCount(booking)
                )})`
          );
          realtime.manualRefresh();
        }}
      />

      <ConfirmActionModal
        open={Boolean(actions.confirmAction)}
        tone={actions.confirmAction?.kind === 'batch_block' ? 'primary' : 'danger'}
        title={
          actions.confirmAction?.kind === 'reject'
            ? t.rejectConfirmTitle
            : actions.confirmAction?.kind === 'cancel'
            ? t.cancelConfirmTitle
            : actions.confirmAction?.kind === 'dismiss_waitlist'
            ? lang === 'ta'
              ? 'காத்திருப்பு கோரிக்கையை நீக்கவா?'
              : 'Dismiss waitlist request?'
            : actions.confirmAction?.mode === 'block_open'
            ? t.blockDayConfirmTitle
            : actions.confirmAction?.kind === 'batch_block'
            ? t.unblockDayConfirmTitle
            : ''
        }
        description={
          actions.confirmAction?.kind === 'reject'
            ? `${actions.confirmAction.booking.customerName} · ${formatSlotRange(
                actions.confirmAction.booking.hour,
                getBookingSlotCount(actions.confirmAction.booking)
              )} — ${t.rejectConfirmBody}`
            : actions.confirmAction?.kind === 'cancel'
            ? `${actions.confirmAction.booking.customerName} · ${formatSlotRange(
                actions.confirmAction.booking.hour,
                getBookingSlotCount(actions.confirmAction.booking)
              )} — ${t.cancelConfirmBody}`
            : actions.confirmAction?.kind === 'dismiss_waitlist'
            ? actions.confirmAction.req.customerName
            : actions.confirmAction?.kind === 'batch_block'
            ? actions.confirmAction.mode === 'block_open'
              ? `${getChairLabel(actions.confirmAction.chairId, lang)} (${formatPrettyDate(
                  actions.confirmAction.date,
                  lang
                )}) — ${t.blockDayConfirmBody}`
              : `${getChairLabel(actions.confirmAction.chairId, lang)} (${formatPrettyDate(
                  actions.confirmAction.date,
                  lang
                )}) — ${t.unblockDayConfirmBody}`
            : ''
        }
        confirmLabel={
          actions.confirmAction?.kind === 'reject'
            ? t.rejectConfirmCta
            : actions.confirmAction?.kind === 'cancel'
            ? t.cancelConfirmCta
            : actions.confirmAction?.kind === 'dismiss_waitlist'
            ? lang === 'ta'
              ? 'நீக்குக'
              : 'Dismiss'
            : actions.confirmAction?.mode === 'block_open'
            ? t.blockDayConfirmCta
            : t.unblockDayConfirmCta
        }
        cancelLabel={t.cancel}
        busy={actions.confirmBusy}
        onCancel={() => actions.setConfirmAction(null)}
        onConfirm={() => void actions.executeConfirmedAction()}
      />

      <AdminToast message={actions.actionToast} onDismiss={() => actions.showToast('')} />
    </StudioOsShell>
  );
};
