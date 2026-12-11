import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
import { HOME_IMAGES } from '../data/reineHomeData';
import type { SelectedMenuPayload } from './SalonRateCard';
import { EditorialReveal, EditorialSubPageHero, LUXURY_EASE } from './EditorialMotion';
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
  onBackHome?: () => void;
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
  onBackHome,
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
    <div className="w-full porcelain-canvas">
      {/* Compact Full-Bleed Editorial Photo Hero */}
      <EditorialSubPageHero
        size="compact"
        kicker={copy.booking.kicker}
        title={copy.booking.title}
        subtitle={copy.booking.subtitle}
        imageSrc={HOME_IMAGES.heroBackdrop}
        imageAlt="BE BLUSH luxury appointment studio in Krishnapuram, Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={
          onBackHome ??
          (() => {
            window.location.hash = 'home';
          })
        }
        action={
          <div className="bg-[#001d19]/75 backdrop-blur-md border border-[#d6ad45]/35 px-5 py-3.5 text-xs text-[#f8f5ec]/90 tabular-nums">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#e6c770] font-semibold mb-1">
              {formatPrettyDate(selectedDate)}
            </span>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-semibold text-white">
                {slotSummary.freeStarts}{' '}
                {requiredSlots > 1
                  ? `${requiredSlots}-hr open blocks`
                  : `/ ${STUDIO_HOURS.length} ${copy.booking.available}`}
              </span>
              <span aria-hidden="true" className="text-[#d6ad45]/70">
                ·
              </span>
              <span className="text-[#d8e3db]">
                {slotSummary.held} {copy.booking.onHold}
              </span>
              <span aria-hidden="true" className="text-[#d6ad45]/70">
                ·
              </span>
              <span className="text-[#d8e3db]">
                {slotSummary.booked} {copy.booking.booked}
              </span>
            </div>
          </div>
        }
      />

      {/* Architectural 5-Step Journey Strip */}
      <div className="w-full bg-white border-b border-outline-variant/45">
        <div className="max-w-[1260px] mx-auto px-3 sm:px-8 lg:px-10 py-3.5">
          <ol
            className="grid grid-cols-5 gap-1.5 sm:gap-4"
            aria-label="Booking progress steps"
          >
            {steps.map((st) => {
              const isCurrent = st.num === activeStep && !confirmedTicket;
              return (
                <li
                  key={st.num}
                  className={`relative px-1.5 sm:px-3.5 py-2 sm:py-2.5 border transition-colors text-center sm:text-left ${
                    st.done
                      ? 'bg-[#FAF7F4] border-[#d6ad45]/65 text-on-surface'
                      : isCurrent
                      ? 'bg-[#003b35] border-[#003b35] text-white'
                      : 'bg-white border-outline-variant/40 text-on-surface-variant'
                  }`}
                >
                  <div className="flex items-center justify-center sm:justify-between gap-1">
                    <span
                      className={`text-[10px] font-semibold tracking-[0.18em] tabular-nums ${
                        isCurrent
                          ? 'text-[#e6c770]'
                          : st.done
                          ? 'text-[#8c6b1c]'
                          : 'text-on-surface-variant/70'
                      }`}
                    >
                      0{st.num}
                    </span>
                    {st.done && !isCurrent && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#003b35] hidden sm:block shrink-0" />
                    )}
                  </div>
                  <span
                    className={`block text-[11px] sm:text-xs font-medium truncate mt-0.5 ${
                      isCurrent ? 'text-white' : 'text-on-surface'
                    }`}
                  >
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="w-full max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10 pt-8 pb-28 md:py-12 lg:py-14">
        {/* Step 5: Confirmation Ticket */}
        <AnimatePresence>
          {confirmedTicket &&
            (() => {
              const ticketSlots = getBookingSlotCount(confirmedTicket);
              return (
                <motion.section
                  key={confirmedTicket.id}
                  initial={{ opacity: 0, y: 14, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.36, ease: LUXURY_EASE }}
                  aria-live="polite"
                  className="mb-12 bg-white border border-[#d6ad45]/80 p-6 sm:p-9 shadow-[0_24px_60px_-24px_rgba(0,59,53,0.16)]"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-7">
                      <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-semibold text-[#003b35] mb-3">
                        <CheckCircle2 className="w-4 h-4 text-[#b38922]" />
                        <span>{copy.booking.confirmedBadge}</span>
                      </p>

                      <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-on-surface mb-3 leading-tight">
                        {copy.booking.confirmedTitle}, {confirmedTicket.customerName}
                      </h2>
                      <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
                        <strong className="text-on-surface font-semibold">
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF7F4] p-5 border border-outline-variant/50 text-sm tabular-nums">
                        <div>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                            Booking Reference
                          </span>
                          <span className="font-semibold text-[#003b35] text-base">
                            {confirmedTicket.referenceCode}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                            Service
                          </span>
                          <span className="font-semibold text-on-surface">
                            {confirmedTicket.serviceName} ({confirmedTicket.priceLabel})
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                            Reserved Window
                          </span>
                          <span className="font-semibold text-on-surface">
                            {formatSlotRange(confirmedTicket.hour, ticketSlots)}{' '}
                            {ticketSlots > 1 ? `(${ticketSlots} slots)` : '(1 slot)'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                            WhatsApp
                          </span>
                          <span className="font-medium text-on-surface">
                            +{confirmedTicket.customerPhone}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-[#FAF7F4] p-6 border border-outline-variant/50 flex flex-col justify-between gap-6">
                      <div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#003b35] mb-4">
                          <Bell className="w-4 h-4 text-[#b38922]" />
                          <span>WhatsApp Reminders Schedule</span>
                        </div>
                        <ul className="space-y-3.5 text-xs text-on-surface-variant tabular-nums">
                          <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant/40">
                            <div>
                              <span className="font-semibold text-on-surface block">
                                1. Studio Confirmation
                              </span>
                              <span>Sent via WhatsApp once confirmed</span>
                            </div>
                            <span className="text-[#8c6b1c] font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap mt-0.5">
                              Pending
                            </span>
                          </li>
                          <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant/40">
                            <div>
                              <span className="font-semibold text-on-surface block">
                                2. 24-Hour Reminder
                              </span>
                              <span>{formatReminderTimestamp(confirmedTicket.reminder24hDueAt)}</span>
                            </div>
                            <span className="text-[#003b35] font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap mt-0.5">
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
                            <span className="text-[#003b35] font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap mt-0.5">
                              Queued
                            </span>
                          </li>
                        </ul>
                      </div>

                      <div className="flex flex-col gap-3">
                        <a
                          href={buildClientHoldWhatsAppUrl(confirmedTicket)}
                          target="_blank"
                          rel="noreferrer"
                          className="editorial-btn-solid w-full min-h-[48px] py-3 px-5 inline-flex items-center justify-center gap-2 text-xs uppercase tracking-[0.16em] font-semibold"
                        >
                          <MessageCircle className="w-4 h-4 text-[#e6c770]" />
                          <span>{copy.booking.notifyWhatsappCta}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setConfirmedTicket(null)}
                          className="editorial-btn-outline w-full min-h-[44px] py-2.5 px-4 text-xs uppercase tracking-[0.16em] font-semibold cursor-pointer"
                        >
                          {copy.booking.bookAnotherCta}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.section>
              );
            })()}
        </AnimatePresence>

        {/* Main Mobile-First 5-Step Booking Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Step 1 (Service & Duration), Step 2 (Date), Step 3 (Live Consecutive Slot Grid) */}
          <div className="lg:col-span-7 flex flex-col gap-7">
            {/* Step 1: Service Selection (Booking Bag Summary OR Standalone Dropdown) */}
            <EditorialReveal>
              <div className="bg-white border border-outline-variant/50 p-6 sm:p-7">
                {activeBag ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#8c6b1c] font-semibold mb-1.5">
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{copy.booking.bagSelectionLabel}</span>
                        </p>
                        <h2 className="font-editorial text-2xl sm:text-[1.85rem] font-medium text-on-surface leading-tight">
                          {activeBag.summaryTitle}
                        </h2>
                        <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 tabular-nums">
                          {activeBag.selectedCount}{' '}
                          {activeBag.selectedCount === 1 ? 'service' : 'services'} ·{' '}
                          <strong className="text-[#003b35] font-semibold">
                            {activeBag.estimatedTotalLabel}
                          </strong>{' '}
                          · Est. {formatDurationCompact(activeBag.estimatedMinutes)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setUseBagMode(false);
                          setSelectedHour(null);
                          onClearBagSelection?.();
                        }}
                        className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#003b35] hover:underline cursor-pointer shrink-0"
                      >
                        {copy.booking.switchToSingleService}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="block text-[10px] uppercase tracking-[0.22em] text-[#8c6b1c] font-semibold mb-1.5">
                      Step 01
                    </span>
                    <label
                      htmlFor="slot-service-top"
                      className="font-editorial text-2xl sm:text-[1.75rem] font-medium text-on-surface block mb-4 leading-tight"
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
                      className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F4] border border-outline-variant/65 text-sm font-medium text-on-surface focus:outline-none focus:border-[#003b35] focus:bg-white transition-colors"
                    >
                      {UNIQUE_BOOKABLE_OPTIONS.map((opt) => {
                        const optSlots = calculateRequiredSlots(opt.estimatedMinutes);
                        return (
                          <option key={opt.id} value={opt.id}>
                            {opt.name} — {opt.priceLabel} (~
                            {formatDurationCompact(opt.estimatedMinutes)} ·{' '}
                            {optSlots === 1 ? '1 slot' : `${optSlots} consecutive slots`})
                          </option>
                        );
                      })}
                    </select>
                  </>
                )}

                {/* Automatic Duration-to-Slot Grace Rule Strip */}
                <div
                  className={`mt-5 px-4 py-3.5 border flex items-start gap-3.5 text-xs leading-relaxed tabular-nums ${
                    requiredSlots > 1
                      ? 'bg-[#f7eccd]/55 border-[#d6ad45]/65 text-[#003b35]'
                      : 'bg-[#FAF7F4] border-outline-variant/50 text-on-surface-variant'
                  }`}
                >
                  <div
                    className={`w-9 h-9 flex items-center justify-center shrink-0 mt-0.5 ${
                      requiredSlots > 1
                        ? 'bg-[#003b35] text-[#e6c770]'
                        : 'bg-white border border-outline-variant/55 text-[#003b35]'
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
                          {copy.booking.autoMultiSlotPrefix}: {requiredSlots} Back-to-Back Hours
                          (Est. {formatDurationCompact(activeEstimatedMinutes)})
                        </p>
                        <p className="mt-1 text-[#003b35]/85">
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
            </EditorialReveal>

            {/* Step 2: Date Picker */}
            <EditorialReveal delay={0.05}>
              <div className="bg-white border border-outline-variant/50 p-6 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.22em] text-[#8c6b1c] font-semibold mb-1">
                      Step 02
                    </span>
                    <h2 className="font-editorial text-2xl sm:text-[1.75rem] font-medium text-on-surface leading-tight">
                      {copy.booking.selectDatePrompt}
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {formatPrettyDate(selectedDate)}
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2 bg-[#FAF7F4] border border-outline-variant/65 hover:border-[#003b35] transition-colors px-3.5 min-h-[42px] text-xs font-semibold text-on-surface cursor-pointer">
                    <Calendar className="w-4 h-4 text-[#003b35]" />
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

                <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 no-scrollbar">
                  {upcomingDays.map((day) => {
                    const isSelected = selectedDate === day.dateStr;
                    return (
                      <motion.button
                        key={day.dateStr}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelectedDate(day.dateStr)}
                        className={`shrink-0 w-16 min-h-[72px] py-2.5 px-2 border text-center transition-colors cursor-pointer tabular-nums ${
                          isSelected
                            ? 'bg-[#003b35] text-white border-[#003b35]'
                            : 'bg-[#FAF7F4] hover:bg-white hover:border-[#003b35]/60 border-outline-variant/55 text-on-surface'
                        }`}
                      >
                        <span
                          className={`block text-[10px] uppercase tracking-[0.14em] font-semibold ${
                            isSelected ? 'text-[#e6c770]' : 'text-on-surface-variant'
                          }`}
                        >
                          {day.isToday ? 'Today' : day.weekday}
                        </span>
                        <span className="block font-editorial text-2xl font-medium leading-tight mt-0.5">
                          {day.dayNum}
                        </span>
                        <span
                          className={`block text-[10px] uppercase tracking-wider ${
                            isSelected ? 'text-[#f8f5ec]/80' : 'text-on-surface-variant'
                          }`}
                        >
                          {day.monthShort}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </EditorialReveal>

            {/* Step 3: Real-Time Consecutive Hourly Slot Grid */}
            <EditorialReveal delay={0.1}>
              <div className="bg-white border border-outline-variant/50 p-6 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.22em] text-[#8c6b1c] font-semibold mb-1">
                      Step 03
                    </span>
                    <h2 className="font-editorial text-2xl sm:text-[1.75rem] font-medium text-on-surface leading-tight">
                      {copy.booking.selectSlotPrompt}
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {requiredSlots > 1
                        ? `Tap a start hour to auto-reserve ${requiredSlots} consecutive hours · 9:00 AM – 9:00 PM`
                        : '9:00 AM – 9:00 PM · Live synced availability'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">
                    <span className="text-[#003b35] font-semibold">{copy.booking.available}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#8c6b1c] font-semibold">{copy.booking.onHold}</span>
                    <span aria-hidden="true">·</span>
                    <span>{copy.booking.booked}</span>
                  </div>
                </div>

                {streamError && (
                  <div
                    role="alert"
                    className="mb-4 p-3.5 bg-error-container text-error text-xs flex items-center gap-2 border border-error/25"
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
                        className="h-[88px] bg-[#FAF7F4] animate-pulse border border-outline-variant/40"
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
                      let statusClass = 'text-[#003b35] font-semibold';
                      if (past) {
                        statusText = copy.booking.passed;
                        statusClass = 'text-outline';
                      } else if (lock?.status === 'held') {
                        statusText = copy.booking.onHold;
                        statusClass = 'text-[#8c6b1c] font-semibold';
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
                        <motion.button
                          key={hour}
                          type="button"
                          disabled={!canStartHere}
                          whileTap={canStartHere ? { scale: 0.97 } : undefined}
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
                          className={`p-3.5 border text-left transition-all duration-150 tabular-nums flex flex-col justify-between min-h-[88px] ${
                            isStartSelected
                              ? 'bg-[#003b35] text-white border-[#d6ad45] ring-1 ring-[#d6ad45]/70 cursor-pointer'
                              : isAutoIncluded
                              ? 'bg-[#003b35]/92 text-[#f8f5ec] border-[#d6ad45]/75' +
                                (canStartHere ? ' cursor-pointer' : ' cursor-default')
                              : isHoverPreview
                              ? 'bg-[#f7eccd]/75 border-[#d6ad45] text-[#003b35] cursor-pointer'
                              : canStartHere
                              ? 'bg-[#FAF7F4] hover:bg-white border-outline-variant/55 hover:border-[#003b35] text-on-surface cursor-pointer'
                              : 'bg-[#FAF7F4]/55 border-outline-variant/35 text-on-surface-variant/65 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-sm font-semibold tracking-tight">
                              {formatHourLabel(hour)}
                            </span>
                            {isStartSelected ? (
                              <CheckCircle2 className="w-4 h-4 text-[#e6c770] shrink-0" />
                            ) : isAutoIncluded ? (
                              <Link2 className="w-4 h-4 text-[#e6c770] shrink-0" />
                            ) : isHoverPreview && hoverOffset > 0 ? (
                              <Link2 className="w-3.5 h-3.5 text-[#003b35]/80 shrink-0" />
                            ) : !canStartHere && !past ? (
                              <Lock className="w-3.5 h-3.5 opacity-55 shrink-0" />
                            ) : null}
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-1 text-[11px]">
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
                                  ? 'text-[#e6c770] font-semibold'
                                  : isAutoIncluded
                                  ? 'text-[#e6c770] font-semibold'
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
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {/* Live Consecutive Window Preview Strip */}
                <AnimatePresence>
                  {selectedHour !== null && requiredSlots > 1 && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.22, ease: LUXURY_EASE }}
                      className="mt-5 px-4 py-3.5 bg-[#003b35] text-[#f8f5ec] border border-[#d6ad45]/50 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
                    >
                      <span className="inline-flex items-center gap-2 font-semibold text-white">
                        <Link2 className="w-4 h-4 text-[#e6c770]" />
                        <span>
                          Linked Block: {formatSlotRange(selectedHour, requiredSlots)}
                        </span>
                      </span>
                      <span className="text-[#e6c770] font-semibold uppercase tracking-[0.12em] text-[11px]">
                        {requiredSlots} Consecutive Slots Auto-Selected
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </EditorialReveal>
          </div>

          {/* Right Column: Step 4 (Customer Details) & Step 5 (Confirm Hold) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <EditorialReveal delay={0.12}>
              <div className="bg-white border border-outline-variant/50 p-6 sm:p-8 shadow-[0_24px_60px_-28px_rgba(0,59,53,0.12)]">
                <span className="block text-[10px] uppercase tracking-[0.22em] text-[#8c6b1c] font-semibold mb-1.5">
                  Step 04 · Guest Reservation
                </span>
                <h2 className="font-editorial text-2xl sm:text-[1.95rem] font-medium text-on-surface mb-1.5 leading-tight">
                  {copy.booking.enterDetailsPrompt}
                </h2>
                <p className="text-xs text-on-surface-variant mb-6 tabular-nums">
                  {activeServiceName} · {activePriceLabel} · Est.{' '}
                  {formatDurationCompact(activeEstimatedMinutes)}
                </p>

                {/* Selected Slot Summary */}
                <div className="mb-6 p-4 bg-[#FAF7F4] border border-outline-variant/55 flex items-center gap-3.5 tabular-nums">
                  <div className="w-10 h-10 bg-[#003b35] text-[#e6c770] flex items-center justify-center shrink-0">
                    {requiredSlots > 1 ? (
                      <Link2 className="w-5 h-5" />
                    ) : (
                      <Clock className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-on-surface-variant block mb-0.5">
                      {copy.booking.step3}
                      {requiredSlots > 1 ? ` · ${requiredSlots} Consecutive Slots` : ' · 1 Slot'}
                    </span>
                    {selectedHour !== null ? (
                      <span className="text-sm font-semibold text-on-surface block">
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
                      className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-on-surface mb-1.5"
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
                      className="w-full min-h-[46px] px-4 py-2.5 bg-[#FAF7F4] border border-outline-variant/65 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-[#003b35] focus:bg-white transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="slot-phone"
                      className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-on-surface mb-1.5"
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
                      className="w-full min-h-[46px] px-4 py-2.5 bg-[#FAF7F4] border border-outline-variant/65 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-[#003b35] focus:bg-white transition-colors tabular-nums"
                    />
                    <span className="block text-[11px] text-on-surface-variant mt-1">
                      {copy.booking.phoneHelper}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="slot-notes"
                        className="text-[11px] uppercase tracking-[0.16em] font-semibold text-on-surface"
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
                      className="w-full px-4 py-2.5 bg-[#FAF7F4] border border-outline-variant/65 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-[#003b35] focus:bg-white transition-colors resize-none"
                    />
                  </div>

                  <AnimatePresence>
                    {formError && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: LUXURY_EASE }}
                        role="alert"
                        className="p-3 bg-error-container text-error text-xs font-medium flex items-start gap-2 border border-error/25"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{formError}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.button
                    type="submit"
                    whileHover={submitting || selectedHour === null ? undefined : { y: -1.5 }}
                    whileTap={submitting || selectedHour === null ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.16, ease: LUXURY_EASE }}
                    disabled={submitting || selectedHour === null}
                    className="luxury-gold-cta w-full min-h-[50px] py-3.5 px-6 bg-[#d6ad45] hover:bg-[#c59b34] disabled:opacity-45 disabled:cursor-not-allowed text-[#002823] text-xs uppercase tracking-[0.18em] font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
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
                  </motion.button>
                </form>

                <div className="mt-6 pt-5 border-t border-outline-variant/45 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#003b35] transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#003b35] shrink-0" />
                    <span>S.K. Road, Krishnapuram</span>
                  </a>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="text-[#003b35] text-[11px] uppercase tracking-[0.14em] font-semibold hover:underline cursor-pointer"
                  >
                    {copy.booking.ownerPortalLink} →
                  </button>
                </div>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </div>
    </div>
  );
};
