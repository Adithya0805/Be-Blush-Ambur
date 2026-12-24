import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingRecord,
  ChairId,
  createSlotHold,
  isBridalServiceSelection,
  localizeBookingErrorMessage,
  normalizeIndianPhone,
  validateBookingDurationMinutes,
} from '../lib/bookingService';
import {
  CatalogServiceRecord,
  fetchAuthoritativePublishedServices,
  formatServicePriceLocalized,
  getLocalizedServiceName,
  type PublicSyncStatus,
} from '../lib/servicesCatalog';
import {
  captureServiceSnapshot,
  revalidateBookingSelectionAgainstCatalogue,
  type AcknowledgedServiceSnapshot,
  type BookingCatalogueRevalidationResult,
} from '../lib/bookingCatalogueRevalidation';
import { useStudioSettings } from '../lib/studioSettings';
import type { PortalLanguage } from '../onboarding/types';
import { getKolkataDateString, useBookingAvailability } from './useBookingAvailability';

export type ExpressBookingStep = 1 | 2 | 3;

const DRAFT_STORAGE_KEY = 'beblush_express_draft_v2';
const IDEM_STORAGE_KEY = 'beblush_express_idem_v2';

interface ExpressDraftNonPii {
  serviceIds: string[];
  date: string;
}

interface NonPiiIdempotencyRecovery {
  signatureHash: string;
  key: string;
  createdAtMs: number;
}

