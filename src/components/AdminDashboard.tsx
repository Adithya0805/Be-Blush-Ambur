import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertCircle,
  BellPlus,
  Calendar,
  CheckCircle2,
  Crown,
  ExternalLink,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Scissors,
  Search,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react';
import { auth, googleProvider, OWNER_ADMIN_EMAIL } from '../lib/firebase';
import {
  BookingRecord,
  BookingStatus,
  BRIDAL_HOURS,
  buildOwnerDecisionWhatsAppUrl,
  buildOwnerWaitlistReplyUrl,
  cancelAndReleaseBooking,
  ChairId,
  completeBooking,
  confirmBookingSlot,
  createEmptyDualChairLocks,
  DualChairDateLocksMap,
  formatDurationCompact,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  formatWaitlistWindowLabel,
  getBookingSlotCount,
  getChairLabel,
  getTodayDateString,
  isSlotLockExpired,
  rejectBookingSlot,
  SALON_HOURS,
  sortBookingsOwnerFirst,
  subscribeAdminBookings,
  subscribeAdminWaitlist,
  subscribeDateSlotLocksByChair,
  toggleStudioHourBlock,
  updateWaitlistStatus,
  WaitlistRequestRecord,
} from '../lib/bookingService';
import { WalkInBookingModal } from './admin/WalkInBookingModal';

type AdminTab = 'bookings' | 'hours' | 'waitlist';
type StatusFilter = 'all' | BookingStatus;
type ChairFilter = 'all' | ChairId;

interface DecisionWhatsAppBanner {
  tone: 'confirmed' | 'rejected';
  title: string;
  note: string;
  whatsappUrl: string;
  ctaLabel: string;
}

