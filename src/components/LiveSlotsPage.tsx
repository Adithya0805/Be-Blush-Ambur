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
} from 'lucide-react';
import { ACADEMY_COURSES, SALON_SERVICES } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import {
  BookingRecord,
  buildClientHoldWhatsAppUrl,
  createSlotHold,
  formatHourLabel,
  formatPrettyDate,
  formatReminderTimestamp,
  formatSlotRange,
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
  onOpenAdmin: () => void;
}

interface BookableOption {
  id: string;
  name: string;
  category: 'Salon' | 'Academy';
  priceLabel: string;
  duration: string;
}

const BOOKABLE_OPTIONS: BookableOption[] = [
  ...SALON_SERVICES.map((s) => ({
    id: s.inquiryValue,
    name: s.title,
    category: 'Salon' as const,
    priceLabel: s.priceLabel,
    duration: s.duration,
  })),
  ...ACADEMY_COURSES.map((c) => ({
    id: c.inquiryValue,
    name: `${c.title} (Counselling / Enrolment)`,
    category: 'Academy' as const,
    priceLabel: c.tuitionLabel,
    duration: c.duration,
  })),
];

const UNIQUE_BOOKABLE_OPTIONS: BookableOption[] = BOOKABLE_OPTIONS.filter(
  (opt, idx, arr) => arr.findIndex((x) => x.id === opt.id) === idx
);

