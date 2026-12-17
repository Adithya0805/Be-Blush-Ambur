import React, { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { PortalLanguage } from '../onboarding/types';
import { getSupabaseClient } from '../lib/supabaseClient';
import {
  invalidateAdminBookingCache,
  invalidateAdminSlotLocksCache,
} from '../lib/adminCache';
import {
  batchToggleDayChairBlocks,
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  cancelAndReleaseBooking,
  ChairId,
  completeBooking,
  confirmBookingSlot,
  createEmptyDualChairLocks,
  DualChairDateLocksMap,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  getTodayDateString,
  isSlotLockExpired,
  rejectBookingSlot,
  SlotLockRecord,
  subscribeAdminActiveWaitlist,
  subscribeAdminTodayBookings,
  subscribeDateSlotLocksByChair,
  toggleStudioHourBlock,
  updateWaitlistStatus,
  WaitlistRequestRecord,
} from '../lib/bookingService';
import { ADMIN_NAV_ITEMS, AdminSectionId, getAdminCopy } from './admin/adminI18n';
import { AdminCalendarTab } from './admin/AdminCalendarTab';
import { AdminCustomersTab } from './admin/AdminCustomersTab';
import { AdminReportsTab } from './admin/AdminReportsTab';
import { AdminServicesTab } from './admin/AdminServicesTab';
import { AdminSettingsTab } from './admin/AdminSettingsTab';
import { AdminTodayTab } from './admin/AdminTodayTab';
import { ConfirmActionModal } from './admin/ConfirmActionModal';
import { WalkInBookingModal } from './admin/WalkInBookingModal';
import {
  invalidateServicesCache,
  seedDefaultServicesToSupabase,
} from '../lib/servicesCatalog';
import { invalidateAdminCustomersCache } from '../lib/customerService';
import {
  invalidateStudioSettingsCache,
  seedDefaultStudioSettingsOnce,
  useStudioSettings,
} from '../lib/studioSettings';

interface AdminDashboardProps {
  lang?: PortalLanguage;
  onChangeLang?: (lang: PortalLanguage) => void;
  onBackHome?: () => void;
}

interface DecisionWhatsAppBanner {
  tone: 'confirmed' | 'rejected';
  title: string;
  note: string;
  whatsappUrl: string;
  ctaLabel: string;
}

type PendingConfirmAction =
  | { kind: 'reject'; booking: BookingRecord }
  | { kind: 'cancel'; booking: BookingRecord }
  | { kind: 'dismiss_waitlist'; req: WaitlistRequestRecord }
  | {
      kind: 'batch_block';
      date: string;
      chairId: ChairId;
      mode: 'block_open' | 'unblock_all';
      locks: Record<number, SlotLockRecord>;
    }
  | null;

const SECTION_ICONS: Record<AdminSectionId, React.ComponentType<{ className?: string }>> = {
  today: Clock,
  calendar: CalendarDays,
  services: Sparkles,
  settings: Settings,
  customers: Users,
  reports: BarChart3,
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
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
  const t = getAdminCopy(lang);
  const studioSettings = useStudioSettings();

  const [user, setUser] = useState<User | null>(null);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeSection, setActiveSection] = useState<AdminSectionId>('today');
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [calendarReloadSignal, setCalendarReloadSignal] = useState(0);
  const [servicesReloadSignal, setServicesReloadSignal] = useState(0);
  const [settingsReloadSignal, setSettingsReloadSignal] = useState(0);
  const [customersReloadSignal, setCustomersReloadSignal] = useState(0);
  const [reportsReloadSignal, setReportsReloadSignal] = useState(0);

  // Today's low-read bookings + pending holds
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [syncFromCache, setSyncFromCache] = useState(false);

  // Active Waitlist (today onward)
  const [waitlist, setWaitlist] = useState<WaitlistRequestRecord[]>([]);
  const [waitlistBusyId, setWaitlistBusyId] = useState<string | null>(null);

  // Live dual-chair locks for Today
  const todayStr = getTodayDateString();
  const [todayDualLocks, setTodayDualLocks] = useState<DualChairDateLocksMap>(
    createEmptyDualChairLocks()
  );
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  // Walk-In Quick-Book Drawer
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInDate, setWalkInDate] = useState<string>(todayStr);
  const [walkInChairId, setWalkInChairId] = useState<ChairId>('salon');
  const [walkInHour, setWalkInHour] = useState<number | null>(null);
  const [walkInCustomerName, setWalkInCustomerName] = useState<string>('');
  const [walkInCustomerPhone, setWalkInCustomerPhone] = useState<string>('');
  const [walkInWaitlistTarget, setWalkInWaitlistTarget] = useState<WaitlistRequestRecord | null>(
    null
  );

  // Action feedback & destructive confirm modal
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [actionToast, setActionToast] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [decisionBanner, setDecisionBanner] = useState<DecisionWhatsAppBanner | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;

    const verifyUserAndAdmin = async (currentUser: User | null) => {
      if (!active) return;
      setUser(currentUser);
      if (!currentUser) {
        setIsAdminVerified(false);
        setAuthReady(true);
        return;
      }
      try {
        const { data } = await supabase
          .from('admins')
          .select('user_id')
          .eq('user_id', currentUser.id)
          .maybeSingle();
        if (!active) return;
        setIsAdminVerified(Boolean(data?.user_id));
      } catch {
        if (!active) return;
        setIsAdminVerified(false);
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      void verifyUserAndAdmin(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void verifyUserAndAdmin(session?.user ?? null);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const isAuthorizedOwner = Boolean(user?.id && isAdminVerified);

  // Seed services and site settings ONCE if missing on verified owner sign-in
  useEffect(() => {
    if (!authReady || !isAuthorizedOwner) return;
    void seedDefaultServicesToSupabase().catch(() => {});
    void seedDefaultStudioSettingsOnce().catch(() => {});
  }, [authReady, isAuthorizedOwner]);

  // Low-read subscriptions strictly scoped to Today + pending holds + active waitlist
  useEffect(() => {
    if (!authReady || !isAuthorizedOwner) {
      setBookings([]);
      setWaitlist([]);
      setLoadingBookings(false);
      return;
    }

    setLoadingBookings(true);
    setBookingsError('');

    const unsubBookings = subscribeAdminTodayBookings(
      todayStr,
      (data, meta) => {
        setBookings(data);
        setSyncFromCache(meta.fromCache);
        setLoadingBookings(false);
      },
      (err) => {
        setBookingsError(err.message || 'Unable to load bookings.');
        setLoadingBookings(false);
      }
    );

    const unsubWaitlist = subscribeAdminActiveWaitlist(
      todayStr,
      (items) => setWaitlist(items),
      () => {}
    );

    const unsubTodayLocks = subscribeDateSlotLocksByChair(todayStr, (locks) =>
      setTodayDualLocks(locks)
    );

    return () => {
      unsubBookings();
      unsubWaitlist();
      unsubTodayLocks();
    };
  }, [authReady, isAuthorizedOwner, todayStr, refreshNonce]);

  const pendingHoldCount = useMemo(
    () => bookings.filter((b) => b.status === 'held').length,
    [bookings]
  );

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }
    setLoginBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) {
        setAuthError(error.message);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in right now.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setDecisionBanner(null);
    setConfirmError('');
    setActionToast('');
  };

  const handleNavigateBack = () => {
    if (onBackHome) {
      onBackHome();
    } else if (typeof window !== 'undefined') {
      window.location.hash = '';
    }
  };

  const showToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => {
      setActionToast((prev) => (prev === msg ? '' : prev));
    }, 5500);
  };

  const openWalkInModal = (opts?: {
    date?: string;
    chairId?: ChairId;
    hour?: number | null;
    customerName?: string;
    customerPhone?: string;
    waitlist?: WaitlistRequestRecord | null;
  }) => {
    setWalkInDate(opts?.date || todayStr);
    setWalkInChairId(opts?.chairId || 'salon');
    setWalkInHour(typeof opts?.hour === 'number' ? opts.hour : null);
    setWalkInCustomerName(opts?.customerName || '');
    setWalkInCustomerPhone(opts?.customerPhone || '');
    setWalkInWaitlistTarget(opts?.waitlist ?? null);
    setWalkInOpen(true);
  };

  const handleManualRefresh = () => {
    invalidateAdminBookingCache();
    invalidateAdminSlotLocksCache();
    invalidateServicesCache();
    invalidateStudioSettingsCache();
    invalidateAdminCustomersCache();
    setRefreshNonce((n) => n + 1);
    setCalendarReloadSignal((n) => n + 1);
    setServicesReloadSignal((n) => n + 1);
    setSettingsReloadSignal((n) => n + 1);
    setCustomersReloadSignal((n) => n + 1);
    setReportsReloadSignal((n) => n + 1);
    showToast(lang === 'ta' ? 'தரவு புதுப்பிக்கப்பட்டது.' : 'Studio data refreshed.');
  };

  const handleConfirmBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setDecisionBanner(null);
    setConfirmError('');
    const slotCount = getBookingSlotCount(booking);
    const slotText =
      slotCount > 1
        ? ` (${slotCount} slots · ${formatSlotRange(booking.hour, slotCount)})`
        : '';
    try {
      await confirmBookingSlot(booking);
      const whatsappUrl = buildOwnerDecisionWhatsAppUrl('confirmed', booking, lang);
      setDecisionBanner({
        tone: 'confirmed',
        title: `${t.confirmedTag}: ${booking.referenceCode}${slotText}`,
        note:
          lang === 'ta'
            ? `${booking.customerName}-க்கு WhatsApp மூலம் உறுதி செய்தியை அனுப்பவும்.`
            : `Send the pre-filled confirmation message to ${booking.customerName} on WhatsApp.`,
        whatsappUrl,
        ctaLabel: t.sendWaConfirm,
      });
      showToast(`${t.confirmedTag}: ${booking.referenceCode}${slotText}`);
      setRefreshNonce((n) => n + 1);
      setCalendarReloadSignal((n) => n + 1);
      setCustomersReloadSignal((n) => n + 1);
      setReportsReloadSignal((n) => n + 1);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to confirm booking. This slot may already be claimed.';
      setConfirmError(`${booking.referenceCode}: ${msg}`);
      showToast(msg);
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCompleteBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setConfirmError('');
    try {
      await completeBooking(booking);
      showToast(`${t.completedTag}: ${booking.referenceCode}`);
      setRefreshNonce((n) => n + 1);
      setCalendarReloadSignal((n) => n + 1);
      setCustomersReloadSignal((n) => n + 1);
      setReportsReloadSignal((n) => n + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to mark booking completed.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const toggleHourForDate = async (
    date: string,
    chairId: ChairId,
    hour: number,
    existingSlotKey?: string,
    isCurrentlyBlocked = false
  ) => {
    const key = `${date}-${chairId}-${hour}`;
    setTogglingKey(key);
    try {
      await toggleStudioHourBlock(
        date,
        hour,
        isCurrentlyBlocked,
        chairId,
        existingSlotKey
      );
      showToast(
        `${getChairLabel(chairId, lang)} · ${formatHourLabel(hour)} — ${
          isCurrentlyBlocked ? t.openLabel : t.blockedLabel
        }`
      );
      setCalendarReloadSignal((n) => n + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update studio hour.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleToggleTodayChairHour = async (chairId: ChairId, hour: number) => {
    const existing = todayDualLocks[chairId][hour];
    const existingIsActiveGuest = Boolean(
      existing && existing.status !== 'blocked' && !isSlotLockExpired(existing)
    );
    if (existingIsActiveGuest) return;
    await toggleHourForDate(
      todayStr,
      chairId,
      hour,
      existing?.slotKey,
      existing?.status === 'blocked'
    );
  };

  const handleWaitlistContacted = async (req: WaitlistRequestRecord) => {
    setWaitlistBusyId(req.id);
    try {
      await updateWaitlistStatus(req.id, 'contacted');
      showToast(`${req.customerName} · ${t.contactedBtn}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update waitlist entry.');
    } finally {
      setWaitlistBusyId(null);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.kind === 'reject') {
        const booking = confirmAction.booking;
        setBusyBookingId(booking.id);
        await rejectBookingSlot(booking);
        const whatsappUrl = buildOwnerDecisionWhatsAppUrl('rejected', booking, lang);
        setDecisionBanner({
          tone: 'rejected',
          title: `${t.rejectedTag}: ${booking.referenceCode}`,
          note:
            lang === 'ta'
              ? `${booking.customerName}-க்கு WhatsApp-இல் மாற்று நேரத்தைத் தேர்வு செய்யச் சொல்லலாம்.`
              : `Let ${booking.customerName} know on WhatsApp so they can choose another open time.`,
          whatsappUrl,
          ctaLabel: t.sendWaReject,
        });
        showToast(`${t.rejectedTag}: ${booking.referenceCode}`);
      } else if (confirmAction.kind === 'cancel') {
        const booking = confirmAction.booking;
        setBusyBookingId(booking.id);
        await cancelAndReleaseBooking(booking);
        showToast(`${t.cancelledTag}: ${booking.referenceCode}`);
      } else if (confirmAction.kind === 'dismiss_waitlist') {
        const req = confirmAction.req;
        setWaitlistBusyId(req.id);
        await updateWaitlistStatus(req.id, 'dismissed');
        showToast(`${req.customerName} · ${t.dismissBtn}`);
      } else if (confirmAction.kind === 'batch_block') {
        const { date, chairId, mode, locks } = confirmAction;
        const updated = await batchToggleDayChairBlocks(date, chairId, mode, locks);
        showToast(
          `${getChairLabel(chairId, lang)} · ${formatPrettyDate(date, lang)} (${updated})`
        );
      }
      setRefreshNonce((n) => n + 1);
      setCalendarReloadSignal((n) => n + 1);
      setCustomersReloadSignal((n) => n + 1);
      setReportsReloadSignal((n) => n + 1);
      setConfirmAction(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to complete action.');
    } finally {
      setConfirmBusy(false);
      setBusyBookingId(null);
      setWaitlistBusyId(null);
    }
  };

  const confirmDialogProps = useMemo(() => {
    if (!confirmAction) return null;
    if (confirmAction.kind === 'reject') {
      const b = confirmAction.booking;
      return {
        title: t.rejectConfirmTitle,
        description: t.rejectConfirmBody,
        subjectSummary: `${b.referenceCode} · ${b.customerName} · ${formatPrettyDate(
          b.date,
          lang
        )} ${formatSlotRange(b.hour, getBookingSlotCount(b))}`,
        confirmLabel: t.rejectConfirmCta,
      };
    }
    if (confirmAction.kind === 'cancel') {
      const b = confirmAction.booking;
      return {
        title: t.cancelConfirmTitle,
        description: t.cancelConfirmBody,
        subjectSummary: `${b.referenceCode} · ${b.customerName} · ${formatPrettyDate(
          b.date,
          lang
        )} ${formatSlotRange(b.hour, getBookingSlotCount(b))}`,
        confirmLabel: t.cancelConfirmCta,
      };
    }
    if (confirmAction.kind === 'batch_block') {
      const { date, chairId, mode } = confirmAction;
      return {
        title: mode === 'block_open' ? t.blockDayConfirmTitle : t.unblockDayConfirmTitle,
        description: mode === 'block_open' ? t.blockDayConfirmBody : t.unblockDayConfirmBody,
        subjectSummary: `${getChairLabel(chairId, lang)} · ${formatPrettyDate(date, lang)}`,
        confirmLabel: mode === 'block_open' ? t.blockDayConfirmCta : t.unblockDayConfirmCta,
        tone: 'danger' as const,
      };
    }
    const r = confirmAction.req;
    return {
      title: t.dismissWaitlistTitle,
      description: t.dismissWaitlistBody,
      subjectSummary: `${r.customerName} · ${r.serviceName} · ${formatPrettyDate(r.date, lang)}`,
      confirmLabel: t.dismissWaitlistCta,
    };
  }, [confirmAction, lang, t]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5 text-sm text-on-surface-variant">
        {t.checkingAuth}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/35 rounded-3xl p-7 text-center shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleNavigateBack}
              className="min-h-[40px] px-3 rounded-xl bg-surface-container-low text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.backToSite}</span>
            </button>
            <div className="inline-flex rounded-xl bg-surface-container p-1">
              {(['en', 'ta'] as PortalLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    lang === code ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  {code === 'en' ? 'EN' : 'தமிழ்'}
                </button>
              ))}
            </div>
          </div>

          <div className="w-12 h-12 rounded-full bg-primary-fixed/70 text-primary flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs uppercase tracking-[0.14em] text-primary font-semibold">
              {t.signInKicker}
            </span>
            <h1 className="font-serif-display text-2xl font-semibold text-on-surface mt-1">
              {t.signInTitle}
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed mt-2">
              {t.signInBody}
            </p>
          </div>

          {authError && (
            <p className="text-xs text-error" role="alert">
              {authError}
            </p>
          )}

          <form onSubmit={handleSignIn} className="space-y-3 text-left">
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Admin email"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-outline-variant/60 bg-surface text-sm text-on-surface"
            />
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Password"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-outline-variant/60 bg-surface text-sm text-on-surface"
            />
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full min-h-[48px] py-3 px-6 rounded-full bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              {loginBusy ? t.checkingAuth : t.signInButton}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!isAuthorizedOwner) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/35 rounded-3xl p-7 text-center shadow-sm space-y-5">
          <div className="w-12 h-12 rounded-full bg-error-container text-error flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-serif-display text-2xl font-semibold text-on-surface">
            {t.restrictedTitle}
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t.restrictedPrefix}{' '}
            <span className="font-semibold text-on-surface">{user.email}</span>. {t.restrictedBody}
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[48px] px-6 py-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.switchAccount}</span>
            </button>
            <button
              type="button"
              onClick={handleNavigateBack}
              className="w-full min-h-[44px] px-6 py-2.5 rounded-full text-xs font-semibold text-primary cursor-pointer"
            >
              {t.backToSite}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeNavMeta = ADMIN_NAV_ITEMS.find((n) => n.id === activeSection) || ADMIN_NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-24 md:pb-12">
      {/* Phone-First Sticky Admin Header */}
      <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/35">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-10 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleNavigateBack}
              aria-label={t.backToSite}
              className="min-h-[42px] px-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{t.backToSite}</span>
            </button>
            <div className="min-w-0">
              <span className="block text-[10px] uppercase tracking-[0.14em] text-tertiary font-semibold truncate">
                {t.brandKicker}
              </span>
              <h1 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface truncate">
                {lang === 'ta' ? activeNavMeta.ta : activeNavMeta.en} · {t.deskTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Bilingual EN / தமிழ் Switcher */}
            <div className="inline-flex rounded-xl bg-surface-container p-1" role="group" aria-label="Language">
              {(['en', 'ta'] as PortalLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    lang === code
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {code === 'en' ? 'EN' : 'தமிழ்'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              aria-label={t.refreshData}
              className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-primary" />
              <span className="hidden lg:inline">{t.refreshData}</span>
            </button>

            <button
              type="button"
              onClick={() => openWalkInModal()}
              className="hidden sm:inline-flex min-h-[42px] px-4 py-2 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{t.walkInCta}</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label={t.signOut}
              className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">{t.signOut}</span>
            </button>
          </div>
        </div>

        {/* Desktop Ordered Section Tabs */}
        <div className="hidden md:flex max-w-[1440px] mx-auto px-4 lg:px-10 pb-3 items-center justify-between gap-4">
          <nav className="inline-flex p-1 bg-surface-container rounded-xl gap-1" aria-label="Admin sections">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = SECTION_ICONS[item.id];
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{lang === 'ta' ? item.ta : item.en}</span>
                  {item.id === 'today' && pendingHoldCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-bold tabular-nums">
                      {pendingHoldCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <span className="text-[11px] font-medium text-on-surface-variant">
            {syncFromCache ? t.cacheHitBadge : t.liveCachedBadge}
          </span>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-10 pt-5 space-y-4">
        {/* Cache / Sync pill on mobile + Quick Walk-In Full-Width Button */}
        <div className="flex flex-col sm:hidden gap-2.5">
          <div className="flex items-center justify-between text-[11px] text-on-surface-variant px-1">
            <span>{syncFromCache ? t.cacheHitBadge : t.liveCachedBadge}</span>
            <span className="font-semibold text-primary">{formatPrettyDate(todayStr, lang)}</span>
          </div>
          <button
            type="button"
            onClick={() => openWalkInModal()}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#002823] text-[#e6c770] text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.walkInCta}</span>
          </button>
        </div>

        {/* Status Toast / Blocked Error / WhatsApp Decision Banner */}
        {actionToast && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-secondary-container/75 text-on-secondary-fixed text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
            <span>{actionToast}</span>
          </div>
        )}

        {confirmError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-error-container border border-error/30 text-error text-xs flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">{t.confirmationBlocked}</strong>
                <span className="mt-0.5 block">{confirmError}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmError('')}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              {t.dismiss}
            </button>
          </div>
        )}

        {decisionBanner && (
          <div
            className={`p-4 sm:p-5 rounded-2xl bg-surface-container-lowest border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              decisionBanner.tone === 'confirmed'
                ? 'border-secondary/45'
                : 'border-outline-variant/50'
            }`}
          >
            <div>
              <h2 className="text-sm font-semibold text-on-surface">{decisionBanner.title}</h2>
              <p className="text-xs text-on-surface-variant mt-1">{decisionBanner.note}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={decisionBanner.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{decisionBanner.ctaLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setDecisionBanner(null)}
                className="min-h-[44px] px-3 py-2 text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                {t.dismiss}
              </button>
            </div>
          </div>
        )}

        {/* Section 1: Today (Built & Live) */}
        {activeSection === 'today' && (
          <AdminTodayTab
            lang={lang}
            todayStr={todayStr}
            bookings={bookings}
            loadingBookings={loadingBookings}
            bookingsError={bookingsError}
            todayDualLocks={todayDualLocks}
            waitlist={waitlist}
            busyBookingId={busyBookingId}
            waitlistBusyId={waitlistBusyId}
            togglingKey={
              togglingKey?.startsWith(`${todayStr}-`)
                ? togglingKey.slice(`${todayStr}-`.length)
                : togglingKey
            }
            onConfirmBooking={handleConfirmBooking}
            onRequestRejectBooking={(booking) => setConfirmAction({ kind: 'reject', booking })}
            onRequestCancelBooking={(booking) => setConfirmAction({ kind: 'cancel', booking })}
            onCompleteBooking={handleCompleteBooking}
            onToggleChairHour={handleToggleTodayChairHour}
            onOpenWalkIn={(target) => openWalkInModal({ waitlist: target ?? null })}
            onWaitlistContacted={handleWaitlistContacted}
            onRequestDismissWaitlist={(req) =>
              setConfirmAction({ kind: 'dismiss_waitlist', req })
            }
          />
        )}

        {/* Section 2: Calendar (Built & Live) */}
        {activeSection === 'calendar' && (
          <AdminCalendarTab
            lang={lang}
            todayStr={todayStr}
            reloadSignal={calendarReloadSignal}
            busyBookingId={busyBookingId}
            togglingKey={togglingKey}
            onConfirmBooking={handleConfirmBooking}
            onRequestRejectBooking={(booking) => setConfirmAction({ kind: 'reject', booking })}
            onRequestCancelBooking={(booking) => setConfirmAction({ kind: 'cancel', booking })}
            onCompleteBooking={handleCompleteBooking}
            onToggleChairHour={(date, chairId, hour, existingSlotKey, currentlyBlocked) =>
              void toggleHourForDate(date, chairId, hour, existingSlotKey, currentlyBlocked)
            }
            onRequestBatchChairBlock={(date, chairId, mode, locks) =>
              setConfirmAction({ kind: 'batch_block', date, chairId, mode, locks })
            }
            onOpenWalkInOnDate={(date, chairId, hour) =>
              openWalkInModal({ date, chairId, hour })
            }
          />
        )}

        {/* Section 3: Services (Draft + Preview + Publish to public/services) */}
        {activeSection === 'services' && (
          <AdminServicesTab
            lang={lang}
            reloadSignal={servicesReloadSignal}
            onToast={showToast}
          />
        )}

        {/* Section 4: Settings (Built & Live) */}
        {activeSection === 'settings' && (
          <AdminSettingsTab
            lang={lang}
            reloadSignal={settingsReloadSignal}
            onToast={showToast}
          />
        )}

        {/* Section 5: Customers (Built & Live) */}
        {activeSection === 'customers' && (
          <AdminCustomersTab
            lang={lang}
            todayStr={todayStr}
            reloadSignal={customersReloadSignal}
            studioName={studioSettings.studioName}
            onToast={showToast}
            onBookCustomer={(customerName, customerPhone, chairId) =>
              openWalkInModal({
                date: todayStr,
                chairId,
                customerName,
                customerPhone,
              })
            }
          />
        )}

        {/* Section 6: Reports (Built & Live) */}
        {activeSection === 'reports' && (
          <AdminReportsTab
            lang={lang}
            todayStr={todayStr}
            reloadSignal={reportsReloadSignal}
            studioName={studioSettings.studioName}
            whatsappNumber={studioSettings.whatsappNumber}
            onToast={showToast}
          />
        )}
      </div>

      {/* Phone-First Sticky Bottom Navigation (6 Ordered Sections) */}
      <nav
        aria-label="Mobile admin navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/40 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-stretch overflow-x-auto no-scrollbar px-1.5 py-1.5 gap-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = SECTION_ICONS[item.id];
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`relative flex-1 min-w-[68px] min-h-[52px] px-2 py-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[11px] font-semibold leading-tight truncate max-w-full">
                  {lang === 'ta' ? item.ta : item.en}
                </span>
                {item.id === 'today' && pendingHoldCount > 0 && (
                  <span
                    className={`absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                      isActive ? 'bg-[#e6c770] text-[#002823]' : 'bg-primary text-on-primary'
                    }`}
                  >
                    {pendingHoldCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Reusable Phone-First Confirmation Dialog Before Destructive Actions */}
      <ConfirmActionModal
        open={Boolean(confirmAction && confirmDialogProps)}
        title={confirmDialogProps?.title || t.confirmActionFallback}
        description={confirmDialogProps?.description || ''}
        subjectSummary={confirmDialogProps?.subjectSummary}
        confirmLabel={confirmDialogProps?.confirmLabel || t.confirmActionFallback}
        cancelLabel={t.cancel}
        tone={(confirmDialogProps as { tone?: 'danger' | 'primary' } | null)?.tone || 'danger'}
        busy={confirmBusy}
        onConfirm={executeConfirmedAction}
        onCancel={() => {
          if (!confirmBusy) setConfirmAction(null);
        }}
      />

      {/* 5-Second Walk-In / Waitlist Conversion Modal */}
      <WalkInBookingModal
        isOpen={walkInOpen}
        lang={lang}
        initialDate={walkInDate}
        initialChairId={walkInChairId}
        initialHour={walkInHour}
        initialCustomerName={walkInCustomerName}
        initialCustomerPhone={walkInCustomerPhone}
        initialWaitlist={walkInWaitlistTarget}
        onClose={() => {
          setWalkInOpen(false);
          setWalkInWaitlistTarget(null);
          setWalkInCustomerName('');
          setWalkInCustomerPhone('');
          setWalkInHour(null);
        }}
        onCreated={(created) => {
          setRefreshNonce((n) => n + 1);
          setCalendarReloadSignal((n) => n + 1);
          setCustomersReloadSignal((n) => n + 1);
          setReportsReloadSignal((n) => n + 1);
          showToast(
            `${t.confirmedTag}: ${created.referenceCode} (${getChairLabel(
              created.chairId,
              lang
            )} · ${formatPrettyDate(created.date, lang)} ${formatSlotRange(
              created.hour,
              created.slotCount
            )})`
          );
          setDecisionBanner({
            tone: 'confirmed',
            title: `${t.confirmedTag}: ${created.referenceCode}`,
            note:
              lang === 'ta'
                ? 'வாடிக்கையாளர் தங்கள் முன்பதிவைப் பார்க்க WhatsApp மூலம் உறுதி செய்தியை அனுப்பவும்.'
                : 'Share the confirmed booking reference on WhatsApp so the guest can view their pass anytime.',
            whatsappUrl: buildOwnerDecisionWhatsAppUrl('confirmed', created, lang),
            ctaLabel: t.sendWaConfirm,
          });
        }}
      />
    </div>
  );
};