function formatExpiryTime(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const AdminDashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState('');

  // Priority Waitlist Queue
  const [waitlist, setWaitlist] = useState<WaitlistRequestRecord[]>([]);
  const [waitlistBusyId, setWaitlistBusyId] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [chairFilter, setChairFilter] = useState<ChairFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Live dual-chair locks for Today (KPI) & Schedule Manager
  const todayStr = getTodayDateString();
  const [todayDualLocks, setTodayDualLocks] = useState<DualChairDateLocksMap>(
    createEmptyDualChairLocks()
  );
  const [scheduleDate, setScheduleDate] = useState<string>(todayStr);
  const [scheduleDualLocks, setScheduleDualLocks] = useState<DualChairDateLocksMap>(
    createEmptyDualChairLocks()
  );
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  // Walk-In Quick-Book Drawer
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInWaitlistTarget, setWalkInWaitlistTarget] = useState<WaitlistRequestRecord | null>(
    null
  );

  // Action feedback
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string>('');
  const [confirmError, setConfirmError] = useState<string>('');
  const [decisionBanner, setDecisionBanner] = useState<DecisionWhatsAppBanner | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isAuthorizedOwner = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()
  );

  // Subscribe to bookings & waitlist when verified owner is signed in
  useEffect(() => {
    if (!authReady || !isAuthorizedOwner) {
      setBookings([]);
      setWaitlist([]);
      setLoadingBookings(false);
      return;
    }

    setLoadingBookings(true);
    setBookingsError('');

    const unsubBookings = subscribeAdminBookings(
      (data) => {
        setBookings(data);
        setLoadingBookings(false);
      },
      (err) => {
        setBookingsError(err.message || 'Unable to load bookings.');
        setLoadingBookings(false);
      }
    );

    const unsubWaitlist = subscribeAdminWaitlist(
      (items) => setWaitlist(items),
      () => {}
    );

    const unsubToday = subscribeDateSlotLocksByChair(todayStr, (locks) => setTodayDualLocks(locks));

    return () => {
      unsubBookings();
      unsubWaitlist();
      unsubToday();
    };
  }, [authReady, isAuthorizedOwner, todayStr]);

  // Subscribe to Dual-Chair Studio Hours Manager selected date
  useEffect(() => {
    if (!isAuthorizedOwner) return;
    const unsub = subscribeDateSlotLocksByChair(scheduleDate, (locks) =>
      setScheduleDualLocks(locks)
    );
    return () => unsub();
  }, [isAuthorizedOwner, scheduleDate]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setDecisionBanner(null);
    setConfirmError('');
    setActionToast('');
  };

  const showToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => {
      setActionToast((prev) => (prev === msg ? '' : prev));
    }, 5500);
  };

  const metrics = useMemo(() => {
    const nowMs = Date.now();
    const activeSalonCount = Object.values(todayDualLocks.salon).filter(
      (lock) => !isSlotLockExpired(lock, nowMs)
    ).length;
    const activeBridalCount = Object.values(todayDualLocks.bridal).filter(
      (lock) => !isSlotLockExpired(lock, nowMs)
    ).length;
    const salonFree = Math.max(0, SALON_HOURS.length - activeSalonCount);
    const bridalFree = Math.max(0, BRIDAL_HOURS.length - activeBridalCount);
    const newRequests = bookings.filter((b) => b.status === 'held').length;
    const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
    const waitingCount = waitlist.filter((w) => w.status === 'waiting').length;
    return { salonFree, bridalFree, newRequests, confirmedCount, waitingCount };
  }, [bookings, todayDualLocks, waitlist]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matching = bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (chairFilter !== 'all' && b.chairId !== chairFilter) return false;
      if (dateFilter && b.date !== dateFilter) return false;
      if (
        q &&
        !b.customerName.toLowerCase().includes(q) &&
        !b.customerPhone.includes(q) &&
        !b.referenceCode.toLowerCase().includes(q) &&
        !b.serviceName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return sortBookingsOwnerFirst(matching);
  }, [bookings, statusFilter, chairFilter, dateFilter, searchQuery]);

  const handleConfirmBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setDecisionBanner(null);
    setConfirmError('');
    const slotCount = getBookingSlotCount(booking);
    const slotText =
      slotCount > 1
        ? ` (${slotCount} consecutive slots: ${formatSlotRange(booking.hour, slotCount)})`
        : '';
    try {
      await confirmBookingSlot(booking);
      const whatsappUrl = buildOwnerDecisionWhatsAppUrl('confirmed', booking);
      setDecisionBanner({
        tone: 'confirmed',
        title: `Confirmed ${booking.referenceCode}${slotText}`,
        note: `Send the pre-filled confirmation message to ${booking.customerName} on WhatsApp now.`,
        whatsappUrl,
        ctaLabel: 'Send Confirmation on WhatsApp',
      });
      showToast(`Confirmed ${booking.referenceCode}${slotText}.`);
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

  const handleRejectBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setDecisionBanner(null);
    setConfirmError('');
    const slotCount = getBookingSlotCount(booking);
    try {
      await rejectBookingSlot(booking);
      const whatsappUrl = buildOwnerDecisionWhatsAppUrl('rejected', booking);
      setDecisionBanner({
        tone: 'rejected',
        title: `Rejected ${booking.referenceCode} — Slot Released`,
        note: `Let ${booking.customerName} know on WhatsApp so they can choose another open time.`,
        whatsappUrl,
        ctaLabel: 'Send Rejection on WhatsApp',
      });
      showToast(
        `Rejected ${booking.referenceCode}. ${getChairLabel(booking.chairId)} · ${formatPrettyDate(
          booking.date
        )} ${formatSlotRange(booking.hour, slotCount)} is open if not held by another guest.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reject booking.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCancelBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setDecisionBanner(null);
    setConfirmError('');
    const slotCount = getBookingSlotCount(booking);
    try {
      await cancelAndReleaseBooking(booking);
      showToast(
        `Cancelled ${booking.referenceCode}. ${getChairLabel(booking.chairId)} · ${formatPrettyDate(
          booking.date
        )} ${formatSlotRange(booking.hour, slotCount)} is now Available live.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCompleteBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setConfirmError('');
    try {
      await completeBooking(booking);
      showToast(`Marked ${booking.referenceCode} as completed.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to mark booking completed.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleToggleChairHour = async (chairId: ChairId, hour: number) => {
    const existing = scheduleDualLocks[chairId][hour];
    const existingIsActiveGuest = Boolean(
      existing && existing.status !== 'blocked' && !isSlotLockExpired(existing)
    );
    if (existingIsActiveGuest) return;
    const isCurrentlyBlocked = existing?.status === 'blocked';
    const key = `${chairId}-${hour}`;
    setTogglingKey(key);
    try {
      await toggleStudioHourBlock(
        scheduleDate,
        hour,
        isCurrentlyBlocked,
        chairId,
        existing?.slotKey
      );
      showToast(
        isCurrentlyBlocked
          ? `Reopened ${getChairLabel(chairId)} · ${formatHourLabel(hour)} on ${formatPrettyDate(
              scheduleDate
            )}.`
          : `Blocked ${getChairLabel(chairId)} · ${formatHourLabel(hour)} on ${formatPrettyDate(
              scheduleDate
            )}.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update studio hour.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleWaitlistStatus = async (
    req: WaitlistRequestRecord,
    nextStatus: 'contacted' | 'dismissed'
  ) => {
    setWaitlistBusyId(req.id);
    try {
      await updateWaitlistStatus(req.id, nextStatus);
      showToast(
        nextStatus === 'contacted'
          ? `Marked ${req.customerName} as contacted.`
          : `Dismissed waitlist request from ${req.customerName}.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update waitlist entry.');
    } finally {
      setWaitlistBusyId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-[1440px] mx-auto px-5 lg:px-12 py-20 text-center text-sm text-on-surface-variant">
        Checking studio owner session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-primary-fixed/70 text-primary flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <span className="text-xs uppercase tracking-[0.14em] text-primary font-semibold">
            BE BLUSH Studio Console
          </span>
          <h1 className="font-serif-display text-2xl font-semibold text-on-surface mt-1 mb-2">
            Owner Sign-In Required
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
            Sign in with your verified Google owner account ({OWNER_ADMIN_EMAIL}) to review new
            booking requests, confirm or reject slots, log walk-ins, and reply on WhatsApp.
          </p>

          {authError && (
            <p className="text-xs text-error mb-4" role="alert">
              {authError}
            </p>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            className="w-full py-3 px-6 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthorizedOwner) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-error-container text-error flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-serif-display text-2xl font-semibold text-on-surface mb-2">
            Owner Access Restricted
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
            You are signed in as <span className="font-semibold text-on-surface">{user.email}</span>
            . Only the verified BE BLUSH owner account ({OWNER_ADMIN_EMAIL}) can view customer
            phone numbers and confirm studio slots.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="px-6 py-2.5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out &amp; Switch Account</span>
          </button>
        </div>
      </div>
    );
  }

  const nowMs = Date.now();

  return (
    <div className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pt-8 pb-20">
      {/* Admin Top Context Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-outline-variant/25">
        <div>
          <div className="text-xs text-on-surface-variant mb-1">
            BE BLUSH Console /{' '}
            <span className="text-primary font-semibold">
              Dual-Chair Schedule, Walk-In Desk &amp; Waitlist
            </span>
          </div>
          <h1 className="font-serif-display text-3xl font-semibold text-on-surface">
            Owner Booking &amp; Studio Desk
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setWalkInWaitlistTarget(null);
              setWalkInOpen(true);
            }}
            className="px-4 py-2.5 rounded-full bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Walk-In / Phone Booking</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Live Toast, Conflict Alert & Prefilled WhatsApp Decision Banner */}
      {actionToast && (
        <div
          role="status"
          className="mb-5 p-3.5 rounded-xl bg-secondary-container/70 text-on-secondary-fixed text-xs font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {confirmError && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-xl bg-error-container border border-error/30 text-error text-xs flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-semibold">Confirmation Blocked</strong>
              <span className="mt-0.5 block">{confirmError}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmError('')}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {decisionBanner && (
        <div
          className={`mb-6 p-5 rounded-2xl bg-surface-container-lowest border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
            decisionBanner.tone === 'confirmed'
              ? 'border-secondary/45'
              : 'border-outline-variant/50'
          }`}
        >
          <div>
            <h2 className="text-sm font-semibold text-on-surface">{decisionBanner.title}</h2>
            <p className="text-xs text-on-surface-variant mt-1">{decisionBanner.note}</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={decisionBanner.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 rounded-full bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{decisionBanner.ctaLabel}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setDecisionBanner(null)}
              className="px-3 py-2 text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Dual-Chair KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7 tabular-nums">
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
          <span className="text-xs text-on-surface-variant block">Today&apos;s Open Capacity</span>
          <div className="mt-1 flex items-baseline gap-2 flex-wrap">
            <span className="font-serif-display text-2xl font-bold text-secondary">
              {metrics.salonFree}/{SALON_HOURS.length}
            </span>
            <span className="text-[11px] text-on-surface-variant">Salon</span>
            <span aria-hidden="true" className="text-outline-variant">
              ·
            </span>
            <span className="font-serif-display text-2xl font-bold text-[#8c6b1c]">
              {metrics.bridalFree}/{BRIDAL_HOURS.length}
            </span>
            <span className="text-[11px] text-on-surface-variant">Bridal</span>
          </div>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
          <span className="text-xs text-on-surface-variant block">New Requests</span>
          <span className="font-serif-display text-2xl font-bold text-primary mt-1 block">
            {metrics.newRequests}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
          <span className="text-xs text-on-surface-variant block">Confirmed Slots</span>
          <span className="font-serif-display text-2xl font-bold text-on-surface mt-1 block">
            {metrics.confirmedCount}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
          <span className="text-xs text-on-surface-variant block">Priority Waitlist</span>
          <span className="font-serif-display text-2xl font-bold text-[#8c6b1c] mt-1 block">
            {metrics.waitingCount}
          </span>
        </div>
      </div>

      {/* Workspace Segmented Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="inline-flex p-1 bg-surface-container rounded-xl overflow-x-auto max-w-full no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
              activeTab === 'bookings'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Booking Requests ({metrics.newRequests})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hours')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'hours'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Dual-Chair Hours
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('waitlist')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
              activeTab === 'waitlist'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Priority Waitlist ({metrics.waitingCount})
          </button>
        </div>
      </div>

      {/* TAB 1: BOOKINGS (NEW REQUESTS FIRST) */}
      {activeTab === 'bookings' && (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-outline-variant/25 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  ['all', 'held', 'confirmed', 'rejected', 'completed', 'cancelled'] as StatusFilter[]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                      statusFilter === st
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {st === 'held' ? 'New Requests' : st}
                  </button>
                ))}
              </div>

              <span className="text-outline-variant hidden sm:inline" aria-hidden="true">
                |
              </span>

              <div className="flex items-center gap-1">
                {(['all', 'salon', 'bridal'] as ChairFilter[]).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChairFilter(ch)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      chairFilter === ch
                        ? 'bg-[#002823] text-[#e6c770]'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {ch === 'all' ? 'All Chairs' : getChairLabel(ch)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex items-center bg-surface-container-low border border-outline-variant/35 rounded-lg px-3 py-1.5">
                <Search className="w-3.5 h-3.5 text-on-surface-variant mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search client, phone, ref..."
                  className="bg-transparent text-xs text-on-surface focus:outline-none w-full sm:w-44"
                />
              </div>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date"
                className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/35 text-xs text-on-surface tabular-nums"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="text-xs text-primary font-semibold hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {bookingsError && (
            <div className="p-4 text-xs text-error bg-error-container">{bookingsError}</div>
          )}

          {loadingBookings ? (
            <div className="p-10 text-center text-sm text-on-surface-variant">
              Loading live bookings...
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="p-12 text-center">
              <Calendar className="w-8 h-8 text-outline mx-auto mb-3" />
              <h2 className="font-serif-display text-lg font-semibold text-on-surface">
                No bookings match this view
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                New holds placed online or walk-ins added from the desk appear here in real time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/25">
              {filteredBookings.map((booking) => {
                const isBusy = busyBookingId === booking.id;
                const slotCount = getBookingSlotCount(booking);
                const holdExpired =
                  booking.status === 'held' &&
                  typeof booking.expiresAtMs === 'number' &&
                  booking.expiresAtMs <= nowMs;
                const expiryClock = formatExpiryTime(booking.expiresAtMs);

                return (
                  <div
                    key={booking.id}
                    className={`p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 transition-colors ${
                      booking.status === 'held' && !holdExpired
                        ? 'bg-[#fbf6e9]/45 hover:bg-[#fbf6e9]/70'
                        : 'hover:bg-surface-container-low/40'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                        <span className="font-mono font-semibold text-primary">
                          {booking.referenceCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            booking.chairId === 'bridal' ? 'text-[#8c6b1c]' : 'text-[#003b35]'
                          }`}
                        >
                          {getChairLabel(booking.chairId)}
                          {booking.hour < 9 ? ' (Muhurtham)' : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold capitalize ${
                            booking.status === 'confirmed'
                              ? 'text-secondary'
                              : booking.status === 'held'
                              ? holdExpired
                                ? 'text-error'
                                : 'text-primary'
                              : booking.status === 'rejected' || booking.status === 'cancelled'
                              ? 'text-error'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {booking.status === 'held'
                            ? holdExpired
                              ? 'Hold Expired (Overdue)'
                              : 'New Request · Request received'
                            : booking.status}
                        </span>
                        {booking.source !== 'online' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="uppercase tracking-wider text-[10px] font-semibold text-on-surface-variant">
                              {booking.source === 'walkin' ? 'Walk-In' : 'Waitlist'}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-on-surface">
                          {formatPrettyDate(booking.date)} ·{' '}
                          {formatSlotRange(booking.hour, slotCount)}
                        </span>
                        {slotCount > 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-tertiary">
                              {slotCount} Slots (~
                              {formatDurationCompact(booking.estimatedMinutes)})
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="text-base font-semibold text-on-surface">
                          {booking.customerName}
                        </h3>
                        <a
                          href={`tel:+${booking.customerPhone}`}
                          className="text-xs font-medium text-primary hover:underline tabular-nums"
                        >
                          +{booking.customerPhone}
                        </a>
                        <span className="text-xs text-on-surface-variant">
                          {booking.serviceName} ({booking.priceLabel}) · Pay at Studio
                        </span>
                      </div>

                      {booking.notes && (
                        <p className="text-xs text-on-surface-variant italic">
                          Note: {booking.notes}
                        </p>
                      )}

                      {booking.status === 'held' && expiryClock && (
                        <p
                          className={`text-[11px] tabular-nums pt-0.5 ${
                            holdExpired ? 'text-error font-medium' : 'text-on-surface-variant'
                          }`}
                        >
                          {holdExpired
                            ? `3-hour hold expired at ${expiryClock}. Confirming will fail if another guest claimed this slot.`
                            : `3-hour hold active until ${expiryClock}.`}
                        </p>
                      )}
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {booking.status === 'held' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleConfirmBooking(booking)}
                            className="px-4 py-2 rounded-full bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirm</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRejectBooking(booking)}
                            className="px-3.5 py-2 rounded-full bg-surface-container hover:bg-error-container hover:text-error text-on-surface-variant text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}

                      {booking.status === 'confirmed' && (
                        <>
                          <a
                            href={buildOwnerDecisionWhatsAppUrl('confirmed', booking)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-2 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-secondary" />
                            <span>WhatsApp</span>
                          </a>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCompleteBooking(booking)}
                            className="px-3.5 py-2 rounded-full bg-surface-container-low hover:bg-secondary-container/60 text-secondary text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            Completed
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCancelBooking(booking)}
                            className="px-3 py-2 rounded-full text-on-surface-variant hover:text-error text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            Cancel &amp; Release
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DUAL-CHAIR STUDIO HOURS MANAGER */}
      {activeTab === 'hours' && (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                Dual-Chair Live Schedule Control
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Block or reopen hours independently on Salon Chair (9 AM – 9 PM) and Bridal Suite
                (4 AM – 9 PM Muhurtham).
              </p>
            </div>
            <input
              type="date"
              min={todayStr}
              value={scheduleDate}
              onChange={(e) => {
                if (e.target.value) setScheduleDate(e.target.value);
              }}
              className="px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-on-surface tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Salon Chair Column */}
            <div className="border border-outline-variant/30 rounded-xl p-4 bg-surface/50 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-outline-variant/25">
                <span className="text-sm font-semibold text-[#003b35] inline-flex items-center gap-2">
                  <Scissors className="w-4 h-4" />
                  <span>Salon Chair · 9 AM – 9 PM</span>
                </span>
                <span className="text-[11px] text-on-surface-variant tabular-nums">
                  {SALON_HOURS.length -
                    Object.values(scheduleDualLocks.salon).filter(
                      (lock) => !isSlotLockExpired(lock, nowMs)
                    ).length}{' '}
                  open
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                {SALON_HOURS.map((hour) => {
                  const lock = scheduleDualLocks.salon[hour];
                  const isExpiredHold = Boolean(lock && isSlotLockExpired(lock, nowMs));
                  const isBlocked = lock?.status === 'blocked';
                  const isActiveGuestSlot = Boolean(
                    lock && lock.status !== 'blocked' && !isExpiredHold
                  );
                  const isBusy = togglingKey === `salon-${hour}`;

                  return (
                    <button
                      key={`salon-${hour}`}
                      type="button"
                      disabled={isActiveGuestSlot || isBusy}
                      onClick={() => handleToggleChairHour('salon', hour)}
                      className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between min-h-[76px] ${
                        isActiveGuestSlot
                          ? 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant cursor-not-allowed'
                          : isBlocked
                          ? 'bg-primary-fixed/35 border-primary/40 text-on-surface hover:bg-primary-fixed/55 cursor-pointer'
                          : 'bg-white border-outline-variant/40 hover:border-[#003b35] text-on-surface cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">{formatHourLabel(hour)}</span>
                        {isBlocked ? (
                          <Lock className="w-3.5 h-3.5 text-primary" />
                        ) : !isActiveGuestSlot ? (
                          <Unlock className="w-3.5 h-3.5 text-secondary" />
                        ) : null}
                      </div>
                      <span
                        className={`text-[11px] mt-2 ${
                          isBlocked
                            ? 'text-primary font-semibold'
                            : isActiveGuestSlot
                            ? 'text-on-surface-variant'
                            : 'text-secondary font-semibold'
                        }`}
                      >
                        {isBusy
                          ? 'Saving...'
                          : isBlocked
                          ? 'Blocked'
                          : isActiveGuestSlot && lock?.status === 'held'
                          ? 'Client Hold'
                          : isActiveGuestSlot && lock?.status === 'confirmed'
                          ? 'Confirmed'
                          : 'Open'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bridal Suite Column (Includes 4 AM - 8 AM Muhurtham) */}
            <div className="border border-[#d6ad45]/45 rounded-xl p-4 bg-[#fbf6e9]/50 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#d6ad45]/35">
                <span className="text-sm font-semibold text-[#8c6b1c] inline-flex items-center gap-2">
                  <Crown className="w-4 h-4" />
                  <span>Bridal Suite · 4 AM – 9 PM (Muhurtham)</span>
                </span>
                <span className="text-[11px] text-on-surface-variant tabular-nums">
                  {BRIDAL_HOURS.length -
                    Object.values(scheduleDualLocks.bridal).filter(
                      (lock) => !isSlotLockExpired(lock, nowMs)
                    ).length}{' '}
                  open
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                {BRIDAL_HOURS.map((hour) => {
                  const lock = scheduleDualLocks.bridal[hour];
                  const isExpiredHold = Boolean(lock && isSlotLockExpired(lock, nowMs));
                  const isBlocked = lock?.status === 'blocked';
                  const isActiveGuestSlot = Boolean(
                    lock && lock.status !== 'blocked' && !isExpiredHold
                  );
                  const isBusy = togglingKey === `bridal-${hour}`;
                  const isMuhurtham = hour < 9;

                  return (
                    <button
                      key={`bridal-${hour}`}
                      type="button"
                      disabled={isActiveGuestSlot || isBusy}
                      onClick={() => handleToggleChairHour('bridal', hour)}
                      className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between min-h-[76px] ${
                        isActiveGuestSlot
                          ? 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant cursor-not-allowed'
                          : isBlocked
                          ? 'bg-primary-fixed/35 border-primary/40 text-on-surface hover:bg-primary-fixed/55 cursor-pointer'
                          : isMuhurtham
                          ? 'bg-[#fbf6e9] border-[#d6ad45]/55 hover:border-[#003b35] text-on-surface cursor-pointer'
                          : 'bg-white border-outline-variant/40 hover:border-[#003b35] text-on-surface cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">{formatHourLabel(hour)}</span>
                        {isBlocked ? (
                          <Lock className="w-3.5 h-3.5 text-primary" />
                        ) : !isActiveGuestSlot ? (
                          <Unlock className="w-3.5 h-3.5 text-[#8c6b1c]" />
                        ) : null}
                      </div>
                      <span
                        className={`text-[11px] mt-2 ${
                          isBlocked
                            ? 'text-primary font-semibold'
                            : isActiveGuestSlot
                            ? 'text-on-surface-variant'
                            : isMuhurtham
                            ? 'text-[#8c6b1c] font-semibold'
                            : 'text-secondary font-semibold'
                        }`}
                      >
                        {isBusy
                          ? 'Saving...'
                          : isBlocked
                          ? 'Blocked'
                          : isActiveGuestSlot && lock?.status === 'held'
                          ? 'Bridal Hold'
                          : isActiveGuestSlot && lock?.status === 'confirmed'
                          ? 'Confirmed'
                          : isMuhurtham
                          ? 'Muhurtham'
                          : 'Open'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRIORITY WAITLIST QUEUE */}
      {activeTab === 'waitlist' && (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-outline-variant/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                Priority Waitlist Queue
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Guests who requested alerts on busy dates. Message them on WhatsApp or convert
                directly into a confirmed slot.
              </p>
            </div>
          </div>

          {waitlist.length === 0 ? (
            <div className="p-12 text-center">
              <BellPlus className="w-8 h-8 text-outline mx-auto mb-3" />
              <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                No waitlist requests yet
              </h3>
              <p className="text-xs text-on-surface-variant mt-1">
                When guests join the waitlist on busy days, they appear here in real time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/25">
              {waitlist.map((req) => {
                const isBusy = waitlistBusyId === req.id;
                return (
                  <div
                    key={req.id}
                    className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-surface-container-low/40 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                        <span
                          className={`font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded ${
                            req.status === 'waiting'
                              ? 'bg-[#f7eccd] text-[#002823]'
                              : req.status === 'booked'
                              ? 'bg-secondary-container text-secondary'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="font-semibold text-on-surface">
                          {formatPrettyDate(req.date)} ·{' '}
                          {formatWaitlistWindowLabel(req.preferredWindow)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#8c6b1c]">
                          {getChairLabel(req.chairId)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="text-base font-semibold text-on-surface">
                          {req.customerName}
                        </h3>
                        <a
                          href={`tel:+${req.customerPhone}`}
                          className="text-xs font-medium text-primary hover:underline tabular-nums"
                        >
                          +{req.customerPhone}
                        </a>
                        <span className="text-xs text-on-surface-variant">
                          {req.serviceName} ({req.priceLabel}) · {req.slotCount}{' '}
                          {req.slotCount === 1 ? 'slot' : 'slots'}
                        </span>
                      </div>

                      {req.notes && (
                        <p className="text-xs text-on-surface-variant italic">Note: {req.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={buildOwnerWaitlistReplyUrl(req)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-full bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp Guest</span>
                      </a>

                      {(req.status === 'waiting' || req.status === 'contacted') && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setWalkInWaitlistTarget(req);
                              setWalkInOpen(true);
                            }}
                            className="px-4 py-2 rounded-full bg-[#002823] text-[#e6c770] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Convert to Booking</span>
                          </button>

                          {req.status === 'waiting' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleWaitlistStatus(req, 'contacted')}
                              className="px-3.5 py-2 rounded-full bg-surface-container text-on-surface text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Mark Contacted
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleWaitlistStatus(req, 'dismissed')}
                            className="px-3 py-2 text-xs text-on-surface-variant hover:text-error cursor-pointer disabled:opacity-50"
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5-Second Walk-In / Waitlist Conversion Modal */}
      <WalkInBookingModal
        isOpen={walkInOpen}
        initialDate={scheduleDate}
        initialWaitlist={walkInWaitlistTarget}
        onClose={() => {
          setWalkInOpen(false);
          setWalkInWaitlistTarget(null);
        }}
        onCreated={(created) => {
          showToast(
            `Confirmed ${created.referenceCode} (${getChairLabel(created.chairId)} · ${formatPrettyDate(
              created.date
            )} ${formatSlotRange(created.hour, created.slotCount)})!`
          );
          setDecisionBanner({
            tone: 'confirmed',
            title: `Walk-In Confirmed (${created.referenceCode})`,
            note: 'Share the confirmed booking reference on WhatsApp so the guest can view their pass or reschedule anytime.',
            whatsappUrl: buildOwnerDecisionWhatsAppUrl('confirmed', created),
            ctaLabel: 'Send Confirmation on WhatsApp',
          });
        }}
      />
    </div>
  );
};