export const LiveSlotsPage: React.FC<LiveSlotsPageProps> = ({
  lang,
  preselectedServiceId,
  preselectedNotes,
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
  const [serviceId, setServiceId] = useState<string>(
    preselectedServiceId || UNIQUE_BOOKABLE_OPTIONS[0].id
  );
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
    setLoadingSlots(true);
    setStreamError('');
    setSelectedHour(null);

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

  useEffect(() => {
    if (selectedHour !== null && slotLocks[selectedHour]) {
      setSelectedHour(null);
      setFormError(copy.booking.errSlotTaken);
    }
  }, [slotLocks, selectedHour, copy.booking.errSlotTaken]);

  const selectedOption =
    UNIQUE_BOOKABLE_OPTIONS.find((opt) => opt.id === serviceId) || UNIQUE_BOOKABLE_OPTIONS[0];

  const slotSummary = useMemo(() => {
    let free = 0;
    let held = 0;
    let booked = 0;
    for (const hr of STUDIO_HOURS) {
      const past = isSlotInPast(selectedDate, hr);
      const lock = slotLocks[hr];
      if (past) continue;
      if (!lock) free++;
      else if (lock.status === 'held') held++;
      else booked++;
    }
    return { free, held, booked };
  }, [selectedDate, slotLocks]);

  // 5-Step Progress Indicator Calculation
  const activeStep = confirmedTicket
    ? 5
    : selectedHour !== null && customerName.trim().length >= 2
    ? 4
    : selectedHour !== null
    ? 4
    : 3;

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

    if (isSlotInPast(selectedDate, selectedHour)) {
      setFormError(copy.booking.errPastSlot);
      return;
    }

    if (slotLocks[selectedHour]) {
      setFormError(copy.booking.errSlotTaken);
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
        serviceId: selectedOption.id,
        serviceName: selectedOption.name,
        priceLabel: selectedOption.priceLabel,
        customerName,
        customerPhone,
        notes,
      });

      setConfirmedTicket(booking);
      setSelectedHour(null);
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
                {slotSummary.free} / {STUDIO_HOURS.length} {copy.booking.available}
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
        {confirmedTicket && (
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
                  {formatPrettyDate(confirmedTicket.date)} · {formatSlotRange(confirmedTicket.hour)}{' '}
                  is now locked in real time. Our coordinator will confirm your booking on WhatsApp.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface p-5 rounded-xl border border-outline-variant/55 text-sm tabular-nums">
                  <div>
                    <span className="text-xs text-on-surface-variant block">Booking Reference</span>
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
                    <span className="text-xs text-on-surface-variant block">WhatsApp</span>
                    <span className="font-medium text-on-surface">
                      +{confirmedTicket.customerPhone}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-on-surface-variant block">Location</span>
                    <span className="font-medium text-on-surface">
                      S.K. Road, Krishnapuram, Ambur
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
                      <span className="text-tertiary font-semibold whitespace-nowrap">Pending</span>
                    </li>
                    <li className="flex items-start justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
                      <div>
                        <span className="font-semibold text-on-surface block">
                          2. 24-Hour Reminder
                        </span>
                        <span>{formatReminderTimestamp(confirmedTicket.reminder24hDueAt)}</span>
                      </div>
                      <span className="text-secondary font-semibold whitespace-nowrap">Queued</span>
                    </li>
                    <li className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold text-on-surface block">
                          3. 2-Hour Reminder
                        </span>
                        <span>{formatReminderTimestamp(confirmedTicket.reminder2hDueAt)}</span>
                      </div>
                      <span className="text-secondary font-semibold whitespace-nowrap">Queued</span>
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
        )}

        {/* Main Mobile-First 5-Step Booking Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Step 1 (Service), Step 2 (Date), Step 3 (Live Hourly Slot) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Step 1: Service Selection */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-5 sm:p-6">
              <label
                htmlFor="slot-service-top"
                className="font-serif-display text-xl font-semibold text-on-surface block mb-3"
              >
                {copy.booking.selectServicePrompt}
              </label>
              <select
                id="slot-service-top"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/70 text-sm font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {UNIQUE_BOOKABLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name} — {opt.priceLabel} ({opt.duration})
                  </option>
                ))}
              </select>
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

            {/* Step 3: Real-Time Hourly Slot Grid */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                    {copy.booking.selectSlotPrompt}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    9:00 AM – 9:00 PM · Live synced availability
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
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {STUDIO_HOURS.map((hour) => {
                    const lock = slotLocks[hour];
                    const past = isSlotInPast(selectedDate, hour);
                    const isAvailable = !lock && !past;
                    const isSelected = selectedHour === hour;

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
                    }

                    return (
                      <button
                        key={hour}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => {
                          setFormError('');
                          setSelectedHour(hour);
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all duration-150 tabular-nums flex flex-col justify-between min-h-[82px] ${
                          isSelected
                            ? 'bg-primary text-on-primary border-[#d6ad45] ring-2 ring-[#d6ad45]/40 cursor-pointer'
                            : isAvailable
                            ? 'bg-surface hover:bg-surface-container-low border-outline-variant/65 hover:border-primary text-on-surface cursor-pointer'
                            : 'bg-surface-container-low/70 border-outline-variant/35 text-on-surface-variant/70 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-bold">{formatHourLabel(hour)}</span>
                          {!isAvailable && !past && <Lock className="w-3.5 h-3.5 opacity-60" />}
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-[#d6ad45]" />}
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
                          <span className={isSelected ? 'text-[#f8f5ec]/80' : 'text-on-surface-variant'}>
                            {formatHourLabel(hour + 1)}
                          </span>
                          <span className={isSelected ? 'text-[#d6ad45] font-semibold' : statusClass}>
                            {isSelected ? copy.booking.selected : statusText}
                          </span>
                        </div>
                      </button>
                    );
                  })}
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
              <p className="text-xs text-on-surface-variant mb-5">
                {selectedOption.name} · {selectedOption.priceLabel}
              </p>

              {/* Selected Slot Summary */}
              <div className="mb-5 p-4 rounded-xl bg-surface border border-outline-variant/60 flex items-center gap-3 tabular-nums">
                <div className="w-10 h-10 rounded-xl bg-primary text-[#d6ad45] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-on-surface-variant block">
                    {copy.booking.step3}
                  </span>
                  {selectedHour !== null ? (
                    <span className="text-sm font-bold text-on-surface">
                      {formatPrettyDate(selectedDate)} · {formatSlotRange(selectedHour)}
                    </span>
                  ) : (
                    <span className="text-sm font-medium text-on-surface-variant">
                      {copy.booking.errSelectSlot}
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
                      <span>{copy.booking.confirmCta}</span>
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
