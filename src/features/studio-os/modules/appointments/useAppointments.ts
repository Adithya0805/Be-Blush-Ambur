import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingRecord,
  ChairId,
  fetchAdminBookingsDirectory,
} from '../../../../lib/bookingService';
import {
  AppointmentDatePreset,
  computeAppointmentMetrics,
  normalizePhoneSearch,
  resolvePresetDateRange,
} from './appointmentRules';

export interface AppointmentFilterPresetSeed {
  preset?: AppointmentDatePreset;
  status?: BookingRecord['status'] | 'all';
  selectedBookingId?: string | null;
}

interface UseAppointmentsOptions {
  todayStr: string;
  nowMs: number;
  refreshNonce: number;
  seedFilter?: AppointmentFilterPresetSeed | null;
  onSeedConsumed?: () => void;
}

export function useAppointments({
  todayStr,
  nowMs,
  refreshNonce,
  seedFilter,
  onSeedConsumed,
}: UseAppointmentsOptions) {
  const [preset, setPreset] = useState<AppointmentDatePreset>('today');
  const [customStart, setCustomStart] = useState<string>(todayStr);
  const [customEnd, setCustomEnd] = useState<string>(todayStr);
  const [statusFilter, setStatusFilter] = useState<BookingRecord['status'] | 'all'>('all');
  const [chairFilter, setChairFilter] = useState<ChairId | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<BookingRecord['source'] | 'all'>('all');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'date_asc' | 'date_desc' | 'created_desc'>('date_asc');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(25);

  const [rows, setRows] = useState<BookingRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [localReload, setLocalReload] = useState<number>(0);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  const epochRef = useRef<number>(0);

  // Consume incoming navigation filter seed (e.g. from Business Overview or Notification Drawer)
  useEffect(() => {
    if (!seedFilter) return;
    if (seedFilter.preset) setPreset(seedFilter.preset);
    if (seedFilter.status !== undefined) setStatusFilter(seedFilter.status);
    if (seedFilter.selectedBookingId !== undefined) {
      setSelectedBookingId(seedFilter.selectedBookingId);
    }
    setPage(1);
    onSeedConsumed?.();
  }, [seedFilter, onSeedConsumed]);

  // Debounce search input (250ms)
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(normalizePhoneSearch(searchInput));
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const dateBounds = useMemo(
    () => resolvePresetDateRange(preset, todayStr, customStart, customEnd),
    [preset, todayStr, customStart, customEnd]
  );

  const loadDirectory = useCallback(async () => {
    const epoch = ++epochRef.current;
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminBookingsDirectory({
        startDate: dateBounds.startDate,
        endDate: dateBounds.endDate,
        status: statusFilter,
        chairId: chairFilter,
        source: sourceFilter,
        search: debouncedSearch,
        page,
        pageSize,
        sortOrder,
      });
      if (epochRef.current !== epoch) return;
      setRows(res.bookings);
      setTotalCount(res.totalCount);
      setHasMore(res.hasMore);
      setHasLoaded(true);
    } catch (err) {
      if (epochRef.current !== epoch) return;
      setError(err instanceof Error ? err.message : 'Unable to load appointments.');
    } finally {
      if (epochRef.current === epoch) {
        setLoading(false);
      }
    }
  }, [
    dateBounds.startDate,
    dateBounds.endDate,
    statusFilter,
    chairFilter,
    sourceFilter,
    debouncedSearch,
    page,
    pageSize,
    sortOrder,
  ]);

  useEffect(() => {
    void loadDirectory();
    return () => {
      epochRef.current += 1;
    };
  }, [loadDirectory, refreshNonce, localReload]);

  const metrics = useMemo(
    () =>
      computeAppointmentMetrics({
        bookings: rows,
        nowMs,
        isDataReady: hasLoaded && !error,
        totalCount,
      }),
    [rows, nowMs, hasLoaded, error, totalCount]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (preset !== 'today') count += 1;
    if (statusFilter !== 'all') count += 1;
    if (chairFilter !== 'all') count += 1;
    if (sourceFilter !== 'all') count += 1;
    if (debouncedSearch) count += 1;
    return count;
  }, [preset, statusFilter, chairFilter, sourceFilter, debouncedSearch]);

  const clearFilters = useCallback(() => {
    setPreset('today');
    setCustomStart(todayStr);
    setCustomEnd(todayStr);
    setStatusFilter('all');
    setChairFilter('all');
    setSourceFilter('all');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  }, [todayStr]);

  const selectedBooking = useMemo(
    () => (selectedBookingId ? rows.find((r) => r.id === selectedBookingId) ?? null : null),
    [rows, selectedBookingId]
  );

  const retryLoad = useCallback(() => setLocalReload((n) => n + 1), []);

  return {
    preset,
    setPreset: (next: AppointmentDatePreset) => {
      setPreset(next);
      setPage(1);
    },
    customStart,
    setCustomStart: (val: string) => {
      setCustomStart(val);
      setPage(1);
    },
    customEnd,
    setCustomEnd: (val: string) => {
      setCustomEnd(val);
      setPage(1);
    },
    dateBounds,
    statusFilter,
    setStatusFilter: (val: BookingRecord['status'] | 'all') => {
      setStatusFilter(val);
      setPage(1);
    },
    chairFilter,
    setChairFilter: (val: ChairId | 'all') => {
      setChairFilter(val);
      setPage(1);
    },
    sourceFilter,
    setSourceFilter: (val: BookingRecord['source'] | 'all') => {
      setSourceFilter(val);
      setPage(1);
    },
    searchInput,
    setSearchInput,
    debouncedSearch,
    sortOrder,
    setSortOrder,
    page,
    setPage,
    pageSize,
    rows,
    totalCount,
    hasMore,
    loading,
    hasLoaded,
    error,
    metrics,
    activeFilterCount,
    clearFilters,
    selectedBookingId,
    setSelectedBookingId,
    selectedBooking,
    retryLoad,
  };
}
