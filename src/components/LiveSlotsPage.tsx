import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Bell,
  MapPin,
  ArrowRight,
  Lock,
  RotateCw,
  Link2,
  ShoppingBag,
} from 'lucide-react';
import { ACADEMY_COURSES, SALON_SERVICES } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import type { SelectedMenuPayload } from './SalonRateCard';
import {
  BookingRecord,
  buildClientHoldWhatsAppUrl,
  calculateRequiredSlots,
  createSlotHold,
  evaluateConsecutiveStartHour,
  formatDurationCompact,
  formatHourLabel,
  formatPrettyDate,
  formatReminderTimestamp,
  formatSlotRange,
  getBookingSlotCount,
  getConsecutiveHours,
  getTodayDateString,
  getUpcomingDates,
  isSlotInPast,
  SlotLockRecord,
  STUDIO_HOURS,
  subscribeDateSlotLocks,
} from '../lib/bookingService';

interface LiveSlotsPageProps {
  lang: PortalLanguage;
  preselectedServiceId?: string;
  preselectedNotes?: string;
  preselectedBag?: SelectedMenuPayload | null;
  onClearBagSelection?: () => void;
  onOpenAdmin: () => void;
}

interface BookableOption {
  id: string;
  name: string;
  category: 'Salon' | 'Academy';
  priceLabel: string;
  duration: string;
  estimatedMinutes: number;
}

const DEFAULT_DURATION_MINUTES_BY_ID: Record<string, number> = {
  'hd-bridal': 180, // 3 hrs -> 3 consecutive slots
  hydrafacial: 75, // 1 hr 15 min -> 1 slot (within 15-min grace)
  keratin: 150, // 2 hr 30 min -> 3 consecutive slots
  'cosmetology-course': 45, // Counselling -> 1 slot
  'master-bridal': 45,
  'hair-arch': 45,
};

const BOOKABLE_OPTIONS: BookableOption[] = [
  ...SALON_SERVICES.map((s) => ({
    id: s.inquiryValue,
    name: s.title,
    category: 'Salon' as const,
    priceLabel: s.priceLabel,
    duration: s.duration,
    estimatedMinutes: DEFAULT_DURATION_MINUTES_BY_ID[s.inquiryValue] ?? 60,
  })),
  ...ACADEMY_COURSES.map((c) => ({
    id: c.inquiryValue,
    name: `${c.title} (Counselling / Enrolment)`,
    category: 'Academy' as const,
    priceLabel: c.tuitionLabel,
    duration: '45 Mins Counselling',
    estimatedMinutes: DEFAULT_DURATION_MINUTES_BY_ID[c.inquiryValue] ?? 45,
  })),
];

const UNIQUE_BOOKABLE_OPTIONS: BookableOption[] = BOOKABLE_OPTIONS.filter(
  (opt, idx, arr) => arr.findIndex((x) => x.id === opt.id) === idx
);

