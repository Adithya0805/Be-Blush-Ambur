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
  Sparkles,
  RotateCw,
} from 'lucide-react';
import { ACADEMY_COURSES, SALON_SERVICES } from '../data/blushData';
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
    name: `${c.title} (Counseling / Enrollment)`,
    category: 'Academy' as const,
    priceLabel: c.tuitionLabel,
    duration: c.duration,
  })),
];

// Deduplicate by id while preserving order
const UNIQUE_BOOKABLE_OPTIONS: BookableOption[] = BOOKABLE_OPTIONS.filter(
  (opt, idx, arr) => arr.findIndex((x) => x.id === opt.id) === idx
);

export const LiveSlotsPage: React.FC<LiveSlotsPageProps> = ({
  preselectedServiceId,
  preselectedNotes,
  onOpenAdmin,
}) => {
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

  // If the currently selected hour gets taken live by another visitor, deselect it
  useEffect(() => {
    if (selectedHour !== null && slotLocks[selectedHour]) {
      setSelectedHour(null);
      setFormError(
        `${formatSlotRange(selectedHour)} was just reserved live. Please select another available hour.`
      );
    }
  }, [slotLocks, selectedHour]);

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

  const handleHoldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (selectedHour === null) {
      setFormError('Please select an available hourly time slot first.');
      return;
    }

    if (isSlotInPast(selectedDate, selectedHour)) {
      setFormError('That time slot has already passed. Please choose an upcoming hour.');
      return;
    }

    if (slotLocks[selectedHour]) {
      setFormError('That time slot is no longer available. Please choose another free hour.');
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
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to hold slot right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pt-8 pb-20">
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-outline-variant/25">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.14em] text-primary font-semibold mb-2">
            Real-Time Studio Schedule · 9:00 AM – 9:00 PM
          </p>
          <h1 className="font-serif-display text-[clamp(2rem,3.4vw,3rem)] leading-tight font-semibold text-on-surface text-balance">
            Live Slot Booking &amp; WhatsApp Reminders
          </h1>
          <p className="text-sm md:text-base text-on-surface-variant mt-2 leading-relaxed">
            Every open hour below updates live from our Krishnapuram studio calendar. Place an
            instant hold to lock your time—our team confirms via WhatsApp and schedules automatic
            24-hour and 2-hour reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-on-surface-variant tabular-nums shrink-0">
          <span className="font-semibold text-secondary">
            {slotSummary.free} of {STUDIO_HOURS.length} slots open
          </span>
          <span aria-hidden="true">·</span>
          <span>{slotSummary.held} on hold</span>
          <span aria-hidden="true">·</span>
          <span>{slotSummary.booked} booked</span>
        </div>
      </div>

      {/* Confirmation Ticket Banner (shown immediately after placing a hold) */}
      {confirmedTicket && (
        <section
          aria-live="polite"
          className="mb-10 bg-surface-container-lowest border border-secondary/35 rounded-2xl p-6 md:p-8 shadow-sm"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-semibold text-secondary mb-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Slot Held Instantly · Awaiting Studio Confirmation</span>
              </div>

              <h2 className="font-serif-display text-2xl md:text-3xl font-semibold text-on-surface mb-2">
                Your Slot Is Reserved, {confirmedTicket.customerName}
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
                We have locked{' '}
                <span className="font-semibold text-on-surface">
                  {formatPrettyDate(confirmedTicket.date)} · {formatSlotRange(confirmedTicket.hour)}
                </span>{' '}
                in real time so nobody else can double-book your hour. Our coordinator will confirm
                your appointment on WhatsApp shortly.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-container-low p-5 rounded-xl border border-outline-variant/25 text-sm tabular-nums">
                <div>
                  <span className="text-xs text-on-surface-variant block">Booking Reference</span>
                  <span className="font-semibold text-primary text-base">
                    {confirmedTicket.referenceCode}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-on-surface-variant block">Selected Service</span>
                  <span className="font-semibold text-on-surface">
                    {confirmedTicket.serviceName} ({confirmedTicket.priceLabel})
                  </span>
                </div>
                <div>
                  <span className="text-xs text-on-surface-variant block">WhatsApp Number</span>
                  <span className="font-medium text-on-surface">
                    +{confirmedTicket.customerPhone}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-on-surface-variant block">Studio Location</span>
                  <span className="font-medium text-on-surface">
                    S.K. Road, Krishnapuram, Ambur
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface-container-low rounded-xl p-5 border border-outline-variant/25 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
                  <Bell className="w-4 h-4" />
                  <span>Scheduled WhatsApp Reminders</span>
                </div>
                <ul className="space-y-3 text-xs text-on-surface-variant tabular-nums">
                  <li className="flex items-start justify-between gap-2 pb-2.5 border-b border-outline-variant/25">
                    <div>
                      <span className="font-semibold text-on-surface block">
                        1. Owner Confirmation Message
                      </span>
                      <span>Sent via WhatsApp once studio approves hold</span>
                    </div>
                    <span className="text-primary font-semibold whitespace-nowrap">Pending</span>
                  </li>
                  <li className="flex items-start justify-between gap-2 pb-2.5 border-b border-outline-variant/25">
                    <div>
                      <span className="font-semibold text-on-surface block">
                        2. 24-Hour Advance Reminder
                      </span>
                      <span>Scheduled: {formatReminderTimestamp(confirmedTicket.reminder24hDueAt)}</span>
                    </div>
                    <span className="text-secondary font-semibold whitespace-nowrap">Queued</span>
                  </li>
                  <li className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-semibold text-on-surface block">
                        3. 2-Hour Final Reminder
                      </span>
                      <span>Scheduled: {formatReminderTimestamp(confirmedTicket.reminder2hDueAt)}</span>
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
                  className="w-full py-3 px-5 rounded-full bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Notify Studio on WhatsApp Now</span>
                </a>
                <button
                  type="button"
                  onClick={() => setConfirmedTicket(null)}
                  className="w-full py-2.5 px-4 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-colors cursor-pointer"
                >
                  Book Another Slot
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Two-Column Live Calendar + Hold Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Date Picker & Real-Time Hourly Grid */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Date Selector Bar */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                  1. Choose Appointment Date
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Viewing live availability for{' '}
                  <span className="font-semibold text-on-surface">
                    {formatPrettyDate(selectedDate)}
                  </span>
                </p>
              </div>

              <label className="inline-flex items-center gap-2 bg-surface-container-low border border-outline-variant/40 rounded-lg px-3 py-2 text-xs font-medium text-on-surface cursor-pointer">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="sr-only">Pick any date</span>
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

            {/* 14-day quick strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {upcomingDays.map((day) => {
                const isSelected = selectedDate === day.dateStr;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(day.dateStr)}
                    className={`shrink-0 w-16 py-2.5 px-2 rounded-xl border text-center transition-colors cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-primary text-on-primary border-primary shadow-sm'
                        : 'bg-surface-container-low hover:bg-surface-container border-outline-variant/30 text-on-surface'
                    }`}
                  >
                    <span
                      className={`block text-[10px] uppercase tracking-wider font-semibold ${
                        isSelected ? 'text-on-primary/85' : 'text-on-surface-variant'
                      }`}
                    >
                      {day.isToday ? 'Today' : day.weekday}
                    </span>
                    <span className="block text-lg font-bold leading-tight mt-0.5">
                      {day.dayNum}
                    </span>
                    <span
                      className={`block text-[10px] ${
                        isSelected ? 'text-on-primary/80' : 'text-on-surface-variant'
                      }`}
                    >
                      {day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-Time Hourly Slots Grid */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-on-surface">
                  2. Select a Free Hourly Slot
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Hourly studio sessions from 9:00 AM to 9:00 PM · Live synced
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-on-surface-variant">
                <span>Available</span>
                <span aria-hidden="true">·</span>
                <span className="text-primary font-medium">On Hold</span>
                <span aria-hidden="true">·</span>
                <span>Booked</span>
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
                    className="h-20 rounded-xl bg-surface-container-low animate-pulse border border-outline-variant/20"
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

                  let statusText = 'Available';
                  let statusClass = 'text-secondary font-semibold';
                  if (past) {
                    statusText = 'Passed';
                    statusClass = 'text-outline';
                  } else if (lock?.status === 'held') {
                    statusText = 'On Hold';
                    statusClass = 'text-primary font-semibold';
                  } else if (lock?.status === 'confirmed') {
                    statusText = 'Booked';
                    statusClass = 'text-on-surface-variant font-medium';
                  } else if (lock?.status === 'blocked') {
                    statusText = 'Studio Closed';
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
                          ? 'bg-primary text-on-primary border-primary shadow-sm -translate-y-0.5 cursor-pointer'
                          : isAvailable
                          ? 'bg-surface hover:bg-surface-container-low border-outline-variant/45 hover:border-primary/60 text-on-surface cursor-pointer'
                          : 'bg-surface-container-low/75 border-outline-variant/25 text-on-surface-variant/70 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-bold">{formatHourLabel(hour)}</span>
                        {!isAvailable && !past && <Lock className="w-3.5 h-3.5 opacity-60" />}
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-on-primary" />}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
                        <span className={isSelected ? 'text-on-primary/85' : 'text-on-surface-variant'}>
                          {formatHourLabel(hour + 1)}
                        </span>
                        <span className={isSelected ? 'text-on-primary font-semibold' : statusClass}>
                          {isSelected ? 'Selected' : statusText}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Instant Hold Form */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-surface-container-low rounded-2xl border border-outline-variant/35 p-6">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="font-serif-display text-2xl font-semibold text-on-surface">
                3. Hold Your Slot
              </h2>
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <p className="text-xs text-on-surface-variant mb-5">
              Instant hold locks your time while our studio confirms via WhatsApp.
            </p>

            {/* Selected Slot Summary Banner */}
            <div className="mb-5 p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/35 flex items-center justify-between gap-3 tabular-nums">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-fixed/60 text-primary flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-on-surface-variant block">
                    Selected Time
                  </span>
                  {selectedHour !== null ? (
                    <span className="text-sm font-bold text-on-surface">
                      {formatPrettyDate(selectedDate)} · {formatSlotRange(selectedHour)}
                    </span>
                  ) : (
                    <span className="text-sm font-medium text-outline">
                      Tap any Available hour on the left
                    </span>
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handleHoldSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="slot-service"
                  className="block text-xs font-medium text-on-surface-variant mb-1"
                >
                  Service or Academy Consultation
                </label>
                <select
                  id="slot-service"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/45 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {UNIQUE_BOOKABLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} — {opt.priceLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="slot-name"
                  className="block text-xs font-medium text-on-surface-variant mb-1"
                >
                  Full Name
                </label>
                <input
                  id="slot-name"
                  type="text"
                  required
                  maxLength={80}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/45 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="slot-phone"
                  className="block text-xs font-medium text-on-surface-variant mb-1"
                >
                  WhatsApp Mobile Number
                </label>
                <input
                  id="slot-phone"
                  type="tel"
                  required
                  maxLength={16}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/45 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
                />
                <span className="block text-[11px] text-on-surface-variant mt-1">
                  Used for confirmation &amp; 24h / 2h WhatsApp reminders.
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="slot-notes"
                    className="text-xs font-medium text-on-surface-variant"
                  >
                    Notes (Optional)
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
                  placeholder="Bridal saree color, skin concerns, or academy batch interest..."
                  className="w-full px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/45 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-error-container text-error text-xs font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || selectedHour === null}
                className="w-full py-3.5 px-6 rounded-full bg-primary hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed text-on-primary text-sm font-semibold shadow-[0_6px_18px_rgba(138,72,83,0.25)] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>Locking Slot Live...</span>
                  </>
                ) : (
                  <>
                    <span>Hold Slot Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-outline-variant/25 flex items-center justify-between text-xs text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span>S.K. Road, Krishnapuram</span>
              </span>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-primary font-semibold hover:underline cursor-pointer"
              >
                Owner Portal →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