function hashSignatureClient(raw: string): string {
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function readIdempotencyRecovery(signatureHash: string): string | null {
  try {
    const raw = sessionStorage.getItem(IDEM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NonPiiIdempotencyRecovery>;
    if (
      parsed.signatureHash === signatureHash &&
      typeof parsed.key === 'string' &&
      typeof parsed.createdAtMs === 'number' &&
      Date.now() - parsed.createdAtMs < 3 * 60 * 60 * 1000
    ) {
      return parsed.key;
    }
    return null;
  } catch {
    return null;
  }
}

function writeIdempotencyRecovery(rec: NonPiiIdempotencyRecovery | null): void {
  try {
    if (!rec) {
      sessionStorage.removeItem(IDEM_STORAGE_KEY);
    } else {
      sessionStorage.setItem(IDEM_STORAGE_KEY, JSON.stringify(rec));
    }
  } catch {
    // Ignore storage errors
  }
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
  catalogueSyncStatus?: PublicSyncStatus;
  preselectedServiceId?: string;
  preselectedNotes?: string;
  bagServiceIds?: string[];
  onClearBag?: () => void;
}

interface UnresolvedBookingAttempt {
  key: string;
  signature: string;
  signatureHash: string;
  payload: Parameters<typeof createSlotHold>[0];
}

export function useBookingFlow({
  lang,
  publishedServices,
  catalogueSyncStatus,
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
  const [eventPlace, setEventPlace] = useState<'studio' | 'venue'>('studio');
  const [eventAddress, setEventAddress] = useState<string>('');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [slotConflictNotice, setSlotConflictNotice] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [acknowledgedSnapshots, setAcknowledgedSnapshots] = useState<
    Map<string, AcknowledgedServiceSnapshot>
  >(() => captureServiceSnapshot(publishedServices.filter((s) => selectedServiceIds.includes(s.id))));

  const attemptIdempotencyRef = useRef<{ signature: string; key: string } | null>(null);
  const unresolvedAttemptRef = useRef<UnresolvedBookingAttempt | null>(null);
  const submittingRef = useRef<boolean>(false);
  const prevPreselectRef = useRef<string | undefined>(hasInitialPreselection ? preselectedServiceId : undefined);

  // Sync if caller passes a new preselectedServiceId OR once publishedServices finishes loading
  useEffect(() => {
    if (preselectedServiceId && preselectedServiceId !== prevPreselectRef.current) {
      const resolved = resolveInitialServiceIds(preselectedServiceId, [], publishedServices);
      if (resolved.length > 0) {
        prevPreselectRef.current = preselectedServiceId;
        setSelectedServiceIds(resolved);
        setAcknowledgedSnapshots(
          captureServiceSnapshot(
            resolved.map((id) => publishedServices.find((s) => s.id === id)!).filter(Boolean)
          )
        );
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

  // Detect live catalogue changes (price, duration, resource, unpublish, or verified empty catalogue)
  const isCatalogueVerifiedEmpty = catalogueSyncStatus?.source === 'verified_empty';
  const catalogueRevalidation: BookingCatalogueRevalidationResult = useMemo(() => {
    if (selectedServiceIds.length === 0) {
      return {
        hasChanges: false,
        hasUnpublished: false,
        allUnpublished: false,
        hasMissingSnapshot: false,
        requiresSlotReselection: false,
        exceedsOnlineLimit: false,
        issues: [],
      };
    }
    if (publishedServices.length === 0 && !isCatalogueVerifiedEmpty) {
      return {
        hasChanges: false,
        hasUnpublished: false,
        allUnpublished: false,
        hasMissingSnapshot: false,
        requiresSlotReselection: false,
        exceedsOnlineLimit: false,
        issues: [],
      };
    }
    return revalidateBookingSelectionAgainstCatalogue(
      selectedServiceIds,
      acknowledgedSnapshots,
      publishedServices
    );
  }, [selectedServiceIds, acknowledgedSnapshots, publishedServices, isCatalogueVerifiedEmpty]);

  // Seed acknowledged snapshots for newly added services without overwriting existing ones
  useEffect(() => {
    if (publishedServices.length === 0) return;
    setAcknowledgedSnapshots((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const id of selectedServiceIds) {
        if (!next.has(id)) {
          const svc = publishedServices.find((s) => s.id === id);
          if (svc) {
            next.set(id, {
              id: svc.id,
              name: svc.name,
              nameTa: svc.nameTa,
              price: svc.price,
              isOnwards: Boolean(svc.isOnwards),
              estimatedMinutes: svc.estimatedMinutes,
              isBridalResource: isBridalServiceSelection(svc.id, svc.name),
            });
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, [selectedServiceIds, publishedServices]);

  // When duration changes or a service is unpublished mid-flow, force re-selection of time slot
  useEffect(() => {
    if (!catalogueRevalidation.hasChanges) return;
    if (catalogueRevalidation.requiresSlotReselection) {
      setSelectedHour(null);
      if (step === 3) {
        setStep(catalogueRevalidation.hasUnpublished && selectedServices.length === 0 ? 1 : 2);
      }
    }
  }, [catalogueRevalidation, step, selectedServices.length]);

  const acknowledgeCatalogueChanges = useCallback(() => {
    const liveById = new Map(publishedServices.filter((s) => s.published).map((s) => [s.id, s]));
    const remainingIds = selectedServiceIds.filter((id) => liveById.has(id));
    setSelectedServiceIds(remainingIds);
    setAcknowledgedSnapshots(
      captureServiceSnapshot(
        remainingIds.map((id) => liveById.get(id)!).filter(Boolean)
      )
    );
    if (catalogueRevalidation.requiresSlotReselection) {
      setSelectedHour(null);
      setStep(remainingIds.length === 0 ? 1 : 2);
    }
    setSubmitError('');
  }, [publishedServices, selectedServiceIds, catalogueRevalidation.requiresSlotReselection]);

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
    setSelectedServiceIds((prev) => {
      if (prev.includes(serviceId)) {
        setAcknowledgedSnapshots((snap) => {
          const next = new Map(snap);
          next.delete(serviceId);
          return next;
        });
        return prev.filter((id) => id !== serviceId);
      }
      const svc = publishedServices.find((s) => s.id === serviceId);
      if (svc) {
        setAcknowledgedSnapshots((snap) => {
          const next = new Map(snap);
          next.set(svc.id, {
            id: svc.id,
            name: svc.name,
            nameTa: svc.nameTa,
            price: svc.price,
            isOnwards: Boolean(svc.isOnwards),
            estimatedMinutes: svc.estimatedMinutes,
            isBridalResource: isBridalServiceSelection(svc.id, svc.name),
          });
          return next;
        });
      }
      return [...prev, serviceId];
    });
    setSubmitError('');
  }, [publishedServices]);

  const removeService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) => prev.filter((id) => id !== serviceId));
    setAcknowledgedSnapshots((snap) => {
      const next = new Map(snap);
      next.delete(serviceId);
      return next;
    });
    setSubmitError('');
  }, []);

  const clearServices = useCallback(() => {
    setSelectedServiceIds([]);
    setAcknowledgedSnapshots(new Map());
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
    // 1. Synchronous submission lock prevents rapid double-clicks BEFORE any await
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitError('');
    setSubmitting(true);

    try {
      // 2. Recover an unresolved original booking attempt FIRST using its exact
      //    original request payload and idempotency key — even if the catalogue
      //    changed after the original attempt was sent.
      const pendingAttempt = unresolvedAttemptRef.current;
      if (pendingAttempt) {
        const recovered = await createSlotHold(pendingAttempt.payload);
        unresolvedAttemptRef.current = null;
        attemptIdempotencyRef.current = null;
        writeIdempotencyRecovery(null);
        setConfirmedBooking(recovered);
        onClearBag?.();
        writeSafeDraft({ serviceIds: [], date: todayStr });
        return;
      }

      // 3. New attempt validation (before calling authoritative fetch or API)
      if (catalogueRevalidation.hasChanges) {
        setSubmitError(
          lang === 'ta'
            ? 'சேவை விவரங்கள் புதுப்பிக்கப்பட்டுள்ளன. தொடர்வதற்கு முன் மாற்றங்களை மதிப்பாய்வு செய்து ஏற்கவும்.'
            : 'Service details have been updated. Please review and accept the changes before submitting.'
        );
        return;
      }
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
      if (isBridalSelection && eventPlace === 'venue' && eventAddress.trim().length < 5) {
        setSubmitError(
          lang === 'ta'
            ? 'நிகழ்வு / வீட்டு முகவரியை முழுமையாக உள்ளிடவும்.'
            : 'Please enter your venue or home visit address.'
        );
        return;
      }

      const primary = selectedServices[0];
      const summaryTitle =
        selectedServices.length === 1
          ? getLocalizedServiceName(primary, lang)
          : `${getLocalizedServiceName(primary, lang)} + ${selectedServices.length - 1} more`;

      const noteParts: string[] = [];
      if (isBridalSelection) {
        noteParts.push(
          eventPlace === 'venue'
            ? `Venue Visit Address: ${eventAddress.trim()}`
            : 'Location: At BE BLUSH Studio'
        );
      }
      if (notes.trim()) {
        noteParts.push(notes.trim());
      }
      const mergedNotes = noteParts.join(' · ').slice(0, 400);

      const attemptSignature = JSON.stringify({
        date: selectedDate,
        chair: selectedChairId,
        hour: selectedHour,
        serviceIds: selectedServices.map((s) => s.id),
        customerName: customerName.trim(),
        customerPhone: normalizedPhone,
        notes: mergedNotes,
      });
      const signatureHash = hashSignatureClient(attemptSignature);
      const recoveredKey =
        (attemptIdempotencyRef.current?.signature === attemptSignature
          ? attemptIdempotencyRef.current.key
          : null) || readIdempotencyRecovery(signatureHash);

      // 4. Fresh authoritative catalogue read strictly for genuinely NEW attempts
      if (!recoveredKey) {
        let freshPublished: CatalogServiceRecord[];
        try {
          freshPublished = await fetchAuthoritativePublishedServices();
        } catch {
          setSubmitError(
            lang === 'ta'
              ? 'சமீபத்திய சேவை விவரங்களைச் சரிபார்க்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
              : 'Unable to verify the latest published catalogue before booking. Please retry.'
          );
          return;
        }

        const freshCheck = revalidateBookingSelectionAgainstCatalogue(
          selectedServiceIds,
          acknowledgedSnapshots,
          freshPublished
        );
        if (freshCheck.hasChanges) {
          if (freshCheck.requiresSlotReselection) {
            setSelectedHour(null);
            setStep(freshCheck.allUnpublished ? 1 : 2);
          }
          setSubmitError(
            lang === 'ta'
              ? 'சேவை விவரங்கள் புதுப்பிக்கப்பட்டுள்ளன. தொடர்வதற்கு முன் மாற்றங்களை மதிப்பாய்வு செய்து ஏற்கவும்.'
              : 'Service details have been updated. Please review and accept the changes before submitting.'
          );
          return;
        }
      }

      const key =
        recoveredKey ||
        (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `bkidem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
      const expectedServices = selectedServices
        .map((svc) => {
          const snap = acknowledgedSnapshots.get(svc.id);
          return snap
            ? {
                id: snap.id,
                price: snap.price,
                is_onwards: Boolean(snap.isOnwards),
                estimated_minutes: snap.estimatedMinutes,
              }
            : null;
        })
        .filter((v): v is NonNullable<typeof v> => v !== null)
        .sort((a, b) => a.id.localeCompare(b.id));
      const expectedPriceInr = expectedServices.reduce((sum, s) => sum + s.price, 0);
      const expectedDurationMinutes = expectedServices.reduce(
        (sum, s) => sum + s.estimated_minutes,
        0
      );

      const payload: Parameters<typeof createSlotHold>[0] = {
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
        notes: mergedNotes,
        idempotencyKey: key,
        ...(expectedServices.length === selectedServices.length && expectedServices.length > 0
          ? { expectedPriceInr, expectedDurationMinutes, expectedServices }
          : {}),
      };

      attemptIdempotencyRef.current = { signature: attemptSignature, key };
      unresolvedAttemptRef.current = { key, signature: attemptSignature, signatureHash, payload };
      writeIdempotencyRecovery({ signatureHash, key, createdAtMs: Date.now() });

      const booking = await createSlotHold(payload);
      unresolvedAttemptRef.current = null;
      attemptIdempotencyRef.current = null;
      writeIdempotencyRecovery(null);
      setConfirmedBooking(booking);
      onClearBag?.();
      writeSafeDraft({ serviceIds: [], date: todayStr });
    } catch (err) {
      const raw =
        err instanceof Error
          ? err.message
          : lang === 'ta'
          ? 'இப்போது முன்பதிவு செய்ய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : 'Unable to submit your request right now. Your details are saved—please retry.';
      const lower = raw.toLowerCase();
      // Keep unresolvedAttemptRef for network/timeout/5xx/unknown outcomes so retry recovers safely.
      // Clear only on definite business rejections where no booking row was created.
      const definiteRejection =
        lower.includes('maximum 2 active holds') ||
        lower.includes('slot was just reserved') ||
        lower.includes('outside studio operating hours') ||
        lower.includes('studio is closed') ||
        lower.includes('cannot book a time slot in the past') ||
        lower.includes('blocked by the studio') ||
        lower.includes('unknown or unpublished') ||
        lower.includes('idempotency key conflict') ||
        lower.includes('360 minutes');
      if (definiteRejection) {
        unresolvedAttemptRef.current = null;
      }
      setSubmitError(localizeBookingErrorMessage(raw, lang));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [
    catalogueRevalidation.hasChanges,
    selectedServices,
    selectedServiceIds,
    acknowledgedSnapshots,
    durationValidation,
    lang,
    selectedHour,
    customerName,
    customerPhone,
    selectedDate,
    selectedChairId,
    isBridalSelection,
    eventPlace,
    eventAddress,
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
    eventPlace,
    setEventPlace,
    eventAddress,
    setEventAddress,
    notes,
    setNotes,
    notesExpanded,
    setNotesExpanded,
    submitting,
    submitError,
    setSubmitError,
    slotConflictNotice,
    catalogueRevalidation,
    acknowledgeCatalogueChanges,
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
