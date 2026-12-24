import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingRecord,
  DualChairDateLocksMap,
  fetchAdminBookingById,
  fetchAdminBookingsByDateRange,
  fetchAdminSlotLocksByDateRange,
} from '../../../../lib/bookingService';
import {
  CalendarResourceFilter,
  CalendarViewMode,
  resolveCalendarRange,
  shiftCalendarDate,
} from './calendarRules';

export interface CalendarSeedNavigation {
  date?: string;
  resource?: CalendarResourceFilter;
  openBlockDialog?: boolean;
}

interface UseStudioCalendarOptions {
  todayStr: string;
  refreshNonce: number;
  seedNavigation?: CalendarSeedNavigation | null;
  onSeedConsumed?: () => void;
}

export function useStudioCalendar({
  todayStr,
  refreshNonce,
  seedNavigation,
  onSeedConsumed,
}: UseStudioCalendarOptions) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'agenda' : 'day'
  );
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [resourceFilter, setResourceFilter] = useState<CalendarResourceFilter>('all');
  const [blockDialogOpen, setBlockDialogOpen] = useState<boolean>(false);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [locksByDate, setLocksByDate] = useState<Record<string, DualChairDateLocksMap>>({});
  const [bookingsReady, setBookingsReady] = useState<boolean>(false);
  const [locksReady, setLocksReady] = useState<boolean>(false);
  const [fromCache, setFromCache] = useState<boolean>(false);
  const [isTruncated, setIsTruncated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [localReload, setLocalReload] = useState<number>(0);

  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [fetchedBooking, setFetchedBooking] = useState<BookingRecord | null>(null);

  const epochRef = useRef<number>(0);

  useEffect(() => {
    if (!seedNavigation) return;
    if (seedNavigation.date) setSelectedDate(seedNavigation.date);
    if (seedNavigation.resource) setResourceFilter(seedNavigation.resource);
    if (seedNavigation.openBlockDialog) setBlockDialogOpen(true);
    onSeedConsumed?.();
  }, [seedNavigation, onSeedConsumed]);

  const dateBounds = useMemo(
    () => resolveCalendarRange(viewMode, selectedDate),
    [viewMode, selectedDate]
  );

  const loadRange = useCallback(
    async (forceRefresh = false) => {
      const epoch = ++epochRef.current;
      setLoading(true);
      setError('');
      setBookingsReady(false);
      setLocksReady(false);

      try {
        const [bookingsRes, locksRes] = await Promise.all([
          fetchAdminBookingsByDateRange(dateBounds.startDate, dateBounds.endDate, {
            forceRefresh,
          }),
          fetchAdminSlotLocksByDateRange(dateBounds.startDate, dateBounds.endDate, {
            forceRefresh,
          }),
        ]);
        if (epochRef.current !== epoch) return;

        setBookings(bookingsRes.bookings);
        setLocksByDate(locksRes.locksByDate);
        setBookingsReady(true);
        setLocksReady(true);
        setFromCache(bookingsRes.fromCache || locksRes.fromCache);
        setIsTruncated(bookingsRes.isTruncated);
      } catch (err) {
        if (epochRef.current !== epoch) return;
        setError(err instanceof Error ? err.message : 'Unable to load calendar data.');
      } finally {
        if (epochRef.current === epoch) {
          setLoading(false);
        }
      }
    },
    [dateBounds.startDate, dateBounds.endDate]
  );

  useEffect(() => {
    void loadRange(refreshNonce > 0 || localReload > 0);
    return () => {
      epochRef.current += 1;
    };
  }, [loadRange, refreshNonce, localReload]);

  // Independent fetch by ID if selected booking isn't in current loaded range.
  // Clear previous fetchedBooking immediately so stale details never flash for another ID.
  useEffect(() => {
    setFetchedBooking(null);
    if (!selectedBookingId) return;
    const inRange = bookings.find((b) => b.id === selectedBookingId);
    if (inRange) {
      setFetchedBooking(inRange);
      return;
    }
    const targetId = selectedBookingId;
    let active = true;
    void fetchAdminBookingById(targetId)
      .then((res) => {
        if (!active) return;
        setFetchedBooking(res && res.id === targetId ? res : null);
      })
      .catch(() => {
        if (active) setFetchedBooking(null);
      });
    return () => {
      active = false;
    };
  }, [selectedBookingId, bookings]);

  const selectedBooking = useMemo(() => {
    if (!selectedBookingId) return null;
    const fromRange = bookings.find((b) => b.id === selectedBookingId);
    if (fromRange) return fromRange;
    return fetchedBooking && fetchedBooking.id === selectedBookingId ? fetchedBooking : null;
  }, [selectedBookingId, bookings, fetchedBooking]);

  return {
    viewMode,
    setViewMode,
    selectedDate,
    setSelectedDate,
    resourceFilter,
    setResourceFilter,
    blockDialogOpen,
    setBlockDialogOpen,
    dateBounds,
    bookings,
    locksByDate,
    bookingsReady,
    locksReady,
    dataReady: bookingsReady && locksReady && !error,
    fromCache,
    isTruncated,
    loading,
    error,
    selectedBookingId,
    setSelectedBookingId,
    selectedBooking,
    goPrev: () => setSelectedDate((d) => shiftCalendarDate(viewMode, d, -1)),
    goNext: () => setSelectedDate((d) => shiftCalendarDate(viewMode, d, 1)),
    goToday: () => setSelectedDate(todayStr),
    refresh: () => setLocalReload((n) => n + 1),
  };
}
