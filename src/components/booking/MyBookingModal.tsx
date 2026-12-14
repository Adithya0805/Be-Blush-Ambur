import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  PhoneCall,
  RotateCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  BookingPassRecord,
  buildClientHoldWhatsAppUrl,
  cancelGuestBooking,
  canModifyBookingOnline,
  createEmptyDualChairLocks,
  DualChairDateLocks,
  evaluateConsecutiveStartHour,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  getChairLabel,
  getHoursForChair,
  getTodayDateString,
  getUpcomingDates,
  lookupGuestBookingPass,
  normalizeIndianPhone,
  notifyBookingViaWhatsApp,
  rescheduleGuestBooking,
  subscribeDateSlotLocksByChair,
} from '../../lib/bookingService';
import { LUXURY_EASE } from '../EditorialMotion';
import type { PortalLanguage } from '../../onboarding/types';

interface MyBookingModalProps {
  isOpen: boolean;
  lang: PortalLanguage;
  initialRef?: string;
  initialPhone?: string;
  onClose: () => void;
}

export const MyBookingModal: React.FC<MyBookingModalProps> = ({
  isOpen,
  lang,
  initialRef = '',
  initialPhone = '',
  onClose,
}) => {
  const [refInput, setRefInput] = useState(initialRef);
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [pass, setPass] = useState<BookingPassRecord | null>(null);
  const [verifiedPhone, setVerifiedPhone] = useState('');

  // Reschedule state
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState(getTodayDateString());
  const [newHour, setNewHour] = useState<number | null>(null);
  const [dateLocks, setDateLocks] = useState<DualChairDateLocks>(createEmptyDualChairLocks());
  const [loadingDateLocks, setLoadingDateLocks] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [confirmCancelStep, setConfirmCancelStep] = useState(false);
  const [successNotice, setSuccessNotice] = useState<{
    title: string;
    detail: string;
    whatsappUrl?: string;
  } | null>(null);

  const upcomingDays = useMemo(() => getUpcomingDates(14), []);
  const todayStr = getTodayDateString();

  useEffect(() => {
    if (!isOpen) return;
    if (initialRef) setRefInput(initialRef);
    if (initialPhone) setPhoneInput(initialPhone);
  }, [isOpen, initialRef, initialPhone]);

  useEffect(() => {
    if (!isOpen || !rescheduleOpen || !pass) return;
    setLoadingDateLocks(true);
    setNewHour(null);
    const unsub = subscribeDateSlotLocksByChair(
      newDate,
      (locks) => {
        setDateLocks(locks);
        setLoadingDateLocks(false);
      },
      () => {
        setLoadingDateLocks(false);
      }
    );
    return () => unsub();
  }, [isOpen, rescheduleOpen, pass, newDate]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setActionError('');
    setSuccessNotice(null);
    setRescheduleOpen(false);
    setConfirmCancelStep(false);

    setSearching(true);
    try {
      const found = await lookupGuestBookingPass(refInput, phoneInput);
      if (!found) {
        setPass(null);
        setLookupError(
          lang === 'ta'
            ? 'இந்த முன்பதிவு எண் மற்றும் மொபைல் எண்ணுடன் பதிவு இல்லை. உங்கள் வாட்ஸ்அப் செய்தியை சரிபார்க்கவும்.'
            : 'No appointment matched that Reference Code and Mobile Number. Please check your WhatsApp confirmation.'
        );
      } else {
        setPass(found);
        setVerifiedPhone(normalizeIndianPhone(phoneInput));
        setNewDate(found.date >= todayStr ? found.date : todayStr);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to check booking right now.');
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!pass || newHour === null) return;
    setActionBusy(true);
    setActionError('');
    try {
      const updated = await rescheduleGuestBooking(pass, newDate, newHour);
      setPass(updated);
      setRescheduleOpen(false);
      setNewHour(null);

      const waRes = await notifyBookingViaWhatsApp(
        {
          referenceCode: updated.referenceCode,
          customerName: updated.customerName,
          customerPhone: verifiedPhone,
          chairId: updated.chairId,
          serviceName: updated.serviceName,
          priceLabel: updated.priceLabel,
          date: updated.date,
          hour: updated.hour,
          slotCount: updated.slotCount,
          estimatedMinutes: updated.estimatedMinutes,
          notes: updated.notes,
        },
        'reschedule'
      );

      setSuccessNotice({
        title: lang === 'ta' ? 'நேரம் வெற்றிகரமாக மாற்றப்பட்டது' : 'Appointment Rescheduled Live',
        detail: `Moved to ${formatPrettyDate(updated.date)} · ${formatSlotRange(
          updated.hour,
          updated.slotCount
        )} (${getChairLabel(updated.chairId, lang)}). Your previous slot has been released.`,
        whatsappUrl:
          waRes.whatsappUrl ||
          buildClientHoldWhatsAppUrl({
            referenceCode: updated.referenceCode,
            customerName: updated.customerName,
            customerPhone: verifiedPhone,
            chairId: updated.chairId,
            serviceName: updated.serviceName,
            priceLabel: updated.priceLabel,
            date: updated.date,
            hour: updated.hour,
            slotCount: updated.slotCount,
            estimatedMinutes: updated.estimatedMinutes,
            notes: updated.notes,
            isReschedule: true,
          }),
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to reschedule right now. Please try again.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!pass) return;
    setActionBusy(true);
    setActionError('');
    try {
      const cancelled = await cancelGuestBooking(pass);
      setPass(cancelled);
      setConfirmCancelStep(false);
      setRescheduleOpen(false);
      setSuccessNotice({
        title: lang === 'ta' ? 'முன்பதிவு ரத்து செய்யப்பட்டது' : 'Appointment Cancelled',
        detail: `Your ${getChairLabel(cancelled.chairId, lang)} slot on ${formatPrettyDate(
          cancelled.date
        )} (${formatSlotRange(
          cancelled.hour,
          cancelled.slotCount
        )}) has been released back to our calendar.`,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to cancel online. Please call +91 88254 38080.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const eligibility = pass ? canModifyBookingOnline(pass) : null;
  const chairHours = pass ? getHoursForChair(pass.chairId) : [];
  const activeChairLocks = pass ? dateLocks[pass.chairId] : {};

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 bg-[#001815]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="my-booking-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.985 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="w-full sm:max-w-xl bg-white border border-[#d6ad45]/60 shadow-[0_32px_80px_-24px_rgba(0,20,17,0.65)] max-h-[92vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="bg-[#002823] text-white px-6 py-5 border-b border-[#d6ad45]/35 flex items-start justify-between gap-4 sticky top-0 z-20">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.22em] text-[#e6c770] font-semibold mb-1">
                  {lang === 'ta' ? 'சுய சேவை முன்பதிவு' : 'Self-Service Appointment Pass'}
                </span>
                <h2
                  id="my-booking-modal-title"
                  className="font-editorial text-2xl sm:text-3xl font-medium text-white leading-tight"
                >
                  {lang === 'ta' ? 'என் முன்பதிவை நிர்வகி' : 'Manage My Booking'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close booking lookup"
                className="w-9 h-9 border border-white/20 hover:border-[#e6c770] text-white/80 hover:text-[#e6c770] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Lookup Form */}
              <form onSubmit={handleLookup} className="space-y-4">
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {lang === 'ta'
                    ? 'உங்கள் முன்பதிவு எண் மற்றும் மொபைல் எண்ணை உள்ளிட்டு நேரத்தை மாற்றவும் அல்லது ரத்து செய்யவும் (நேரத்திற்கு 2 மணி நேரத்திற்கு முன்).'
                    : 'Enter your Booking Reference and registered 10-digit mobile number to view status, reschedule, or cancel online up to 2 hours before your slot.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="lookup-ref"
                      className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-1.5"
                    >
                      Booking Reference
                    </label>
                    <input
                      id="lookup-ref"
                      type="text"
                      required
                      value={refInput}
                      onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                      placeholder="BB-261215-A4K9"
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#FAF7F4] border border-outline-variant/65 text-sm font-mono uppercase text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-[#003b35] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lookup-phone"
                      className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-1.5"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="lookup-phone"
                      type="tel"
                      required
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="98765 43210"
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#FAF7F4] border border-outline-variant/65 text-sm tabular-nums text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-[#003b35] focus:bg-white"
                    />
                  </div>
                </div>

                {lookupError && (
                  <div
                    role="alert"
                    className="p-3 bg-error-container text-error text-xs flex items-start gap-2 border border-error/25"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{lookupError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={searching}
                  className="w-full min-h-[46px] px-5 py-2.5 bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {searching ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>Checking Studio Calendar...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>{lang === 'ta' ? 'முன்பதிவைப் பார்' : 'Find My Appointment'}</span>
                    </>
                  )}
                </button>
              </form>

              {/* Action Success Notice */}
              <AnimatePresence>
                {successNotice && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="p-4 bg-[#f7eccd]/65 border border-[#d6ad45] text-[#002823] space-y-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#003b35] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                          {successNotice.title}
                        </p>
                        <p className="text-xs text-on-surface mt-1 leading-relaxed">
                          {successNotice.detail}
                        </p>
                      </div>
                    </div>
                    {successNotice.whatsappUrl && (
                      <a
                        href={successNotice.whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full min-h-[42px] px-4 py-2 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Send Updated Timing on WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Found Pass View */}
              {pass && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: LUXURY_EASE }}
                  className="border border-outline-variant/65 bg-[#FAF7F4] p-5 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline-variant/45">
                    <div>
                      <span className="text-[11px] font-mono font-semibold text-[#8c6b1c]">
                        {pass.referenceCode}
                      </span>
                      <h3 className="font-editorial text-2xl font-medium text-on-surface mt-0.5">
                        {pass.customerName}
                      </h3>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {pass.serviceName} ({pass.priceLabel})
                      </p>
                    </div>
                    <span
                      className={`text-[11px] uppercase tracking-[0.16em] font-semibold px-2.5 py-1 border ${
                        pass.status === 'confirmed'
                          ? 'bg-[#002823] text-[#e6c770] border-[#d6ad45]/50'
                          : pass.status === 'held'
                          ? 'bg-[#f7eccd] text-[#002823] border-[#d6ad45]/70'
                          : pass.status === 'cancelled'
                          ? 'bg-error-container text-error border-error/30'
                          : 'bg-white text-on-surface-variant border-outline-variant'
                      }`}
                    >
                      {pass.status === 'held' ? 'On Hold' : pass.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-on-surface-variant block">
                        Date &amp; Time
                      </span>
                      <span className="font-semibold text-on-surface block mt-0.5">
                        {formatPrettyDate(pass.date)}
                      </span>
                      <span className="font-semibold text-[#003b35]">
                        {formatSlotRange(pass.hour, pass.slotCount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-on-surface-variant block">
                        Studio Chair &amp; Terms
                      </span>
                      <span className="font-semibold text-on-surface block mt-0.5">
                        {getChairLabel(pass.chairId, lang)}
                      </span>
                      <span className="text-on-surface-variant">
                        No Advance Fee · Pay at Studio
                      </span>
                    </div>
                  </div>

                  {actionError && (
                    <div
                      role="alert"
                      className="p-3 bg-error-container text-error text-xs flex items-start gap-2 border border-error/25"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{actionError}</span>
                    </div>
                  )}

                  {/* Eligibility Branching */}
                  {eligibility?.allowed ? (
                    <div className="space-y-4 pt-1">
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => {
                            setRescheduleOpen((prev) => !prev);
                            setConfirmCancelStep(false);
                            setActionError('');
                          }}
                          className="flex-1 min-h-[44px] px-4 py-2.5 bg-[#002823] hover:bg-[#003b35] text-white text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <CalendarClock className="w-4 h-4 text-[#e6c770]" />
                          <span>
                            {rescheduleOpen ? 'Hide Time Picker' : 'Reschedule Slot'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => {
                            setConfirmCancelStep((prev) => !prev);
                            setRescheduleOpen(false);
                            setActionError('');
                          }}
                          className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-error-container border border-outline-variant/75 hover:border-error/40 text-on-surface-variant hover:text-error text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Cancel Slot</span>
                        </button>
                      </div>

                      {/* Inline Cancel Confirmation */}
                      {confirmCancelStep && (
                        <div className="p-4 bg-white border border-error/35 space-y-3">
                          <p className="text-xs text-on-surface font-medium leading-relaxed">
                            Are you sure you want to cancel this appointment? Your{' '}
                            {getChairLabel(pass.chairId)} slot will be released immediately for
                            other guests.
                          </p>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={handleConfirmCancel}
                              className="min-h-[40px] px-4 py-2 bg-error text-white text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50"
                            >
                              {actionBusy ? 'Cancelling...' : 'Yes, Release My Slot'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelStep(false)}
                              className="min-h-[40px] px-3 py-2 text-xs text-on-surface-variant hover:text-on-surface font-medium cursor-pointer"
                            >
                              Keep Appointment
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Inline Reschedule Picker */}
                      {rescheduleOpen && (
                        <div className="p-4 bg-white border border-[#d6ad45]/60 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#003b35] inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#8c6b1c]" />
                              <span>Pick New Date &amp; Time ({getChairLabel(pass.chairId)})</span>
                            </span>
                            <input
                              type="date"
                              min={todayStr}
                              value={newDate}
                              onChange={(e) => {
                                if (e.target.value) setNewDate(e.target.value);
                              }}
                              className="px-2.5 py-1 bg-[#FAF7F4] border border-outline-variant/65 text-xs font-semibold tabular-nums"
                            />
                          </div>

                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                            {upcomingDays.slice(0, 10).map((day) => (
                              <button
                                key={day.dateStr}
                                type="button"
                                onClick={() => setNewDate(day.dateStr)}
                                className={`shrink-0 px-3 py-2 border text-center tabular-nums cursor-pointer transition-colors ${
                                  newDate === day.dateStr
                                    ? 'bg-[#002823] text-white border-[#d6ad45]'
                                    : 'bg-[#FAF7F4] border-outline-variant/55 text-on-surface hover:border-[#003b35]'
                                }`}
                              >
                                <span className="block text-[10px] uppercase">
                                  {day.isToday ? 'Today' : day.weekday}
                                </span>
                                <span className="block text-sm font-semibold">{day.dayNum}</span>
                              </button>
                            ))}
                          </div>

                          {loadingDateLocks ? (
                            <p className="text-xs text-on-surface-variant py-3 text-center">
                              Checking open slots on {formatPrettyDate(newDate)}...
                            </p>
                          ) : (
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 tabular-nums">
                              {chairHours.map((hr) => {
                                const evalRes = evaluateConsecutiveStartHour(
                                  newDate,
                                  hr,
                                  pass.slotCount,
                                  activeChairLocks,
                                  pass.chairId,
                                  pass.bookingId
                                );
                                const isCurrent = newDate === pass.date && hr === pass.hour;
                                const isPicked = newHour === hr;
                                const disabled = !evalRes.available || isCurrent;
                                return (
                                  <button
                                    key={hr}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => setNewHour(hr)}
                                    className={`py-2.5 px-2 border text-xs font-semibold transition-colors ${
                                      isPicked
                                        ? 'bg-[#002823] text-[#e6c770] border-[#d6ad45] cursor-pointer'
                                        : isCurrent
                                        ? 'bg-[#f7eccd]/70 text-[#8c6b1c] border-[#d6ad45]/50 cursor-not-allowed'
                                        : disabled
                                        ? 'bg-[#FAF7F4]/50 text-on-surface-variant/45 border-outline-variant/30 cursor-not-allowed'
                                        : 'bg-[#FAF7F4] hover:bg-white hover:border-[#003b35] text-on-surface border-outline-variant/55 cursor-pointer'
                                    }`}
                                  >
                                    <span className="block">{formatHourLabel(hr)}</span>
                                    <span className="block text-[10px] font-normal opacity-80">
                                      {isCurrent ? 'Current' : hr < 9 ? 'Muhurtham' : evalRes.available ? 'Open' : 'Full'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={actionBusy || newHour === null}
                            onClick={handleConfirmReschedule}
                            className="w-full min-h-[44px] px-5 py-2.5 bg-[#d6ad45] hover:bg-[#c59b34] disabled:opacity-45 text-[#002823] text-xs uppercase tracking-[0.15em] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                          >
                            {actionBusy ? (
                              <>
                                <RotateCw className="w-4 h-4 animate-spin" />
                                <span>Updating Slot...</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-4 h-4" />
                                <span>
                                  {newHour !== null
                                    ? `Confirm Move to ${formatSlotRange(
                                        newHour,
                                        pass.slotCount
                                      )}`
                                    : 'Select a New Start Hour'}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : eligibility?.reason === 'within_cutoff' ? (
                    <div className="p-4 bg-white border border-[#d6ad45]/60 space-y-3">
                      <p className="text-xs text-on-surface leading-relaxed">
                        <strong className="text-[#8c6b1c]">2-Hour Online Cutoff Active:</strong>{' '}
                        Online rescheduling and cancellation close 2 hours before your appointment
                        start time. Please contact our Ambur studio desk directly for urgent
                        changes.
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        <a
                          href="tel:+918825438080"
                          className="flex-1 min-h-[42px] px-4 py-2 bg-[#002823] text-[#e6c770] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Call +91 88254 38080</span>
                        </a>
                        <a
                          href={`https://wa.me/918825438080?text=${encodeURIComponent(
                            `Hi BE BLUSH Ambur, I need urgent assistance with Booking Ref ${pass.referenceCode} (${pass.serviceName}).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 min-h-[42px] px-4 py-2 bg-[#d6ad45] text-[#002823] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp Desk</span>
                        </a>
                      </div>
                    </div>
                  ) : null}
                </motion.div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
