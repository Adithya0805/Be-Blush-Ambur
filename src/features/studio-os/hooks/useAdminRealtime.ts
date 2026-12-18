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
import type { DataFreshnessState, StudioNotificationItem } from '../types';

interface UseAdminRealtimeOptions {
  enabled: boolean;
  lang: PortalLanguage;
}

export function useAdminRealtime({ enabled, lang }: UseAdminRealtimeOptions) {
  const todayStr = getTodayDateString();
  const [refreshNonce, setRefreshNonce] = useState<number>(0);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistRequestRecord[]>([]);
  const [todayDualLocks, setTodayDualLocks] = useState<DualChairDateLocksMap>(() =>
    createEmptyDualChairLocks()
  );
  const [loadingBookings, setLoadingBookings] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string>('');
  const [freshnessState, setFreshnessState] = useState<DataFreshnessState>('refreshing');
  const [lastSyncedAtMs, setLastSyncedAtMs] = useState<number | null>(null);

  const syncEpochRef = useRef<number>(0);

  useEffect(() => {
    const onOffline = () => setFreshnessState('disconnected');
    const onOnline = () => {
      setFreshnessState('refreshing');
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
      setBookings([]);
      setWaitlist([]);
      setTodayDualLocks(createEmptyDualChairLocks());
      setLoadingBookings(false);
      setSyncError('');
      setFreshnessState('disconnected');
      return;
    }

    const epoch = ++syncEpochRef.current;
    setLoadingBookings(true);
    setSyncError('');
    setFreshnessState(typeof navigator !== 'undefined' && !navigator.onLine ? 'disconnected' : 'refreshing');

    const unsubBookings = subscribeAdminTodayBookings(
      todayStr,
      (data, meta) => {
        if (syncEpochRef.current !== epoch) return;
        setBookings(data);
        setLoadingBookings(false);
        setSyncError('');
        if (meta.fromCache) {
          setFreshnessState('cached');
        } else {
          setFreshnessState(
            typeof navigator !== 'undefined' && !navigator.onLine ? 'disconnected' : 'connected'
          );
          setLastSyncedAtMs(Date.now());
        }
      },
      (err) => {
        if (syncEpochRef.current !== epoch) return;
        setSyncError(err.message || 'Unable to synchronize bookings.');
        setLoadingBookings(false);
        setFreshnessState(
          typeof navigator !== 'undefined' && !navigator.onLine ? 'disconnected' : 'error'
        );
      }
    );

    const unsubWaitlist = subscribeAdminActiveWaitlist(
      todayStr,
      (items) => {
        if (syncEpochRef.current !== epoch) return;
        setWaitlist(items);
      },
      () => {}
    );

    const unsubLocks = subscribeDateSlotLocksByChair(
      todayStr,
      (locks) => {
        if (syncEpochRef.current !== epoch) return;
        setTodayDualLocks(locks);
      },
      () => {}
    );

    return () => {
      unsubBookings();
      unsubWaitlist();
      unsubLocks();
    };
  }, [enabled, todayStr, refreshNonce]);

  const manualRefresh = useCallback(() => {
    if (!enabled) return;
    setFreshnessState('refreshing');
    setRefreshNonce((n) => n + 1);
  }, [enabled]);

  const pendingHoldsCount = useMemo(
    () => bookings.filter((b) => b.status === 'held').length,
    [bookings]
  );

  // Derived strictly from live operational data (never fabricated history)
  const notifications = useMemo<StudioNotificationItem[]>(() => {
    const copy = getStudioOsCopy(lang);
    const items: StudioNotificationItem[] = [];
    const nowMs = Date.now();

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
      const isExpiringSoon = msLeft !== null && msLeft > 0 && msLeft <= 30 * 60_000;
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
  }, [bookings, waitlist, syncError, lang]);

  return {
    todayStr,
    refreshNonce,
    bookings,
    waitlist,
    todayDualLocks,
    loadingBookings,
    syncError,
    freshnessState,
    lastSyncedAtMs,
    pendingHoldsCount,
    notifications,
    manualRefresh,
  };
}