export const LiveSlotsPage: React.FC<LiveSlotsPageProps> = ({
  lang,
  preselectedServiceId,
  preselectedNotes,
  preselectedBag,
  onClearBagSelection,
  onOpenAdmin,
}) => {
  const copy = SITE_COPY[lang];
  const todayStr = getTodayDateString();
  const upcomingDays = useMemo(() => getUpcomingDates(14), []);

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [slotLocks, setSlotLocks] = useState<Record<number, SlotLockRecord>>({});
  const [loadingSlots, setLoadingSlots] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string>('');

  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [serviceId, setServiceId] = useState<string>(
    preselectedServiceId || UNIQUE_BOOKABLE_OPTIONS[0].id
  );
  const [useBagMode, setUseBagMode] = useState<boolean>(Boolean(preselectedBag));
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>(preselectedNotes || '');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [confirmedTicket, setConfirmedTicket] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (
      preselectedServiceId &&
      UNIQUE_BOOKABLE_OPTIONS.some((opt) => opt.id === preselectedServiceId)
    ) {
      setServiceId(preselectedServiceId);
    }
  }, [preselectedServiceId]);

  useEffect(() => {
    if (preselectedNotes !== undefined) {
      setNotes(preselectedNotes);
    }
  }, [preselectedNotes]);

  useEffect(() => {
    setUseBagMode(Boolean(preselectedBag));
  }, [preselectedBag]);

  const activeBag = useBagMode && preselectedBag ? preselectedBag : null;
  const selectedOption =
    UNIQUE_BOOKABLE_OPTIONS.find((opt) => opt.id === serviceId) || UNIQUE_BOOKABLE_OPTIONS[0];

  const activeServiceName = activeBag ? activeBag.summaryTitle : selectedOption.name;
  const activePriceLabel = activeBag ? activeBag.estimatedTotalLabel : selectedOption.priceLabel;
  const activeEstimatedMinutes = activeBag
    ? activeBag.estimatedMinutes
    : selectedOption.estimatedMinutes;
  const requiredSlots = useMemo(
    () => calculateRequiredSlots(activeEstimatedMinutes),
    [activeEstimatedMinutes]
  );

  useEffect(() => {
    setLoadingSlots(true);
    setStreamError('');
    setSelectedHour(null);
    setHoveredHour(null);

    const unsubscribe = subscribeDateSlotLocks(
      selectedDate,
      (locks) => {
        setSlotLocks(locks);
        setLoadingSlots(false);
      },
      (err) => {
        setStreamError(err.message || 'Unable to sync live availability.');
        setLoadingSlots(false);
      }
    );

    return () => unsubscribe();
  }, [selectedDate]);

  // Live re-validation: if any hour in the consecutive block becomes locked or no longer fits
  useEffect(() => {
    if (selectedHour === null) return;
    const evaluation = evaluateConsecutiveStartHour(
      selectedDate,
      selectedHour,
      requiredSlots,
      slotLocks
    );
    if (!evaluation.available) {
      setSelectedHour(null);
      if (evaluation.reason === 'locked' || evaluation.reason === 'blocked_ahead') {
        setFormError(requiredSlots > 1 ? copy.booking.errBlockTaken : copy.booking.errSlotTaken);
      }
    }
  }, [
    slotLocks,
    selectedHour,
    selectedDate,
    requiredSlots,
    copy.booking.errBlockTaken,
    copy.booking.errSlotTaken,
  ]);

  const selectedHours = useMemo(
    () => (selectedHour !== null ? getConsecutiveHours(selectedHour, requiredSlots) : []),
    [selectedHour, requiredSlots]
  );

  const hoveredHours = useMemo(() => {
    if (hoveredHour === null) return [];
    const evalRes = evaluateConsecutiveStartHour(
      selectedDate,
      hoveredHour,
      requiredSlots,
      slotLocks
    );
    return evalRes.available ? evalRes.hours : [];
  }, [hoveredHour, selectedDate, requiredSlots, slotLocks]);

  const slotSummary = useMemo(() => {
    let freeStarts = 0;
    let held = 0;
    let booked = 0;
    for (const hr of STUDIO_HOURS) {
      const evalRes = evaluateConsecutiveStartHour(selectedDate, hr, requiredSlots, slotLocks);
      if (evalRes.available) freeStarts++;
      const past = isSlotInPast(selectedDate, hr);
      const lock = slotLocks[hr];
      if (past || !lock) continue;
      if (lock.status === 'held') held++;
      else booked++;
    }
    return { freeStarts, held, booked };
  }, [selectedDate, slotLocks, requiredSlots]);

  // 5-Step Progress Indicator Calculation
  const activeStep = confirmedTicket ? 5 : selectedHour !== null ? 4 : 3;

  const steps = [
    { num: 1, label: copy.booking.step1, done: Boolean(serviceId) },
    { num: 2, label: copy.booking.step2, done: Boolean(selectedDate) },
    { num: 3, label: copy.booking.step3, done: selectedHour !== null || Boolean(confirmedTicket) },
    {
      num: 4,
      label: copy.booking.step4,
      done:
        Boolean(confirmedTicket) ||
        (customerName.trim().length >= 2 && customerPhone.replace(/\D/g, '').length >= 10),
    },
    { num: 5, label: copy.booking.step5, done: Boolean(confirmedTicket) },
  ];

  const handleHoldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (selectedHour === null) {
      setFormError(copy.booking.errSelectSlot);
      return;
    }

    const evaluation = evaluateConsecutiveStartHour(
      selectedDate,
      selectedHour,
      requiredSlots,
      slotLocks
    );
    if (!evaluation.available) {
      if (evaluation.reason === 'past') {
        setFormError(copy.booking.errPastSlot);
      } else if (evaluation.reason === 'exceeds_closing') {
        setFormError(
          `This visit requires ${requiredSlots} consecutive hours and extends past 9:00 PM. Please choose an earlier start hour.`
        );
      } else {
        setFormError(requiredSlots > 1 ? copy.booking.errBlockTaken : copy.booking.errSlotTaken);
      }
      return;
    }

    if (customerName.trim().length < 2) {
      setFormError(copy.booking.errName);
      return;
    }

    if (customerPhone.replace(/\D/g, '').length < 10) {
      setFormError(copy.booking.errPhone);
      return;
    }

    setSubmitting(true);
    try {
      const booking = await createSlotHold({
        date: selectedDate,
        hour: selectedHour,
        slotCount: requiredSlots,
        estimatedMinutes: activeEstimatedMinutes,
        serviceId: selectedOption.id,
        serviceName: activeServiceName,
        priceLabel: activePriceLabel,
        customerName,
        customerPhone,
        notes,
      });

      setConfirmedTicket(booking);
      setSelectedHour(null);
      setHoveredHour(null);
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to hold slot right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-surface">
      {/* Emerald Booking Header + 5-Step Indicator */}
      <section className="w-full emerald-luxury-surface text-[#f8f5ec] py-10 lg:py-14 border-b border-[#d6ad45]/25">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.15em] text-[#d6ad45] font-semibold mb-2">
                {copy.booking.kicker}
              </p>
              <h1 className="font-serif-display text-[clamp(2rem,3.8vw,3.1rem)] leading-tight font-semibold text-white text-balance">
                {copy.booking.title}
              </h1>
              <p className="text-sm sm:text-base text-[#f8f5ec]/85 mt-2.5 leading-relaxed">
                {copy.booking.subtitle}
              </p>
            </div>

            <div className="text-xs text-[#b7c7b5] tabular-nums shrink-0">
              <span className="font-semibold text-[#d6ad45]">
                {slotSummary.freeStarts}{' '}
                {requiredSlots > 1
                  ? `${requiredSlots}-hr open blocks`
                  : `/ ${STUDIO_HOURS.length} ${copy.booking.available}`}
              </span>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>
                {slotSummary.held} {copy.booking.onHold}
              </span>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>
                {slotSummary.booked} {copy.booking.booked}
              </span>
            </div>
          </div>

          {/* 5-Step Visual Journey Strip */}
          <ol className="mt-7 grid grid-cols-5 gap-2 max-w-3xl" aria-label="Booking progress steps">
            {steps.map((st) => {
              const isCurrent = st.num === activeStep && !confirmedTicket;
              return (
                <li
                  key={st.num}
                  className={`px-2.5 py-2 rounded-xl border text-center transition-colors ${
                    st.done
                      ? 'bg-[#d6ad45]/18 border-[#d6ad45]/60 text-[#f8f5ec]'
                      : isCurrent
                      ? 'bg-[#002b26] border-[#d6ad45] text-white'
                      : 'bg-[#002b26]/60 border-white/15 text-[#b7c7b5]'
                  }`}
                >
                  <span className="block text-[11px] font-bold text-[#d6ad45] tabular-nums">
                    0{st.num}
                  </span>
                  <span className="block text-[11px] sm:text-xs font-medium truncate mt-0.5">
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <div className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 py-8 lg:py-12">
        {/* Step 5: Confirmation Ticket */}
        {confirmedTicket && (() => {
          const ticketSlots = getBookingSlotCount(confirmedTicket);
          return (
            <section
              aria-live="polite"
              className="mb-10 bg-surface-container-lowest border-2 border-[#d6ad45] rounded-2xl p-6 sm:p-8 shadow-sm"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold text-secondary mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{copy.booking.confirmedBadge}</span>
                  </p>

                  <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface mb-2">
                    {copy.booking.confirmedTitle}, {confirmedTicket.customerName}
                  </h2>
                  <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
                    <strong className="text-on-surface">
                      {formatPrettyDate(confirmedTicket.date)} ·{' '}
                      {formatSlotRange(confirmedTicket.hour, ticketSlots)}
                    </strong>
                    {ticketSlots > 1 && (
                      <span>
                        {' '}
                        ({ticketSlots} consecutive slots · ~
                        {formatDurationCompact(confirmedTicket.estimatedMinutes)})
                      </span>
                    )}{' '}
                    is now locked in real time. Our coordinator will confirm your booking on
                    WhatsApp.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface p-5 rounded-xl border border-outline-variant/55 text-sm tabular-nums">
                    <div>
                      <span className="text-xs text-on-surface-variant block">
                        Booking Reference
                      </span>
                      <span className="font-semibold text-primary text-base">
                        {confirmedTicket.referenceCode}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-on-surface-variant block">Service</span>
                      <span className="font-semibold text-on-surface">
                        {confirmedTicket.serviceName} ({confirmedTicket.priceLabel})
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-on-surface-variant block">
                        Reserved Window
                      </span>
                      <span className="font-semibold text-on-surface">
                        {formatSlotRange(confirmedTicket.hour, ticketSlots)}{' '}
                        {ticketSlots > 1 ? `(${ticketSlots} slots)` : '(1 slot)'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-on-surface-variant block">WhatsApp</span>
                      <span className="font-medium text-on-surface">
                        +{confirmedTicket.customerPhone}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface rounded-xl p-5 border border-outline-variant/55 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
                      <Bell className="w-4 h-4 text-tertiary" />
                      <span>WhatsApp Reminders Schedule</span>
                    </div>
                    <ul className="space-y-3 text-xs text-on-surface-variant tabular-nums">
                      <li className="flex items-start justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
                        <div>
                          <span className="font-semibold text-on-surface block">
                            1. Studio Confirmation
                          </span>
                          <span>Sent via WhatsApp once confirmed</span>
                        </div>
                        <span className="text-tertiary font-semibold whitespace-nowrap">
                          Pending
                        </span>
                      </li>
                      <li className="flex items-start justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
                        <div>
                          <span className="font-semibold text-on-surface block">
                            2. 24-Hour Reminder
                          </span>
                          <span>{formatReminderTimestamp(confirmedTicket.reminder24hDueAt)}</span>
                        </div>
                        <span className="text-secondary font-semibold whitespace-nowrap">
                          Queued
                        </span>
                      </li>
                      <li className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-semibold text-on-surface block">
                            3. 2-Hour Reminder
                          </span>
                          <span>{formatReminderTimestamp(confirmedTicket.reminder2hDueAt)}</span>
                        </div>
                        <span className="text-secondary font-semibold whitespace-nowrap">
                          Queued
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <a
                      href={buildClientHoldWhatsAppUrl(confirmedTicket)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full min-h-[46px] py-3 px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
                      <span>{copy.booking.notifyWhatsappCta}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setConfirmedTicket(null)}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-full border border-outline-variant/70 hover:border-primary text-on-surface text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {copy.booking.bookAnotherCta}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

        {/* Main Mobile-First 5-Step Booking Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Step 1 (Service & Duration), Step 2 (Date), Step 3 (Live Consecutive Slot Grid) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Step 1: Service Selection (Booking Bag Summary OR Standalone Dropdown) */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-5 sm:p-6">
              {activeBag ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-tertiary font-semibold mb-1">
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{copy.booking.bagSelectionLabel}</span>
                      </p>
                      <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-on-surface">
                        {activeBag.summaryTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-on-surface-variant mt-1 tabular-nums">
                        {activeBag.selectedCount}{' '}
                        {activeBag.selectedCount === 1 ? 'service' : 'services'} ·{' '}
                        <strong className="text-primary">{activeBag.estimatedTotalLabel}</strong> ·
                        Est. {formatDurationCompact(activeBag.estimatedMinutes)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setUseBagMode(false);
                        setSelectedHour(null);
                        onClearBagSelection?.();
                      }}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer shrink-0"
                    >
                      {copy.booking.switchToSingleService}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="slot-service-top"
                    className="font-serif-display text-xl font-semibold text-on-surface block mb-3"
                  >
                    {copy.booking.selectServicePrompt}
                  </label>
                  <select
                    id="slot-service-top"
                    value={serviceId}
                    onChange={(e) => {
                      setServiceId(e.target.value);
                      setFormError('');
                    }}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/70 text-sm font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {UNIQUE_BOOKABLE_OPTIONS.map((opt) => {
                      const optSlots = calculateRequiredSlots(opt.estimatedMinutes);
                      return (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} — {opt.priceLabel} (~{formatDurationCompact(opt.estimatedMinutes)} ·{' '}
                          {optSlots === 1 ? '1 slot' : `${optSlots} consecutive slots`})
                        </option>
                      );
                    })}
                  </select>
                </>
              )}

              {/* Automatic Duration-to-Slot Grace Rule Strip */}
              <div
                className={`mt-4 rounded-xl px-4 py-3 border flex items-start gap-3 text-xs leading-relaxed tabular-nums ${
                  requiredSlots > 1
                    ? 'bg-[#f7eccd]/65 border-[#d6ad45]/60 text-[#003b35]'
                    : 'bg-surface border-outline-variant/55 text-on-surface-variant'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    requiredSlots > 1
                      ? 'bg-[#003b35] text-[#d6ad45]'
                      : 'bg-surface-container text-primary'
                  }`}
                >
                  {requiredSlots > 1 ? (
                    <Link2 className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                </div>
                <div>
                  {requiredSlots > 1 ? (
                    <>
                      <p className="font-semibold text-[#003b35]">
                        {copy.booking.autoMultiSlotPrefix}: {requiredSlots} Back-to-Back Hours (Est.{' '}
                        {formatDurationCompact(activeEstimatedMinutes)})
                      </p>
                      <p className="mt-0.5 text-[#003b35]/85">
                        Since your visit crosses the 1 hr 15 min grace window, clicking any open
                        start hour will automatically select and hold{' '}
                        <strong>{requiredSlots} consecutive hours</strong> together.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-on-surface">
                        Est. {formatDurationCompact(activeEstimatedMinutes)} · 1 Hourly Slot
                      </p>
                      <p className="mt-0.5">{copy.booking.singleSlotFitPrefix}.</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Step 2: Date Picker */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                    {copy.booking.selectDatePrompt}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {formatPrettyDate(selectedDate)}
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 bg-surface border border-outline-variant/70 rounded-xl px-3.5 min-h-[42px] text-xs font-semibold text-on-surface cursor-pointer">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span className="sr-only">Pick appointment date</span>
                  <input
                    type="date"
                    min={todayStr}
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    className="bg-transparent focus:outline-none text-xs font-semibold tabular-nums"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {upcomingDays.map((day) => {
                  const isSelected = selectedDate === day.dateStr;
                  return (
                    <button
                      key={day.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(day.dateStr)}
                      className={`shrink-0 w-16 min-h-[68px] py-2 px-2 rounded-xl border text-center transition-colors cursor-pointer tabular-nums ${
                        isSelected
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface hover:bg-surface-container border-outline-variant/60 text-on-surface'
                      }`}
                    >
                      <span
                        className={`block text-[10px] uppercase tracking-wider font-semibold ${
                          isSelected ? 'text-[#d6ad45]' : 'text-on-surface-variant'
                        }`}
                      >
                        {day.isToday ? 'Today' : day.weekday}
                      </span>
                      <span className="block text-lg font-bold leading-tight mt-0.5">
                        {day.dayNum}
                      </span>
                      <span
                        className={`block text-[10px] ${
                          isSelected ? 'text-[#f8f5ec]/80' : 'text-on-surface-variant'
                        }`}
                      >
                        {day.monthShort}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Real-Time Consecutive Hourly Slot Grid */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                    {copy.booking.selectSlotPrompt}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {requiredSlots > 1
                      ? `Tap a start hour to auto-reserve ${requiredSlots} consecutive hours · 9:00 AM – 9:00 PM`
                      : '9:00 AM – 9:00 PM · Live synced availability'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-on-surface-variant">
                  <span className="text-secondary font-semibold">{copy.booking.available}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-tertiary font-semibold">{copy.booking.onHold}</span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.booking.booked}</span>
                </div>
              </div>

              {streamError && (
                <div
                  role="alert"
                  className="mb-4 p-3.5 rounded-xl bg-error-container text-error text-xs flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{streamError}</span>
                </div>
              )}

              {loadingSlots ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" aria-label="Loading live slots">
                  {STUDIO_HOURS.map((hr) => (
                    <div
                      key={hr}
                      className="h-20 rounded-xl bg-surface animate-pulse border border-outline-variant/40"
                    />
                  ))}
                </div>
              ) : (
                <div
                  className="grid grid-cols-2 sm:grid-cols-3 gap-3"
                  onMouseLeave={() => setHoveredHour(null)}
                >
                  {STUDIO_HOURS.map((hour) => {
                    const lock = slotLocks[hour];
                    const past = isSlotInPast(selectedDate, hour);
                    const evalRes = evaluateConsecutiveStartHour(
                      selectedDate,
                      hour,
                      requiredSlots,
                      slotLocks
                    );
                    const canStartHere = evalRes.available;

                    const isStartSelected = selectedHour === hour;
                    const selectedOffset = selectedHours.indexOf(hour);
                    const isAutoIncluded = selectedOffset > 0;
                    const isPartOfSelectedBlock = isStartSelected || isAutoIncluded;

                    const hoverOffset = hoveredHours.indexOf(hour);
                    const isHoverPreview =
                      !isPartOfSelectedBlock && hoverOffset >= 0 && requiredSlots > 1;

                    let statusText = copy.booking.available;
                    let statusClass = 'text-secondary font-semibold';
                    if (past) {
                      statusText = copy.booking.passed;
                      statusClass = 'text-outline';
                    } else if (lock?.status === 'held') {
                      statusText = copy.booking.onHold;
                      statusClass = 'text-tertiary font-semibold';
                    } else if (lock?.status === 'confirmed') {
                      statusText = copy.booking.booked;
                      statusClass = 'text-on-surface-variant font-medium';
                    } else if (lock?.status === 'blocked') {
                      statusText = copy.booking.studioClosed;
                      statusClass = 'text-on-surface-variant font-medium';
                    } else if (!evalRes.available && evalRes.reason === 'exceeds_closing') {
                      statusText = copy.booking.closesAtNineLabel;
                      statusClass = 'text-on-surface-variant font-medium';
                    } else if (!evalRes.available && evalRes.reason === 'blocked_ahead') {
                      statusText = `Needs ${requiredSlots} hrs`;
                      statusClass = 'text-on-surface-variant font-medium';
                    }

                    return (
                      <button
                        key={hour}
                        type="button"
                        disabled={!canStartHere}
                        onMouseEnter={() => {
                          if (canStartHere) setHoveredHour(hour);
                          else setHoveredHour(null);
                        }}
                        onClick={() => {
                          if (!canStartHere) return;
                          setFormError('');
                          setSelectedHour(hour);
                        }}
                        aria-pressed={isPartOfSelectedBlock}
                        className={`p-3.5 rounded-xl border text-left transition-all duration-150 tabular-nums flex flex-col justify-between min-h-[86px] ${
                          isStartSelected
                            ? 'bg-[#003b35] text-white border-[#d6ad45] ring-2 ring-[#d6ad45]/45 cursor-pointer'
                            : isAutoIncluded
                            ? 'bg-[#003b35]/90 text-[#f8f5ec] border-[#d6ad45]/80 ring-1 ring-[#d6ad45]/35' +
                              (canStartHere ? ' cursor-pointer' : ' cursor-default')
                            : isHoverPreview
                            ? 'bg-[#f7eccd]/75 border-[#d6ad45] text-[#003b35] cursor-pointer'
                            : canStartHere
                            ? 'bg-surface hover:bg-surface-container-low border-outline-variant/65 hover:border-primary text-on-surface cursor-pointer'
                            : 'bg-surface-container-low/70 border-outline-variant/35 text-on-surface-variant/70 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-bold">{formatHourLabel(hour)}</span>
                          {isStartSelected ? (
                            <CheckCircle2 className="w-4 h-4 text-[#d6ad45] shrink-0" />
                          ) : isAutoIncluded ? (
                            <Link2 className="w-4 h-4 text-[#d6ad45] shrink-0" />
                          ) : isHoverPreview && hoverOffset > 0 ? (
                            <Link2 className="w-3.5 h-3.5 text-[#003b35]/80 shrink-0" />
                          ) : !canStartHere && !past ? (
                            <Lock className="w-3.5 h-3.5 opacity-55 shrink-0" />
                          ) : null}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
                          <span
                            className={
                              isPartOfSelectedBlock
                                ? 'text-[#f8f5ec]/80'
                                : isHoverPreview
                                ? 'text-[#003b35]/80'
                                : 'text-on-surface-variant'
                            }
                          >
                            {formatHourLabel(hour + 1)}
                          </span>
                          <span
                            className={
                              isStartSelected
                                ? 'text-[#d6ad45] font-semibold'
                                : isAutoIncluded
                                ? 'text-[#d6ad45] font-semibold'
                                : isHoverPreview
                                ? 'text-[#003b35] font-semibold'
                                : statusClass
                            }
                          >
                            {isStartSelected
                              ? requiredSlots > 1
                                ? `${copy.booking.startHourBadge} (1/${requiredSlots})`
                                : copy.booking.selected
                              : isAutoIncluded
                              ? `${copy.booking.autoLinkedBadge} (${selectedOffset + 1}/${requiredSlots})`
                              : isHoverPreview && hoverOffset > 0
                              ? `+ Slot ${hoverOffset + 1}`
                              : statusText}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Live Consecutive Window Preview Strip */}
              {selectedHour !== null && requiredSlots > 1 && (
                <div className="mt-4 px-4 py-3 rounded-xl bg-[#003b35] text-[#f8f5ec] border border-[#d6ad45]/45 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="inline-flex items-center gap-2 font-semibold text-white">
                    <Link2 className="w-4 h-4 text-[#d6ad45]" />
                    <span>
                      Linked Block: {formatSlotRange(selectedHour, requiredSlots)}
                    </span>
                  </span>
                  <span className="text-[#d6ad45] font-semibold">
                    {requiredSlots} Consecutive Slots Auto-Selected
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Step 4 (Customer Details) & Step 5 (Confirm Hold) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-6">
              <h2 className="font-serif-display text-2xl font-semibold text-on-surface mb-1">
                {copy.booking.enterDetailsPrompt}
              </h2>
              <p className="text-xs text-on-surface-variant mb-5 tabular-nums">
                {activeServiceName} · {activePriceLabel} · Est.{' '}
                {formatDurationCompact(activeEstimatedMinutes)}
              </p>

              {/* Selected Slot Summary */}
              <div className="mb-5 p-4 rounded-xl bg-surface border border-outline-variant/60 flex items-center gap-3 tabular-nums">
                <div className="w-10 h-10 rounded-xl bg-primary text-[#d6ad45] flex items-center justify-center shrink-0">
                  {requiredSlots > 1 ? <Link2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] uppercase tracking-wider text-on-surface-variant block">
                    {copy.booking.step3}
                    {requiredSlots > 1 ? ` · ${requiredSlots} Consecutive Slots` : ' · 1 Slot'}
                  </span>
                  {selectedHour !== null ? (
                    <span className="text-sm font-bold text-on-surface block">
                      {formatPrettyDate(selectedDate)} ·{' '}
                      {formatSlotRange(selectedHour, requiredSlots)}
                    </span>
                  ) : (
                    <span className="text-sm font-medium text-on-surface-variant block">
                      {requiredSlots > 1
                        ? `Select a start hour to hold ${requiredSlots} consecutive hours.`
                        : copy.booking.errSelectSlot}
                    </span>
                  )}
                </div>
              </div>

              <form onSubmit={handleHoldSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="slot-name"
                    className="block text-xs font-semibold text-on-surface mb-1.5"
                  >
                    {copy.booking.fullNameLabel}
                  </label>
                  <input
                    id="slot-name"
                    type="text"
                    required
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={copy.booking.fullNamePlaceholder}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/70 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="slot-phone"
                    className="block text-xs font-semibold text-on-surface mb-1.5"
                  >
                    {copy.booking.phoneLabel}
                  </label>
                  <input
                    id="slot-phone"
                    type="tel"
                    required
                    maxLength={16}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={copy.booking.phonePlaceholder}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/70 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
                  />
                  <span className="block text-[11px] text-on-surface-variant mt-1">
                    {copy.booking.phoneHelper}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="slot-notes"
                      className="text-xs font-semibold text-on-surface"
                    >
                      {copy.booking.notesLabel}
                    </label>
                    <span className="text-[11px] text-on-surface-variant tabular-nums">
                      {notes.length} / 280
                    </span>
                  </div>
                  <textarea
                    id="slot-notes"
                    rows={2}
                    maxLength={280}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={copy.booking.notesPlaceholder}
                    className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/70 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-error-container text-error text-xs font-medium flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || selectedHour === null}
                  className="w-full min-h-[48px] py-3.5 px-6 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] disabled:opacity-50 disabled:cursor-not-allowed text-[#003b35] text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>{copy.booking.lockingCta}</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {requiredSlots > 1
                          ? `Confirm ${requiredSlots}-Slot Hold`
                          : copy.booking.confirmCta}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-outline-variant/45 flex items-center justify-between text-xs text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  <span>S.K. Road, Krishnapuram</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="text-primary font-semibold hover:underline cursor-pointer"
                >
                  {copy.booking.ownerPortalLink} →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
