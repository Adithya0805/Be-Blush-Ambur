import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingRecord,
  fetchAdminBookingsByDateRange,
} from '../../../../lib/bookingService';
import {
  createAdminCustomerProfile,
  CustomerProfileRecord,
  deleteAdminCustomerProfile,
  DuplicateCustomerError,
  fetchAdminCustomerByPhone,
  fetchAdminCustomersPage,
  updateAdminCustomerProfile,
} from '../../../../lib/customerService';
import {
  buildCustomerCrmRows,
  computeCustomerMetrics,
  CustomerCrmRow,
  CustomerSegmentFilter,
  filterCustomerCrmRows,
  getCustomerAnalysisStartDate,
} from './customerRules';

interface UseCustomersOptions {
  todayStr: string;
  refreshNonce: number;
  onMutated: () => void;
}

export function useCustomers({ todayStr, refreshNonce, onMutated }: UseCustomersOptions) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [segment, setSegment] = useState<CustomerSegmentFilter>('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [lookbackDays] = useState(180);
  const [followUpThresholdDays] = useState(30);

  const [profiles, setProfiles] = useState<CustomerProfileRecord[]>([]);
  const [totalSavedCount, setTotalSavedCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [isBookingsTruncated, setIsBookingsTruncated] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');
  const [localReload, setLocalReload] = useState(0);

  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [fetchedProfile, setFetchedProfile] = useState<CustomerProfileRecord | null>(null);

  const epochRef = useRef(0);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadDirectory = useCallback(async () => {
    const epoch = ++epochRef.current;
    setLoading(true);
    setError('');
    try {
      const startDate = getCustomerAnalysisStartDate(todayStr, lookbackDays);
      const [pageRes, bookingsRes] = await Promise.all([
        fetchAdminCustomersPage({
          search: debouncedSearch,
          vipOnly: segment === 'vip',
          preferredChair:
            segment === 'salon' ? 'salon' : segment === 'bridal' ? 'bridal' : 'all',
          page,
          pageSize,
        }),
        fetchAdminBookingsByDateRange(startDate, todayStr, {
          forceRefresh: refreshNonce > 0 || localReload > 0,
        }),
      ]);
      if (epochRef.current !== epoch) return;

      setProfiles(pageRes.profiles);
      setTotalSavedCount(pageRes.totalCount);
      setHasMore(pageRes.hasMore);
      setBookings(bookingsRes.bookings);
      setIsBookingsTruncated(bookingsRes.isTruncated);
      setFromCache(bookingsRes.fromCache);
      setHasLoaded(true);
    } catch (err) {
      if (epochRef.current !== epoch) return;
      setError(err instanceof Error ? err.message : 'Unable to load customers.');
    } finally {
      if (epochRef.current === epoch) {
        setLoading(false);
      }
    }
  }, [
    todayStr,
    lookbackDays,
    debouncedSearch,
    segment,
    page,
    pageSize,
    refreshNonce,
    localReload,
  ]);

  useEffect(() => {
    void loadDirectory();
    return () => {
      epochRef.current += 1;
    };
  }, [loadDirectory]);

  const allPageRows = useMemo(
    () =>
      buildCustomerCrmRows({
        profiles,
        bookings,
        todayStr,
        followUpThresholdDays,
      }),
    [profiles, bookings, todayStr, followUpThresholdDays]
  );

  const visibleRows = useMemo(
    () =>
      filterCustomerCrmRows({
        rows: allPageRows,
        segment,
        search: debouncedSearch,
      }),
    [allPageRows, segment, debouncedSearch]
  );

  const metrics = useMemo(
    () =>
      computeCustomerMetrics({
        rows: allPageRows,
        totalSavedCount,
        isDataReady: hasLoaded && !error,
        isBookingsTruncated,
      }),
    [allPageRows, totalSavedCount, hasLoaded, error, isBookingsTruncated]
  );

  // Independent profile lookup if selected phone isn't on current page
  useEffect(() => {
    setFetchedProfile(null);
    if (!selectedPhone) return;
    const onPage = profiles.find((p) => p.phoneDigits.slice(-10) === selectedPhone.slice(-10));
    if (onPage) {
      setFetchedProfile(onPage);
      return;
    }
    const target = selectedPhone;
    let active = true;
    void fetchAdminCustomerByPhone(target)
      .then((res) => {
        if (!active) return;
        setFetchedProfile(
          res && res.phoneDigits.slice(-10) === target.slice(-10) ? res : null
        );
      })
      .catch(() => {
        if (active) setFetchedProfile(null);
      });
    return () => {
      active = false;
    };
  }, [selectedPhone, profiles]);

  const selectedCustomer: CustomerCrmRow | null = useMemo(() => {
    if (!selectedPhone) return null;
    const target10 = selectedPhone.slice(-10);
    const fromPage = allPageRows.find((r) => r.phoneDigits.slice(-10) === target10);
    if (fromPage) return fromPage;
    if (!fetchedProfile || fetchedProfile.phoneDigits.slice(-10) !== target10) return null;
    return (
      buildCustomerCrmRows({
        profiles: [fetchedProfile],
        bookings,
        todayStr,
        followUpThresholdDays,
      })[0] ?? null
    );
  }, [selectedPhone, allPageRows, fetchedProfile, bookings, todayStr, followUpThresholdDays]);

  const createCustomer = useCallback(
    async (input: Partial<CustomerProfileRecord>) => {
      const created = await createAdminCustomerProfile(input);
      setLocalReload((n) => n + 1);
      onMutated();
      return created;
    },
    [onMutated]
  );

  const updateCustomer = useCallback(
    async (phoneKey: string, input: Partial<CustomerProfileRecord>) => {
      const updated = await updateAdminCustomerProfile(phoneKey, input);
      setLocalReload((n) => n + 1);
      onMutated();
      return updated;
    },
    [onMutated]
  );

  const deleteCustomer = useCallback(
    async (phoneKey: string) => {
      await deleteAdminCustomerProfile(phoneKey);
      if (selectedPhone && selectedPhone.slice(-10) === phoneKey.slice(-10)) {
        setSelectedPhone(null);
      }
      setLocalReload((n) => n + 1);
      onMutated();
    },
    [onMutated, selectedPhone]
  );

  return {
    searchInput,
    setSearchInput,
    segment,
    setSegment: (next: CustomerSegmentFilter) => {
      setSegment(next);
      setPage(1);
    },
    page,
    setPage,
    pageSize,
    lookbackDays,
    followUpThresholdDays,
    visibleRows,
    totalSavedCount,
    hasMore,
    bookings,
    loading,
    hasLoaded,
    error,
    fromCache,
    metrics,
    selectedPhone,
    setSelectedPhone,
    selectedCustomer,
    refresh: () => setLocalReload((n) => n + 1),
    createCustomer,
    updateCustomer,
    deleteCustomer,
    isDuplicateError: (err: unknown): err is DuplicateCustomerError =>
      err instanceof DuplicateCustomerError,
  };
}
