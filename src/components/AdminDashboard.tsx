import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertCircle,
  Bell,
  BellPlus,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Scissors,
  Search,
  Send,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react';
import { auth, googleProvider, OWNER_ADMIN_EMAIL } from '../lib/firebase';
import {
  BookingRecord,
  BookingStatus,
  BRIDAL_HOURS,
  buildOwnerWaitlistReplyUrl,
  buildOwnerWhatsAppUrl,
  cancelAndReleaseBooking,
  ChairId,
  completeBooking,
  confirmBookingSlot,
  createEmptyDualChairLocks,
  dispatchWhatsAppMessage,
  DualChairDateLocks,
  fetchWhatsAppStatus,
  formatDurationCompact,
  formatHourLabel,
  formatPrettyDate,
  formatReminderTimestamp,
  formatSlotRange,
  formatWaitlistWindowLabel,
  getBookingSlotCount,
  getChairLabel,
  getTodayDateString,
  isReminderDueNow,
  SALON_HOURS,
  sendWhatsAppTestMessage,
  subscribeAdminBookings,
  subscribeAdminWaitlist,
  subscribeDateSlotLocksByChair,
  toggleStudioHourBlock,
  updateBookingMessagingStatus,
  updateWaitlistStatus,
  WaitlistRequestRecord,
  WhatsAppApiStatus,
} from '../lib/bookingService';
import { WalkInBookingModal } from './admin/WalkInBookingModal';

type AdminTab = 'bookings' | 'hours' | 'waitlist' | 'whatsapp';
type StatusFilter = 'all' | BookingStatus;
type ChairFilter = 'all' | ChairId;

interface FallbackBanner {
  title: string;
  note: string;
  whatsappUrl: string;
}

const CONFIRMATION_TEMPLATE_TEXT = `Hello {{1}}, your appointment at BE BLUSH Beauty Salon & Academy (S.K. Road, Krishnapuram, Ambur) is CONFIRMED!

Service: {{2}}
Slot: {{3}}
Booking Ref: {{4}}

We will send you WhatsApp reminders 24 hours and 2 hours before your slot.`;

