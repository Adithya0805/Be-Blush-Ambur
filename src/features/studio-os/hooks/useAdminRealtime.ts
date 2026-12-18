import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingRecord,
  createEmptyDualChairLocks,
  DualChairDateLocksMap,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getTodayDateString,
  subscribeAdminActiveWaitlist,
  subscribeAdminTodayBookings,
  subscribeDateSlotLocksByChair,
  WaitlistRequestRecord,
} from '../../../lib/bookingService';
import type { PortalLanguage } from '../../../onboarding/types';
import { getStudioOsCopy } from '../i18n/studioOsI18n';
import type { StudioNotificationItem } from '../types';
import {
  type AdminDataReadiness,
  type AdminSyncErrors,
  deriveAggregateFreshnessState,
  type StreamReadiness,
} from './adminSessionState';

export type { AdminDataReadiness, AdminSyncErrors, StreamReadiness };
export { deriveAggregateFreshnessState };

interface UseAdminRealtimeOptions {
  enabled: boolean;
  lang: PortalLanguage;
}

export function useAdminRealtime({ enabled, lang }: UseAdminRealtimeOptions) {
  const [todayStr, setTodayStr] = useState<string>(() => getTodayDateString());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [refreshNonce, setRefreshNonce] = useState<number>(0);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistRequestRecord[]>([]);
  const [todayDualLocks, setTodayDualLocks] = useState<DualChairDateLocksMap>(() =>
    createEmptyDualChairLocks()
  );

  const [loadingBookings, setLoadingBookings] = useState<boolean>(true);
  const [hasBookingsLoaded, setHasBookingsLoaded] = useState<boolean>(false);
  const [hasWaitlistLoaded, setHasWaitlistLoaded] = useState<boolean>(false);
  const [hasLocksLoaded, setHasLocksLoaded] = useState<boolean>(false);
  const [fromCache, setFromCache] = useState<boolean>(false);
  const [syncErrors, setSyncErrors] = useState<AdminSyncErrors>({
    bookings: '',
    waitlist: '',
    locks: '',
  });
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [lastSyncedAtMs, setLastSyncedAtMs] = useState<number | null>(null);

  const syncEpochRef = useRef<number>(0);
  const [externalRevision, setExternalRevision] = useState<number>(0);

  // Advance clock every 30s to keep hold expiry, next appointment countdown, and IST midnight rollover fresh
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
      const latestIstDate = getTodayDateString();
      setTodayStr((prev) => (prev === latestIstDate ? prev : latestIstDate));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onOffline = () => setIsOnline(false);
    const onOnline = () => {
      setIsOnline(true);
      setRefreshNonce((n) => n + 1);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      syncEpochRef.current += 1;
      setBookings([]);
      setWaitlist([]);
      setTodayDualLocks(createEmptyDualChairLocks());
      setLoadingBookings(false);
      setHasBookingsLoaded(false);
      setHasWaitlistLoaded(false);
      setHasLocksLoaded(false);
      setFromCache(false);
      setSyncErrors({ bookings: '', waitlist: '', locks: '' });
      setLastSyncedAtMs(null);
      return;
    }

    const epoch = ++syncEpochRef.current;
    setLoadingBookings(true);
    setHasBookingsLoaded(false);
    setHasWaitlistLoaded(false);
    setHasLocksLoaded(false);
    setSyncErrors({ bookings: '', waitlist: '', locks: '' });

    const unsubBookings = subscribeAdminTodayBookings(
      todayStr,
      (data, meta) => {
        if (syncEpochRef.current !== epoch) return;
        setBookings(data);
        setLoadingBookings(false);
        setHasBookingsLoaded(true);
        setFromCache(meta.fromCache);
        setSyncErrors((prev) => (prev.bookings ? { ...prev, bookings: '' } : prev));
        if (!meta.fromCache) {
          setLastSyncedAtMs(Date.now());
          setExternalRevision((v) => v + 1);
        }
      },
      (err) => {
        if (syncEpochRef.current !== epoch) return;
        setLoadingBookings(false);
        setSyncErrors((prev) => ({
          ...prev,
          bookings: err.message || 'Unable to synchronize bookings.',
        }));
      }
    );

    const unsubWaitlist = subscribeAdminActiveWaitlist(
      todayStr,
      (items) => {
        if (syncEpochRef.current !== epoch) return;
        setWaitlist(items);
        setHasWaitlistLoaded(true);
        setSyncErrors((prev) => (prev.waitlist ? { ...prev, waitlist: '' } : prev));
      },
      (err) => {
        if (syncEpochRef.current !== epoch) return;
        setSyncErrors((prev) => ({
          ...prev,
          waitlist: err.message || 'Unable to synchronize waitlist.',
        }));
      }
    );

    const unsubLocks = subscribeDateSlotLocksByChair(
      todayStr,
      (locks) => {
        if (syncEpochRef.current !== epoch) return;
        setTodayDualLocks(locks);
        setHasLocksLoaded(true);
        setSyncErrors((prev) => (prev.locks ? { ...prev, locks: '' } : prev));
      },
      (err) => {
        if (syncEpochRef.current !== epoch) return;
        setSyncErrors((prev) => ({
          ...prev,
          locks: err.message || 'Unable to synchronize slot locks.',
        }));
      }
    );

    return () => {
      syncEpochRef.current += 1;
      unsubBookings();
      unsubWaitlist();
      unsubLocks();
    };
  }, [enabled, todayStr, refreshNonce]);

  const manualRefresh = useCallback(() => {
    if (!enabled) return;
    setNowMs(Date.now());
    setHasBookingsLoaded(false);
    setHasWaitlistLoaded(false);
    setHasLocksLoaded(false);
    setRefreshNonce((n) => n + 1);
  }, [enabled]);

  const syncError = useMemo(() => {
    const parts = [syncErrors.bookings, syncErrors.waitlist, syncErrors.locks].filter(Boolean);
    return parts.join(' · ');
  }, [syncErrors]);

  const readiness = useMemo<AdminDataReadiness>(() => {
    const resolveStream = (
      loaded: boolean,
      err: string,
      cached = false
    ): StreamReadiness => {
      if (!enabled || !isOnline) return 'disconnected';
      if (err) return 'error';
      if (!loaded) return 'loading';
      return cached ? 'cached' : 'ready';
    };
    return {
      bookings: resolveStream(hasBookingsLoaded, syncErrors.bookings, fromCache),
      waitlist: resolveStream(hasWaitlistLoaded, syncErrors.waitlist),
      locks: resolveStream(hasLocksLoaded, syncErrors.locks),
      settings: !enabled || !isOnline ? 'disconnected' : 'ready',
    };
  }, [enabled, isOnline, hasBookingsLoaded, hasWaitlistLoaded, hasLocksLoaded, syncErrors, fromCache]);

  const freshnessState = useMemo(
    () =>
      deriveAggregateFreshnessState({
        enabled,
        isOnline,
        fromCache,
        syncErrors,
        hasBookingsLoaded,
        hasWaitlistLoaded,
        hasLocksLoaded,
      }),
    [
      enabled,
      isOnline,
      fromCache,
      syncErrors,
      hasBookingsLoaded,
      hasWaitlistLoaded,
      hasLocksLoaded,
    ]
  );

  const pendingHoldsCount = useMemo(
    () =>
      bookings.filter((b) => {
        if (b.status !== 'held') return false;
        if (typeof b.expiresAtMs === 'number' && b.expiresAtMs <= nowMs) return false;
        return true;
      }).length,
    [bookings, nowMs]
  );

  // Derived strictly from live operational data (never fabricated history)
  const notifications = useMemo<StudioNotificationItem[]>(() => {
    const copy = getStudioOsCopy(lang);
    const items: StudioNotificationItem[] = [];

    if (syncError) {
      items.push({
        id: 'sync_err',
        kind: 'sync_error',
        actionable: true,
        title: copy.syncErrorLabel,
        detail: syncError,
        timestampMs: nowMs,
      });
    }

    for (const b of bookings) {
      if (b.status !== 'held') continue;
      const msLeft = typeof b.expiresAtMs === 'number' ? b.expiresAtMs - nowMs : null;
      if (msLeft !== null && msLeft <= 0) continue;
      const isExpiringSoon = msLeft !== null && msLeft > 0 && msLeft <= 45 * 60_000;
      const slotRange = formatSlotRange(b.hour, getBookingSlotCount(b));
      items.push({
        id: `hold_${b.id}`,
        kind: isExpiringSoon ? 'expiring_hold' : 'pending_hold',
        actionable: true,
        title: isExpiringSoon
          ? `${copy.expiringSoon}: ${b.customerName}`
          : `${copy.pendingHoldLabel}: ${b.customerName}`,
        detail: `${b.serviceName} · ${formatPrettyDate(b.date, lang)} · ${slotRange}`,
        timestampMs: b.createdAtMs ?? nowMs,
        bookingId: b.id,
        moduleTarget: 'appointments',
      });
    }

    for (const w of waitlist) {
      if (w.status !== 'waiting') continue;
      items.push({
        id: `wl_${w.id}`,
        kind: 'waitlist',
        actionable: true,
        title: `${copy.waitlistLabel}: ${w.customerName}`,
        detail: `${w.serviceName} · ${formatPrettyDate(w.date, lang)}`,
        timestampMs: w.createdAt ? Date.parse(w.createdAt) || nowMs : nowMs,
        moduleTarget: 'overview',
      });
    }

    return items;
  }, [bookings, waitlist, syncError, lang, nowMs]);

  return {
    todayStr,
    nowMs,
    refreshNonce,
    externalRevision,
    bookings,
    waitlist,
    todayDualLocks,
    loadingBookings,
    hasBookingsLoaded,
    hasWaitlistLoaded,
    hasLocksLoaded,
    readiness,
    syncError,
    syncErrors,
    freshnessState,
    lastSyncedAtMs,
    pendingHoldsCount,
    notifications,
    manualRefresh,
  };
}
