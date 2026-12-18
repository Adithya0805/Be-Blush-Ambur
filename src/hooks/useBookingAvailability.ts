import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChairId,
  createEmptyDualChairLocks,
  DualChairDateLocks,
  evaluateConsecutiveStartHour,
  formatHourLabel,
  formatSlotRange,
  getEligibleChairsForSelection,
  isSlotLockBlocking,
  pad2,
  subscribeDateSlotLocksByChair,
} from '../lib/bookingService';
import {
  findHolidayForDate,
  getChairHoursFromSettings,
  getLocalizedHolidayLabel,
  StudioSettingsRecord,
} from '../lib/studioSettings';
import type { PortalLanguage } from '../onboarding/types';

export interface AvailableTimeSlot {
  hour: number;
  endHour: number;
  label: string;
  rangeLabel: string;
  chairId: ChairId;
  isEarliest: boolean;
}

export function getKolkataDateString(offsetDays = 0): string {
  const now = new Date();
  const baseMs = now.getTime() + offsetDays * 86_400_000;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(baseMs));
}

export function isKolkataSlotInPast(dateStr: string, hour: number, nowMs = Date.now()): boolean {
  const iso = `${dateStr}T${pad2(hour)}:00:00+05:30`;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return false;
  return ms <= nowMs;
}

interface UseBookingAvailabilityOptions {
  selectedDate: string;
  requiredSlots: number;
  isBridalSelection: boolean;
  studioSettings: StudioSettingsRecord;
  lang: PortalLanguage;
}

export function useBookingAvailability({
  selectedDate,
  requiredSlots,
  isBridalSelection,
  studioSettings,
  lang,
}: UseBookingAvailabilityOptions) {
  const [dualLocks, setDualLocks] = useState<DualChairDateLocks>(() => createEmptyDualChairLocks());
  const [loading, setLoading] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string>('');
  const [retryTick, setRetryTick] = useState<number>(0);

  const retry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStreamError('');

    const unsubscribe = subscribeDateSlotLocksByChair(
      selectedDate,
      (locks) => {
        if (!active) return;
        setDualLocks(locks);
        setLoading(false);
        setStreamError('');
      },
      (err) => {
        if (!active) return;
        setStreamError(err.message || 'Unable to sync live availability.');
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [selectedDate, retryTick]);

  // Eligible chairs are determined explicitly by policy (salon vs bridal)
  const eligibleChairs: ChairId[] = useMemo(
    () => getEligibleChairsForSelection(isBridalSelection),
    [isBridalSelection]
  );

  const holidayInfo = useMemo(() => {
    const salonHoliday = findHolidayForDate(studioSettings, selectedDate, 'salon');
    const bridalHoliday = findHolidayForDate(studioSettings, selectedDate, 'bridal');
    if (isBridalSelection) {
      if (bridalHoliday) {
        return { closedForAll: true, label: getLocalizedHolidayLabel(bridalHoliday, lang) };
      }
    } else if (salonHoliday && bridalHoliday) {
      return { closedForAll: true, label: getLocalizedHolidayLabel(salonHoliday, lang) };
    }
    return { closedForAll: false, label: '' };
  }, [studioSettings, selectedDate, isBridalSelection, lang]);

  const availableSlots = useMemo<AvailableTimeSlot[]>(() => {
    if (loading || streamError || holidayInfo.closedForAll) return [];
    if (requiredSlots < 1 || requiredSlots > 6) return [];

    const nowMs = Date.now();
    const hourToChair = new Map<number, ChairId>();

    // Prefer salon chair first for standard services, falling back to bridal chair during standard salon hours
    for (const chairId of eligibleChairs) {
      const chairHoliday = findHolidayForDate(studioSettings, selectedDate, chairId);
      if (chairHoliday) continue;

      const chairHours = getChairHoursFromSettings(studioSettings, chairId);
      const closeHour =
        chairId === 'bridal' ? studioSettings.bridalCloseHour : studioSettings.salonCloseHour;
      const salonOpen = studioSettings.salonOpenHour;
      const locks = dualLocks[chairId] ?? {};

      for (const hour of chairHours) {
        // Regular non-bridal services stay within standard salon hours
        if (!isBridalSelection && hour < salonOpen) continue;
        if (hour + requiredSlots > closeHour) continue;
        if (isKolkataSlotInPast(selectedDate, hour, nowMs)) continue;
        if (hourToChair.has(hour)) continue;

        const evalRes = evaluateConsecutiveStartHour(
          selectedDate,
          hour,
          requiredSlots,
          locks,
          chairId
        );
        if (!evalRes.available) continue;

        // Extra check for active locks in case local clock differs slightly from Kolkata
        const hasBlockingLock = evalRes.hours.some((h: number) => isSlotLockBlocking(locks[h], nowMs));
        if (hasBlockingLock) continue;

        hourToChair.set(hour, chairId);
      }
    }

    const sortedHours = Array.from(hourToChair.keys()).sort((a, b) => a - b);
    return sortedHours.map((hour, idx) => ({
      hour,
      endHour: hour + requiredSlots,
      label: formatHourLabel(hour),
      rangeLabel: formatSlotRange(hour, requiredSlots),
      chairId: hourToChair.get(hour)!,
      isEarliest: idx === 0,
    }));
  }, [
    loading,
    streamError,
    holidayInfo.closedForAll,
    requiredSlots,
    eligibleChairs,
    studioSettings,
    selectedDate,
    isBridalSelection,
    dualLocks,
  ]);

  const earliestSlot = availableSlots[0] ?? null;

  return {
    loading,
    streamError,
    holidayInfo,
    availableSlots,
    earliestSlot,
    retry,
  };
}
