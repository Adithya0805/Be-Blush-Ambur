import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingRecord,
  ChairId,
  createSlotHold,
  isBridalServiceSelection,
  normalizeIndianPhone,
  validateBookingDurationMinutes,
} from '../lib/bookingService';
import {
  CatalogServiceRecord,
  formatServicePriceLocalized,
  getLocalizedServiceName,
} from '../lib/servicesCatalog';
import { useStudioSettings } from '../lib/studioSettings';
import type { PortalLanguage } from '../onboarding/types';
import { getKolkataDateString, useBookingAvailability } from './useBookingAvailability';

export type ExpressBookingStep = 1 | 2 | 3;

const DRAFT_STORAGE_KEY = 'beblush_express_draft_v2';

interface ExpressDraftNonPii {
  serviceIds: string[];
  date: string;
}

function readSafeDraft(): ExpressDraftNonPii | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExpressDraftNonPii>;
    return {
      serviceIds: Array.isArray(parsed.serviceIds)
        ? parsed.serviceIds.filter((v): v is string => typeof v === 'string')
        : [],
      date: typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
        ? parsed.date
        : getKolkataDateString(0),
    };
  } catch {
    return null;
  }
}

function writeSafeDraft(draft: ExpressDraftNonPii): void {
  try {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

function resolveInitialServiceIds(
  preselectedServiceId: string | undefined,
  bagServiceIds: string[],
  publishedServices: CatalogServiceRecord[]
): string[] {
  const validIds = new Set(publishedServices.map((s) => s.id));
  if (bagServiceIds.length > 0) {
    const filtered = bagServiceIds.filter((id) => validIds.has(id));
    if (filtered.length > 0) return Array.from(new Set(filtered));
  }
  if (preselectedServiceId) {
    const trimmed = preselectedServiceId.trim();
    if (validIds.has(trimmed)) return [trimmed];
    const lower = trimmed.toLowerCase();
    const slug = lower.replace(/[^a-z0-9]/g, '');
    const matched =
      publishedServices.find((s) => s.name.toLowerCase() === lower) ||
      publishedServices.find((s) => s.name.toLowerCase().includes(lower)) ||
      (slug
        ? publishedServices.find(
            (s) =>
              s.id.toLowerCase().replace(/[^a-z0-9]/g, '').includes(slug) ||
              s.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(slug)
          )
        : undefined);
    if (matched) return [matched.id];
  }
  return [];
}

export interface UseBookingFlowOptions {
  lang: PortalLanguage;
  publishedServices: CatalogServiceRecord[];
  preselectedServiceId?: string;
  preselectedNotes?: string;
  bagServiceIds?: string[];
  onClearBag?: () => void;
}

export function useBookingFlow({
  lang,
  publishedServices,
  preselectedServiceId,
  preselectedNotes,
  bagServiceIds = [],
  onClearBag,
}: UseBookingFlowOptions) {
  const studioSettings = useStudioSettings();
  const todayStr = getKolkataDateString(0);
  const tomorrowStr = getKolkataDateString(1);

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    const resolved = resolveInitialServiceIds(preselectedServiceId, bagServiceIds, publishedServices);
    if (resolved.length > 0) return resolved;
    const draft = readSafeDraft();
    return draft?.serviceIds ?? [];
  });

  const hasInitialPreselection = useMemo(
    () => resolveInitialServiceIds(preselectedServiceId, bagServiceIds, publishedServices).length > 0,
    [preselectedServiceId, bagServiceIds, publishedServices]
  );

  const [step, setStep] = useState<ExpressBookingStep>(() => (hasInitialPreselection ? 2 : 1));
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const draft = readSafeDraft();
    if (draft?.date && draft.date >= todayStr) return draft.date;
    return todayStr;
  });
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [selectedChairId, setSelectedChairId] = useState<ChairId>('salon');

  // Step 3 fields (never persisted to web storage to protect PII)
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>(preselectedNotes || '');
  const [notesExpanded, setNotesExpanded] = useState<boolean>(Boolean(preselectedNotes));

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [slotConflictNotice, setSlotConflictNotice] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const attemptIdempotencyRef = useRef<{ signature: string; key: string } | null>(null);
  const prevPreselectRef = useRef<string | undefined>(preselectedServiceId);

  // Sync if caller passes a new preselectedServiceId while mounted
  useEffect(() => {
    if (preselectedServiceId && preselectedServiceId !== prevPreselectRef.current) {
      prevPreselectRef.current = preselectedServiceId;
      const resolved = resolveInitialServiceIds(preselectedServiceId, [], publishedServices);
      if (resolved.length > 0) {
        setSelectedServiceIds(resolved);
        setSelectedHour(null);
        setConfirmedBooking(null);
        setStep(2);
      }
    }
  }, [preselectedServiceId, publishedServices]);

  // Filter out services if an owner unpublishes them while in progress
  const selectedServices = useMemo(() => {
    const byId = new Map(publishedServices.map((s) => [s.id, s]));
    return selectedServiceIds
      .map((id) => byId.get(id))
      .filter((s): s is CatalogServiceRecord => Boolean(s));
  }, [selectedServiceIds, publishedServices]);

  useEffect(() => {
    if (publishedServices.length === 0) return;
    const validIds = new Set(publishedServices.map((s) => s.id));
    setSelectedServiceIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [publishedServices]);

  // Persist only non-PII draft state
  useEffect(() => {
    writeSafeDraft({ serviceIds: selectedServiceIds, date: selectedDate });
  }, [selectedServiceIds, selectedDate]);

  const totalMinutes = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.estimatedMinutes, 0),
    [selectedServices]
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.price, 0),
    [selectedServices]
  );

  const hasOnwards = useMemo(
    () => selectedServices.some((s) => s.isOnwards),
    [selectedServices]
  );

  const totalPriceLabel = useMemo(
    () =>
      selectedServices.length > 0
        ? formatServicePriceLocalized(totalPrice, hasOnwards, lang)
        : '—',
    [selectedServices.length, totalPrice, hasOnwards, lang]
  );

  const durationValidation = useMemo(
    () => validateBookingDurationMinutes(totalMinutes),
    [totalMinutes]
  );

  const requiredSlots = durationValidation.valid ? durationValidation.slotCount : 1;

  const isBridalSelection = useMemo(
    () => selectedServices.some((s) => isBridalServiceSelection(s.id, s.name)),
    [selectedServices]
  );

  const availability = useBookingAvailability({
    selectedDate,
    requiredSlots,
    isBridalSelection,
    studioSettings,
    lang,
  });

  // Preserve customer selections and warn clearly if selectedHour becomes unavailable via Realtime or service change
  useEffect(() => {
    if (selectedHour === null || availability.loading || availability.streamError) return;
    const stillValid = availability.availableSlots.find((s) => s.hour === selectedHour);
    if (stillValid) {
      setSelectedChairId(stillValid.chairId);
      setSlotConflictNotice('');
    } else {
      setSelectedHour(null);
      setSlotConflictNotice(
        lang === 'ta'
          ? 'நீங்கள் தேர்ந்தெடுத்த நேரம் இப்போது கிடைக்கவில்லை. கீழே உள்ள அடுத்த நேரத்தைத் தேர்ந்தெடுக்கவும்.'
          : 'Your previously selected time is no longer available. Please pick another open time below.'
      );
      if (step === 3) {
        setStep(2);
      }
    }
  }, [
    selectedHour,
    availability.loading,
    availability.streamError,
    availability.availableSlots,
    lang,
    step,
  ]);

  const toggleService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
    );
    setSubmitError('');
  }, []);

  const removeService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) => prev.filter((id) => id !== serviceId));
    setSubmitError('');
  }, []);

  const clearServices = useCallback(() => {
    setSelectedServiceIds([]);
    setSelectedHour(null);
    setSubmitError('');
  }, []);

  const selectDate = useCallback((dateStr: string) => {
    setSelectedDate(dateStr);
    setSelectedHour(null);
    setSlotConflictNotice('');
    setSubmitError('');
  }, []);

  const selectTimeSlot = useCallback((hour: number, chairId: ChairId) => {
    setSelectedHour(hour);
    setSelectedChairId(chairId);
    setSlotConflictNotice('');
    setSubmitError('');
  }, []);

  const goToStep = useCallback(
    (targetStep: ExpressBookingStep) => {
      if (targetStep === 2 && (selectedServices.length === 0 || !durationValidation.valid)) {
        return;
      }
      if (targetStep === 3 && (selectedServices.length === 0 || selectedHour === null)) {
        return;
      }
      setSubmitError('');
      setStep(targetStep);
    },
    [selectedServices.length, durationValidation.valid, selectedHour]
  );

  const submitBooking = useCallback(async () => {
    if (submitting) return;
    setSubmitError('');

    if (selectedServices.length === 0) {
      setStep(1);
      return;
    }
    if (!durationValidation.valid) {
      setSubmitError(lang === 'ta' ? durationValidation.messageTa : durationValidation.messageEn);
      setStep(1);
      return;
    }
    if (selectedHour === null) {
      setSubmitError(
        lang === 'ta' ? 'தயவுசெய்து ஒரு நேரத்தைத் தேர்ந்தெடுக்கவும்.' : 'Please select an appointment time.'
      );
      setStep(2);
      return;
    }
    if (customerName.trim().length < 2) {
      setSubmitError(
        lang === 'ta' ? 'தயவுசெய்து உங்கள் முழுப் பெயரை உள்ளிடவும்.' : 'Please enter your full name.'
      );
      return;
    }
    const normalizedPhone = normalizeIndianPhone(customerPhone);
    if (!normalizedPhone) {
      setSubmitError(
        lang === 'ta'
          ? 'சரியான 10 இலக்க இந்திய மொபைல் எண்ணை உள்ளிடவும்.'
          : 'Please enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    const primary = selectedServices[0];
    const summaryTitle =
      selectedServices.length === 1
        ? getLocalizedServiceName(primary, lang)
        : `${getLocalizedServiceName(primary, lang)} + ${selectedServices.length - 1} more`;

    const attemptSignature = JSON.stringify({
      date: selectedDate,
      chair: selectedChairId,
      hour: selectedHour,
      serviceIds: selectedServices.map((s) => s.id),
      customerName: customerName.trim(),
      customerPhone: normalizedPhone,
      notes: notes.trim(),
    });

    if (
      !attemptIdempotencyRef.current ||
      attemptIdempotencyRef.current.signature !== attemptSignature
    ) {
      const key =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `bkidem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      attemptIdempotencyRef.current = { signature: attemptSignature, key };
    }

    setSubmitting(true);
    try {
      const booking = await createSlotHold({
        date: selectedDate,
        chairId: selectedChairId,
        hour: selectedHour,
        slotCount: requiredSlots,
        estimatedMinutes: totalMinutes,
        serviceId: primary.id,
        serviceIds: selectedServices.map((s) => s.id),
        serviceName: summaryTitle,
        priceLabel: totalPriceLabel,
        customerName: customerName.trim(),
        customerPhone: normalizedPhone,
        notes: notes.trim(),
        idempotencyKey: attemptIdempotencyRef.current.key,
      });

      attemptIdempotencyRef.current = null;
      setConfirmedBooking(booking);
      onClearBag?.();
      writeSafeDraft({ serviceIds: [], date: todayStr });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : lang === 'ta'
          ? 'இப்போது முன்பதிவு செய்ய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : 'Unable to submit your request right now. Your details are saved—please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    selectedServices,
    durationValidation,
    lang,
    selectedHour,
    customerName,
    customerPhone,
    selectedDate,
    selectedChairId,
    notes,
    requiredSlots,
    totalMinutes,
    totalPriceLabel,
    onClearBag,
    todayStr,
  ]);

  const resetForNewBooking = useCallback(() => {
    setConfirmedBooking(null);
    setSelectedServiceIds([]);
    setSelectedHour(null);
    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
    setNotesExpanded(false);
    setSubmitError('');
    setSlotConflictNotice('');
    setStep(1);
  }, []);

  return {
    step,
    todayStr,
    tomorrowStr,
    selectedDate,
    selectedHour,
    selectedChairId,
    selectedServiceIds,
    selectedServices,
    totalMinutes,
    totalPrice,
    totalPriceLabel,
    requiredSlots,
    durationValidation,
    isBridalSelection,
    availability,
    studioSettings,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    notes,
    setNotes,
    notesExpanded,
    setNotesExpanded,
    submitting,
    submitError,
    setSubmitError,
    slotConflictNotice,
    confirmedBooking,
    toggleService,
    removeService,
    clearServices,
    selectDate,
    selectTimeSlot,
    goToStep,
    submitBooking,
    resetForNewBooking,
  };
}
