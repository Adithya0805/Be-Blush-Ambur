import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ShieldCheck,
  LogOut,
  CheckCircle2,
  XCircle,
  Bell,
  MessageCircle,
  Clock,
  Calendar,
  Search,
  Copy,
  Check,
  Send,
  Lock,
  Unlock,
  AlertCircle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { auth, googleProvider, OWNER_ADMIN_EMAIL } from '../lib/firebase';
import {
  BookingRecord,
  BookingStatus,
  buildOwnerWhatsAppUrl,
  cancelAndReleaseBooking,
  completeBooking,
  confirmBookingSlot,
  dispatchWhatsAppMessage,
  fetchWhatsAppStatus,
  formatDurationCompact,
  formatHourLabel,
  formatPrettyDate,
  formatReminderTimestamp,
  formatSlotRange,
  getBookingSlotCount,
  getTodayDateString,
  isReminderDueNow,
  sendWhatsAppTestMessage,
  SlotLockRecord,
  STUDIO_HOURS,
  subscribeAdminBookings,
  subscribeDateSlotLocks,
  toggleStudioHourBlock,
  updateBookingMessagingStatus,
  WhatsAppApiStatus,
} from '../lib/bookingService';

type AdminTab = 'bookings' | 'hours' | 'whatsapp';
type StatusFilter = 'all' | BookingStatus;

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

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Live slots for Today (summary KPI) & selected schedule manager date
  const todayStr = getTodayDateString();
  const [todayLocks, setTodayLocks] = useState<Record<number, SlotLockRecord>>({});
  const [scheduleDate, setScheduleDate] = useState<string>(todayStr);
  const [scheduleLocks, setScheduleLocks] = useState<Record<number, SlotLockRecord>>({});
  const [togglingHour, setTogglingHour] = useState<number | null>(null);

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

  // Subscribe to bookings & WhatsApp API status only when verified owner is signed in
  useEffect(() => {
    if (!authReady || !isAuthorizedOwner) {
      setBookings([]);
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

    const unsubToday = subscribeDateSlotLocks(todayStr, (locks) => setTodayLocks(locks));

    fetchWhatsAppStatus()
      .then(setWaStatus)
      .catch(() => {
        setWaStatus(null);
      });

    return () => {
      unsubBookings();
      unsubToday();
    };
  }, [authReady, isAuthorizedOwner, todayStr]);

  // Subscribe to Studio Hours Manager selected date
  useEffect(() => {
    if (!isAuthorizedOwner) return;
    const unsub = subscribeDateSlotLocks(scheduleDate, (locks) => setScheduleLocks(locks));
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
    }, 5000);
  };

  const metrics = useMemo(() => {
    const todayOccupied = Object.keys(todayLocks).length;
    const todayFree = Math.max(0, STUDIO_HOURS.length - todayOccupied);
    const pendingHolds = bookings.filter((b) => b.status === 'held').length;
    const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
    const dueReminders = bookings.reduce((acc, b) => {
      let count = acc;
      if (isReminderDueNow(b.reminder24hDueAt, b.reminder24hStatus, b.status)) count++;
      if (isReminderDueNow(b.reminder2hDueAt, b.reminder2hStatus, b.status)) count++;
      return count;
    }, 0);
    return { todayFree, pendingHolds, confirmedCount, dueReminders };
  }, [bookings, todayLocks]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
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
  }, [bookings, statusFilter, dateFilter, searchQuery]);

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
        `Cancelled ${booking.referenceCode}. ${formatPrettyDate(booking.date)} · ${formatSlotRange(
          booking.hour,
          slotCount
        )}${slotCount > 1 ? ` (all ${slotCount} slots)` : ''} ${
          slotCount > 1 ? 'are' : 'is'
        } now Available live.`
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

  const handleToggleHour = async (hour: number) => {
    const existing = scheduleLocks[hour];
    if (existing && existing.status !== 'blocked') return;
    setTogglingHour(hour);
    try {
      await toggleStudioHourBlock(scheduleDate, hour, Boolean(existing));
      showToast(
        existing
          ? `Reopened ${formatHourLabel(hour)} on ${formatPrettyDate(scheduleDate)}.`
          : `Blocked ${formatHourLabel(hour)} on ${formatPrettyDate(scheduleDate)}.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update studio hour.');
    } finally {
      setTogglingHour(null);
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
            Sign in with your verified Google owner account ({OWNER_ADMIN_EMAIL}) to confirm live
            slot holds, block studio hours, and dispatch WhatsApp reminders.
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
            You are signed in as <span className="font-semibold text-on-surface">{user.email}</span>.
            Only the verified BE BLUSH owner account ({OWNER_ADMIN_EMAIL}) can view customer phone
            numbers and confirm studio slots.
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
            BE BLUSH Console / <span className="text-primary font-semibold">Slot Confirmations &amp; WhatsApp</span>
          </div>
          <h1 className="font-serif-display text-3xl font-semibold text-on-surface">
            Owner Booking &amp; Reminder Desk
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-on-surface-variant">
            <span className="font-semibold text-on-surface">WhatsApp Mode:</span>{' '}
            {waStatus?.configured ? (
              <span className="text-secondary font-semibold">Meta Cloud API Active</span>
            ) : (
              <span className="text-primary font-semibold">1-Click Fallback (Ready)</span>
            )}
          </div>
          <span className="text-outline-variant" aria-hidden="true">
            ·
          </span>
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

      {/* Single-Elevation KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7 tabular-nums">
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
          <span className="text-xs text-on-surface-variant block">Today&apos;s Free Slots</span>
          <span className="font-serif-display text-2xl font-bold text-secondary mt-1 block">
            {metrics.todayFree} / {STUDIO_HOURS.length}
          </span>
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
          <span className="text-xs text-on-surface-variant block">Due Reminders Now</span>
          <span className="font-serif-display text-2xl font-bold text-primary mt-1 block">
            {metrics.dueReminders}
          </span>
        </div>
      </div>

      {/* Workspace Segmented Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="inline-flex p-1 bg-surface-container rounded-xl">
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
            Block Studio Hours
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
            WhatsApp Auto-Message Setup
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
          <div className="p-4 border-b border-outline-variant/25 flex flex-col md:flex-row md:items-center justify-between gap-3">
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
                New holds placed on the Live Slots page appear here immediately in real time.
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
                          {booking.status === 'held' ? 'On Hold (Needs Confirmation)' : booking.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-on-surface">
                          {formatPrettyDate(booking.date)} ·{' '}
                          {formatSlotRange(booking.hour, slotCount)}
                        </span>
                        {slotCount > 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-tertiary">
                              {slotCount} Consecutive Slots (~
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
                          {booking.serviceName} ({booking.priceLabel})
                        </span>
                      </div>

                      {booking.notes && (
                        <p className="text-xs text-on-surface-variant italic">
                          Note: {booking.notes}
                        </p>
                      )}

                      {/* 24h & 2h Reminder Status Line (Clean unboxed metadata) */}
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

      {/* TAB 2: STUDIO HOURS BLOCKER */}
      {activeTab === 'hours' && (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                Live Studio Hour Availability Control
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Block specific hours for off-site bridal muhurthams or academy exams. Changes appear
                immediately on the public Live Slots page.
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

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 tabular-nums">
            {STUDIO_HOURS.map((hour) => {
              const lock = scheduleLocks[hour];
              const isCustomerSlot = Boolean(lock && lock.status !== 'blocked');
              const isBlocked = lock?.status === 'blocked';
              const isBusy = togglingHour === hour;

              return (
                <button
                  key={hour}
                  type="button"
                  disabled={isCustomerSlot || isBusy}
                  onClick={() => handleToggleHour(hour)}
                  className={`p-4 rounded-xl border text-left transition-colors flex flex-col justify-between min-h-[88px] ${
                    isCustomerSlot
                      ? 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant cursor-not-allowed'
                      : isBlocked
                      ? 'bg-primary-fixed/35 border-primary/40 text-on-surface hover:bg-primary-fixed/55 cursor-pointer'
                      : 'bg-surface border-outline-variant/40 hover:border-primary text-on-surface cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{formatHourLabel(hour)}</span>
                    {isBlocked ? (
                      <Lock className="w-4 h-4 text-primary" />
                    ) : !isCustomerSlot ? (
                      <Unlock className="w-4 h-4 text-secondary" />
                    ) : null}
                  </div>
                  <div className="text-xs mt-2 flex items-center justify-between">
                    <span className="text-on-surface-variant">{formatHourLabel(hour + 1)}</span>
                    <span
                      className={
                        isBlocked
                          ? 'text-primary font-semibold'
                          : isCustomerSlot
                          ? 'text-on-surface-variant font-medium'
                          : 'text-secondary font-semibold'
                      }
                    >
                      {isBusy
                        ? 'Saving...'
                        : isBlocked
                        ? 'Blocked (Tap to Open)'
                        : lock?.status === 'held'
                        ? 'Client Hold'
                        : lock?.status === 'confirmed'
                        ? 'Confirmed'
                        : 'Open (Tap to Block)'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: META WHATSAPP CLOUD API SETUP GUIDE */}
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
                    Go to <span className="font-mono text-xs">developers.facebook.com</span> → Create
                    App (Business type) → Add <strong>WhatsApp</strong>. Copy your{' '}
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
                    <span className="font-mono text-xs">whatsapp_business_messaging</span> permission.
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

            {/* Copyable Meta Utility Templates */}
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

          {/* Right Column: Live Connection Inspector & Test Sender */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6">
              <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-4">
                Live Server Connection Status
              </h3>

              <dl className="space-y-2.5 text-xs tabular-nums">
                <div className="flex justify-between py-2 border-b border-outline-variant/20">
                  <dt className="text-on-surface-variant">Delivery Mode</dt>
                  <dd className="font-semibold text-on-surface">
                    {waStatus?.configured ? 'Meta Cloud API (Automated)' : '1-Click WhatsApp Fallback'}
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
    </div>
  );
};