const REMINDER_TEMPLATE_TEXT = `Hi {{1}}, gentle reminder from BE BLUSH Ambur! Your {{2}} appointment is coming up ({{4}}).

Slot: {{3}}
Location: S.K. Road, Krishnapuram, Ambur

Please arrive 10 minutes early. Call +91 88254 38080 if you need any changes.`;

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
  const [todayDualLocks, setTodayDualLocks] = useState<DualChairDateLocks>(
    createEmptyDualChairLocks()
  );
  const [scheduleDate, setScheduleDate] = useState<string>(todayStr);
  const [scheduleDualLocks, setScheduleDualLocks] = useState<DualChairDateLocks>(
    createEmptyDualChairLocks()
  );
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  // Walk-In Quick-Book Drawer
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInWaitlistTarget, setWalkInWaitlistTarget] = useState<WaitlistRequestRecord | null>(
    null
  );

  // WhatsApp API Status & Dispatch state
  const [waStatus, setWaStatus] = useState<WhatsAppApiStatus | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [dispatchingDue, setDispatchingDue] = useState(false);
  const [actionToast, setActionToast] = useState<string>('');
  const [fallbackBanner, setFallbackBanner] = useState<FallbackBanner | null>(null);

  // Setup guide test form
  const [testPhone, setTestPhone] = useState('');
  const [testingWa, setTestingWa] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; url?: string } | null>(
    null
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  // Subscribe to bookings, waitlist & WhatsApp status when verified owner is signed in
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

    fetchWhatsAppStatus()
      .then(setWaStatus)
      .catch(() => setWaStatus(null));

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
    setFallbackBanner(null);
    setActionToast('');
  };

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => {
      setActionToast((prev) => (prev === msg ? '' : prev));
    }, 5500);
  };

  const metrics = useMemo(() => {
    const salonFree = Math.max(0, SALON_HOURS.length - Object.keys(todayDualLocks.salon).length);
    const bridalFree = Math.max(
      0,
      BRIDAL_HOURS.length - Object.keys(todayDualLocks.bridal).length
    );
    const pendingHolds = bookings.filter((b) => b.status === 'held').length;
    const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
    const waitingCount = waitlist.filter((w) => w.status === 'waiting').length;
    const dueReminders = bookings.reduce((acc, b) => {
      let count = acc;
      if (isReminderDueNow(b.reminder24hDueAt, b.reminder24hStatus, b.status)) count++;
      if (isReminderDueNow(b.reminder2hDueAt, b.reminder2hStatus, b.status)) count++;
      return count;
    }, 0);
    return { salonFree, bridalFree, pendingHolds, confirmedCount, waitingCount, dueReminders };
  }, [bookings, todayDualLocks, waitlist]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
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
  }, [bookings, statusFilter, chairFilter, dateFilter, searchQuery]);

  const handleConfirmBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setFallbackBanner(null);
    const slotCount = getBookingSlotCount(booking);
    const slotText =
      slotCount > 1
        ? ` (${slotCount} consecutive slots: ${formatSlotRange(booking.hour, slotCount)})`
        : '';
    try {
      const waResult = await dispatchWhatsAppMessage('confirmation', booking);
      if (waResult.deliveredVia === 'api' && waResult.ok) {
        await confirmBookingSlot(booking, 'api');
        showToast(
          `Confirmed ${booking.referenceCode}${slotText} and sent WhatsApp via Meta Cloud API.`
        );
      } else {
        await confirmBookingSlot(booking, 'manual');
        const url = waResult.whatsappUrl || buildOwnerWhatsAppUrl('confirmation', booking);
        setFallbackBanner({
          title: `Confirmed ${booking.referenceCode}${slotText} — Ready to Send WhatsApp`,
          note:
            waResult.error ||
            waResult.note ||
            'Meta Cloud API is not configured yet. Click below to send the pre-filled confirmation on WhatsApp.',
          whatsappUrl: url,
        });
        showToast(
          `Confirmed ${booking.referenceCode}${slotText}. Open the 1-click WhatsApp link to notify client.`
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to confirm booking.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCancelBooking = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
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
    try {
      await completeBooking(booking);
      showToast(`Marked ${booking.referenceCode} as completed.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to mark booking completed.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleSendReminder = async (
    booking: BookingRecord,
    windowType: 'reminder_24h' | 'reminder_2h'
  ) => {
    setBusyBookingId(booking.id);
    setFallbackBanner(null);
    try {
      const waResult = await dispatchWhatsAppMessage(windowType, booking);
      const field = windowType === 'reminder_24h' ? 'reminder24hStatus' : 'reminder2hStatus';
      const label = windowType === 'reminder_24h' ? '24-hour' : '2-hour';

      if (waResult.deliveredVia === 'api' && waResult.ok) {
        await updateBookingMessagingStatus(booking.id, { [field]: 'sent_api' });
        showToast(`Sent ${label} WhatsApp reminder for ${booking.referenceCode} via Cloud API.`);
      } else {
        await updateBookingMessagingStatus(booking.id, { [field]: 'sent_manual' });
        const url = waResult.whatsappUrl || buildOwnerWhatsAppUrl(windowType, booking);
        setFallbackBanner({
          title: `${label} Reminder Ready for ${booking.customerName} (${booking.referenceCode})`,
          note:
            waResult.error ||
            waResult.note ||
            'Send immediately via WhatsApp Web / Mobile using the button below.',
          whatsappUrl: url,
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send reminder.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleDispatchAllDue = async () => {
    setDispatchingDue(true);
    setFallbackBanner(null);
    let sentApiCount = 0;
    let fallbackCount = 0;
    let firstFallback: FallbackBanner | null = null;

    try {
      for (const booking of bookings) {
        if (booking.status !== 'confirmed') continue;

        const targets: Array<'reminder_24h' | 'reminder_2h'> = [];
        if (isReminderDueNow(booking.reminder24hDueAt, booking.reminder24hStatus, booking.status)) {
          targets.push('reminder_24h');
        }
        if (isReminderDueNow(booking.reminder2hDueAt, booking.reminder2hStatus, booking.status)) {
          targets.push('reminder_2h');
        }

        for (const t of targets) {
          const res = await dispatchWhatsAppMessage(t, booking);
          const field = t === 'reminder_24h' ? 'reminder24hStatus' : 'reminder2hStatus';
          if (res.deliveredVia === 'api' && res.ok) {
            await updateBookingMessagingStatus(booking.id, { [field]: 'sent_api' });
            sentApiCount++;
          } else {
            fallbackCount++;
            if (!firstFallback) {
              firstFallback = {
                title: `Reminder Ready for ${booking.customerName}`,
                note: 'Meta Cloud API secrets are not set yet. Send each reminder individually via 1-click WhatsApp links or connect Meta Cloud API in the Setup tab.',
                whatsappUrl: res.whatsappUrl || buildOwnerWhatsAppUrl(t, booking),
              };
            }
          }
        }
      }

      if (sentApiCount > 0) {
        showToast(`Dispatched ${sentApiCount} automated WhatsApp reminders via Cloud API.`);
      } else if (fallbackCount > 0 && firstFallback) {
        setFallbackBanner(firstFallback);
      } else {
        showToast('No pending reminders are due right now.');
      }
    } finally {
      setDispatchingDue(false);
    }
  };

  const handleToggleChairHour = async (chairId: ChairId, hour: number) => {
    const existing = scheduleDualLocks[chairId][hour];
    if (existing && existing.status !== 'blocked') return;
    const key = `${chairId}-${hour}`;
    setTogglingKey(key);
    try {
      await toggleStudioHourBlock(
        scheduleDate,
        hour,
        Boolean(existing),
        chairId,
        existing?.slotKey
      );
      showToast(
        existing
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

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingWa(true);
    setTestResult(null);
    try {
      const res = await sendWhatsAppTestMessage(testPhone);
      if (res.deliveredVia === 'api' && res.ok) {
        setTestResult({
          ok: true,
          message: `Test message sent via Meta WhatsApp Cloud API (Message ID: ${
            res.messageId || 'accepted'
          }).`,
        });
      } else {
        setTestResult({
          ok: true,
          message:
            res.error ||
            res.note ||
            'Cloud API secrets not detected yet. Use the 1-click fallback link to test WhatsApp formatting.',
          url: res.whatsappUrl,
        });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to send test message.',
      });
    } finally {
      setTestingWa(false);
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
            Sign in with your verified Google owner account ({OWNER_ADMIN_EMAIL}) to manage
            dual-chair bookings, log walk-ins, handle the priority waitlist, and dispatch WhatsApp
            reminders.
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

          <div className="text-xs text-on-surface-variant hidden sm:block">
            <span className="font-semibold text-on-surface">WhatsApp:</span>{' '}
            {waStatus?.configured ? (
              <span className="text-secondary font-semibold">Cloud API Active</span>
            ) : (
              <span className="text-primary font-semibold">1-Click Ready</span>
            )}
          </div>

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

      {/* Live Toast & 1-Click Fallback Banner */}
      {actionToast && (
        <div
          role="status"
          className="mb-5 p-3.5 rounded-xl bg-secondary-container/70 text-on-secondary-fixed text-xs font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {fallbackBanner && (
        <div className="mb-6 p-5 rounded-2xl bg-surface-container-lowest border border-primary/35 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-on-surface">{fallbackBanner.title}</h2>
            <p className="text-xs text-on-surface-variant mt-1">{fallbackBanner.note}</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={fallbackBanner.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 rounded-full bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send on WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setFallbackBanner(null)}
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
          <span className="text-xs text-on-surface-variant block">Pending Holds</span>
          <span className="font-serif-display text-2xl font-bold text-primary mt-1 block">
            {metrics.pendingHolds}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
          <span className="text-xs text-on-surface-variant block">Confirmed Slots</span>
          <span className="font-serif-display text-2xl font-bold text-on-surface mt-1 block">
            {metrics.confirmedCount}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
          <span className="text-xs text-on-surface-variant block">
            Waitlist Waiting · Due Reminders
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-serif-display text-2xl font-bold text-[#8c6b1c]">
              {metrics.waitingCount}
            </span>
            <span className="text-[11px] text-on-surface-variant">waitlist</span>
            <span aria-hidden="true" className="text-outline-variant">
              ·
            </span>
            <span className="font-serif-display text-2xl font-bold text-primary">
              {metrics.dueReminders}
            </span>
            <span className="text-[11px] text-on-surface-variant">due</span>
          </div>
        </div>
      </div>

      {/* Workspace Segmented Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="inline-flex p-1 bg-surface-container rounded-xl overflow-x-auto max-w-full no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Bookings &amp; Reminders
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
          <button
            type="button"
            onClick={() => setActiveTab('whatsapp')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'whatsapp'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            WhatsApp Setup
          </button>
        </div>

        {activeTab === 'bookings' && metrics.dueReminders > 0 && (
          <button
            type="button"
            disabled={dispatchingDue}
            onClick={handleDispatchAllDue}
            className="px-4 py-2.5 rounded-full bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {dispatchingDue
                ? 'Dispatching Reminders...'
                : `Dispatch ${metrics.dueReminders} Due Reminders`}
            </span>
          </button>
        )}
      </div>

      {/* TAB 1: BOOKINGS & REMINDERS */}
      {activeTab === 'bookings' && (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-outline-variant/25 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(['all', 'held', 'confirmed', 'completed', 'cancelled'] as StatusFilter[]).map(
                  (st) => (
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
                      {st === 'held' ? 'On Hold' : st}
                    </button>
                  )
                )}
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
                const due24 = isReminderDueNow(
                  booking.reminder24hDueAt,
                  booking.reminder24hStatus,
                  booking.status
                );
                const due2 = isReminderDueNow(
                  booking.reminder2hDueAt,
                  booking.reminder2hStatus,
                  booking.status
                );

                return (
                  <div
                    key={booking.id}
                    className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-surface-container-low/40 transition-colors"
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
                              ? 'text-primary'
                              : booking.status === 'cancelled'
                              ? 'text-error'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {booking.status === 'held'
                            ? 'On Hold (Needs Confirmation)'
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

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-on-surface-variant pt-1 tabular-nums">
                        <span>
                          24h Reminder:{' '}
                          <strong
                            className={
                              booking.reminder24hStatus.startsWith('sent')
                                ? 'text-secondary'
                                : due24
                                ? 'text-primary'
                                : 'text-on-surface'
                            }
                          >
                            {booking.reminder24hStatus === 'sent_api'
                              ? 'Sent via API'
                              : booking.reminder24hStatus === 'sent_manual'
                              ? 'Sent (WhatsApp)'
                              : booking.reminder24hStatus === 'skipped'
                              ? 'Skipped'
                              : due24
                              ? 'Due Now'
                              : formatReminderTimestamp(booking.reminder24hDueAt)}
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          2h Reminder:{' '}
                          <strong
                            className={
                              booking.reminder2hStatus.startsWith('sent')
                                ? 'text-secondary'
                                : due2
                                ? 'text-primary'
                                : 'text-on-surface'
                            }
                          >
                            {booking.reminder2hStatus === 'sent_api'
                              ? 'Sent via API'
                              : booking.reminder2hStatus === 'sent_manual'
                              ? 'Sent (WhatsApp)'
                              : booking.reminder2hStatus === 'skipped'
                              ? 'Skipped'
                              : due2
                              ? 'Due Now'
                              : formatReminderTimestamp(booking.reminder2hDueAt)}
                          </strong>
                        </span>
                      </div>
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
                            <span>
                              {slotCount > 1
                                ? `Confirm ${slotCount} Slots & WhatsApp`
                                : 'Confirm & WhatsApp'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCancelBooking(booking)}
                            className="px-3.5 py-2 rounded-full bg-surface-container hover:bg-error-container hover:text-error text-on-surface-variant text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>
                              {slotCount > 1 ? `Release ${slotCount} Slots` : 'Release Slot'}
                            </span>
                          </button>
                        </>
                      )}

                      {booking.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSendReminder(booking, 'reminder_24h')}
                            className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                              due24
                                ? 'bg-primary text-on-primary hover:bg-primary-container'
                                : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                            }`}
                          >
                            <Bell className="w-3.5 h-3.5" />
                            <span>Send 24h</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSendReminder(booking, 'reminder_2h')}
                            className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                              due2
                                ? 'bg-primary text-on-primary hover:bg-primary-container'
                                : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Send 2h</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCompleteBooking(booking)}
                            className="px-3.5 py-2 rounded-full bg-surface-container-low hover:bg-secondary-container/60 text-secondary text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            Mark Done
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCancelBooking(booking)}
                            className="px-3 py-2 rounded-full text-on-surface-variant hover:text-error text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            Cancel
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
                  {SALON_HOURS.length - Object.keys(scheduleDualLocks.salon).length} open
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                {SALON_HOURS.map((hour) => {
                  const lock = scheduleDualLocks.salon[hour];
                  const isCustomerSlot = Boolean(lock && lock.status !== 'blocked');
                  const isBlocked = lock?.status === 'blocked';
                  const isBusy = togglingKey === `salon-${hour}`;

                  return (
                    <button
                      key={`salon-${hour}`}
                      type="button"
                      disabled={isCustomerSlot || isBusy}
                      onClick={() => handleToggleChairHour('salon', hour)}
                      className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between min-h-[76px] ${
                        isCustomerSlot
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
                        ) : !isCustomerSlot ? (
                          <Unlock className="w-3.5 h-3.5 text-secondary" />
                        ) : null}
                      </div>
                      <span
                        className={`text-[11px] mt-2 ${
                          isBlocked
                            ? 'text-primary font-semibold'
                            : isCustomerSlot
                            ? 'text-on-surface-variant'
                            : 'text-secondary font-semibold'
                        }`}
                      >
                        {isBusy
                          ? 'Saving...'
                          : isBlocked
                          ? 'Blocked'
                          : lock?.status === 'held'
                          ? 'Client Hold'
                          : lock?.status === 'confirmed'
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
                  {BRIDAL_HOURS.length - Object.keys(scheduleDualLocks.bridal).length} open
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                {BRIDAL_HOURS.map((hour) => {
                  const lock = scheduleDualLocks.bridal[hour];
                  const isCustomerSlot = Boolean(lock && lock.status !== 'blocked');
                  const isBlocked = lock?.status === 'blocked';
                  const isBusy = togglingKey === `bridal-${hour}`;
                  const isMuhurtham = hour < 9;

                  return (
                    <button
                      key={`bridal-${hour}`}
                      type="button"
                      disabled={isCustomerSlot || isBusy}
                      onClick={() => handleToggleChairHour('bridal', hour)}
                      className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between min-h-[76px] ${
                        isCustomerSlot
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
                        ) : !isCustomerSlot ? (
                          <Unlock className="w-3.5 h-3.5 text-[#8c6b1c]" />
                        ) : null}
                      </div>
                      <span
                        className={`text-[11px] mt-2 ${
                          isBlocked
                            ? 'text-primary font-semibold'
                            : isCustomerSlot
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
                          : lock?.status === 'held'
                          ? 'Bridal Hold'
                          : lock?.status === 'confirmed'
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
                Guests who requested alerts on fully booked dates. Message them on WhatsApp or
                convert directly into a confirmed slot.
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

      {/* TAB 4: META WHATSAPP CLOUD API SETUP GUIDE */}
      {activeTab === 'whatsapp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                    How to Connect WhatsApp Auto-Messaging
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Works in 1-Click Fallback mode today, and upgrades automatically once you add
                    your Meta Cloud API secrets.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fetchWhatsAppStatus().then(setWaStatus).catch(() => {})}
                  className="p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
                  aria-label="Refresh API status"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-4 text-sm text-on-surface-variant">
                <li className="flex gap-3">
                  <span className="font-semibold text-primary tabular-nums shrink-0">01.</span>
                  <div>
                    <strong className="text-on-surface block">
                      Create a Meta Developer App with WhatsApp Product
                    </strong>
                    Go to <span className="font-mono text-xs">developers.facebook.com</span> →
                    Create App (Business type) → Add <strong>WhatsApp</strong>. Copy your{' '}
                    <strong>Phone Number ID</strong> from API Setup.
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="font-semibold text-primary tabular-nums shrink-0">02.</span>
                  <div>
                    <strong className="text-on-surface block">
                      Generate a Permanent System User Access Token
                    </strong>
                    In Meta Business Settings → System Users → create an Admin System User, assign
                    your WhatsApp account, and generate a non-expiring token with{' '}
                    <span className="font-mono text-xs">whatsapp_business_messaging</span>{' '}
                    permission.
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="font-semibold text-primary tabular-nums shrink-0">03.</span>
                  <div>
                    <strong className="text-on-surface block">
                      Approve Two Utility Templates in WhatsApp Manager
                    </strong>
                    Create <span className="font-mono text-xs">beblush_slot_confirmation</span> and{' '}
                    <span className="font-mono text-xs">beblush_slot_reminder</span> (Category:
                    Utility, Language: English) using the exact templates below.
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="font-semibold text-primary tabular-nums shrink-0">04.</span>
                  <div>
                    <strong className="text-on-surface block">
                      Add Server Secrets in AI Studio Settings → Secrets
                    </strong>
                    Add <span className="font-mono text-xs">WHATSAPP_ACCESS_TOKEN</span> and{' '}
                    <span className="font-mono text-xs">WHATSAPP_PHONE_NUMBER_ID</span> (optional:
                    custom template names). Restart the server and run a test message on the right.
                  </div>
                </li>
              </ol>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 space-y-5">
              <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                Copy-Ready Meta Utility Templates
              </h3>

              <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/25">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-mono font-semibold text-primary">
                    beblush_slot_confirmation
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('confirm', CONFIRMATION_TEMPLATE_TEXT)}
                    className="text-xs font-semibold text-secondary inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'confirm' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Template</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-xs text-on-surface-variant whitespace-pre-wrap font-sans leading-relaxed">
                  {CONFIRMATION_TEMPLATE_TEXT}
                </pre>
              </div>

              <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/25">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-mono font-semibold text-primary">
                    beblush_slot_reminder
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('reminder', REMINDER_TEMPLATE_TEXT)}
                    className="text-xs font-semibold text-secondary inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'reminder' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Template</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-xs text-on-surface-variant whitespace-pre-wrap font-sans leading-relaxed">
                  {REMINDER_TEMPLATE_TEXT}
                </pre>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
              <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-4">
                Live Server Connection Status
              </h3>

              <dl className="space-y-2.5 text-xs tabular-nums">
                <div className="flex justify-between py-2 border-b border-outline-variant/20">
                  <dt className="text-on-surface-variant">Delivery Mode</dt>
                  <dd className="font-semibold text-on-surface">
                    {waStatus?.configured
                      ? 'Meta Cloud API (Automated)'
                      : '1-Click WhatsApp Fallback'}
                  </dd>
                </div>
                <div className="flex justify-between py-2 border-b border-outline-variant/20">
                  <dt className="text-on-surface-variant">Graph API Version</dt>
                  <dd className="font-mono text-on-surface">{waStatus?.apiVersion || 'v22.0'}</dd>
                </div>
                <div className="flex justify-between py-2 border-b border-outline-variant/20">
                  <dt className="text-on-surface-variant">Phone Number ID</dt>
                  <dd className="font-mono text-on-surface">
                    {waStatus?.phoneNumberIdMasked || 'Not Configured'}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-on-surface-variant">Templates</dt>
                  <dd className="font-mono text-on-surface text-right">
                    {waStatus?.confirmationTemplate || 'beblush_slot_confirmation'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-6">
              <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-1">
                Send Test WhatsApp Message
              </h3>
              <p className="text-xs text-on-surface-variant mb-4">
                Verify your Meta Cloud API token (sends Meta&apos;s built-in{' '}
                <span className="font-mono">hello_world</span> template) or preview the 1-click
                fallback link.
              </p>

              <form onSubmit={handleSendTest} className="space-y-3">
                <div>
                  <label
                    htmlFor="test-wa-phone"
                    className="block text-xs font-medium text-on-surface-variant mb-1"
                  >
                    Recipient WhatsApp Number
                  </label>
                  <input
                    id="test-wa-phone"
                    type="tel"
                    required
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+91 88254 38080"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/45 text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={testingWa}
                  className="w-full py-2.5 px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{testingWa ? 'Sending Test...' : 'Send Test Message'}</span>
                </button>
              </form>

              {testResult && (
                <div
                  className={`mt-4 p-3.5 rounded-xl text-xs space-y-2 ${
                    testResult.ok
                      ? 'bg-secondary-container/60 text-on-secondary-fixed'
                      : 'bg-error-container text-error'
                  }`}
                >
                  <p>{testResult.message}</p>
                  {testResult.url && (
                    <a
                      href={testResult.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline"
                    >
                      <span>Open 1-Click WhatsApp Preview</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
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
          setFallbackBanner({
            title: `Walk-In Confirmed (${created.referenceCode}) — Send Guest Pass`,
            note: 'Share the confirmed booking reference on WhatsApp so the guest can reschedule or view reminders anytime.',
            whatsappUrl: buildOwnerWhatsAppUrl('confirmation', created),
          });
        }}
      />
    </div>
  );
};
