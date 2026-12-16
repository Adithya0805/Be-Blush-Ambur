import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  PhoneCall,
  RotateCw,
  Search,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  BookingPassRecord,
  buildClientHoldWhatsAppUrl,
  cancelGuestBooking,
  canModifyBookingOnline,
  createEmptyDualChairLocks,
  downloadBookingCalendarIcs,
  DualChairDateLocks,
  evaluateConsecutiveStartHour,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  getChairLabel,
  getCustomerBookingStatusInfo,
  getTodayDateString,
  getUpcomingDates,
  isSlotLockExpired,
  lookupGuestBookingPass,
  normalizeIndianPhone,
  rescheduleGuestBooking,
  subscribeBookingPass,
  subscribeDateSlotLocksByChair,
} from '../../lib/bookingService';
import { GoldShimmerAura, LUXURY_EASE } from '../EditorialMotion';
import {
  findHolidayForDate,
  getChairHoursFromSettings,
  getLocalizedHolidayLabel,
  toTelHref,
  useStudioSettings,
} from '../../lib/studioSettings';
import { QuotaFallbackNotice } from './QuotaFallbackNotice';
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
  const studioSettings = useStudioSettings();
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
    if (!isOpen || !pass?.passKey) return;
    const unsub = subscribeBookingPass(
      pass.passKey,
      (latest) => {
        if (latest) setPass(latest);
      },
      () => {}
    );
    return () => unsub();
  }, [isOpen, pass?.passKey]);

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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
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
    if (rescheduleHoliday) {
      setActionError(
        `${getLocalizedHolidayLabel(rescheduleHoliday, lang)} — ${
          lang === 'ta'
            ? 'இந்த நாளில் முன்பதிவு இல்லை.'
            : 'Closed for holiday on this date.'
        }`
      );
      return;
    }
    setActionBusy(true);
    setActionError('');
    try {
      const updated = await rescheduleGuestBooking(pass, newDate, newHour);
      setPass(updated);
      setRescheduleOpen(false);
      setNewHour(null);

      setSuccessNotice({
        title: lang === 'ta' ? 'நேரம் வெற்றிகரமாக மாற்றப்பட்டது' : 'Appointment Rescheduled Live',
        detail: `Moved to ${formatPrettyDate(updated.date)} · ${formatSlotRange(
          updated.hour,
          updated.slotCount
        )} (${getChairLabel(updated.chairId, lang)}). Your previous slot has been released.`,
        whatsappUrl: buildClientHoldWhatsAppUrl({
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
          lang,
          whatsappNumber: studioSettings.whatsappNumber,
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
        err instanceof Error
          ? err.message
          : `Unable to cancel online. Please call ${studioSettings.phonePrimary}.`
      );
    } finally {
      setActionBusy(false);
    }
  };

  const eligibility = pass ? canModifyBookingOnline(pass) : null;
  const passExpiredHold = pass
    ? isSlotLockExpired(
        { status: pass.status === 'held' ? 'held' : 'confirmed', expiresAtMs: pass.expiresAtMs },
        Date.now()
      )
    : false;
  const passStatusInfo = pass ? getCustomerBookingStatusInfo(pass.status, lang, passExpiredHold) : null;
  const chairHours = pass ? getChairHoursFromSettings(studioSettings, pass.chairId) : [];
  const rescheduleHoliday = pass
    ? findHolidayForDate(studioSettings, newDate, pass.chairId)
    : null;
  const activeChairLocks = pass ? dateLocks[pass.chairId] : {};

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: LUXURY_EASE }}
          className="fixed inset-0 z-[99] w-full h-full bg-[#041810]/85 backdrop-blur-md flex items-stretch md:items-center justify-center p-0 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="my-booking-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.9 }}
            className="w-full h-full md:h-[90%] md:max-h-[860px] md:max-w-2xl bg-[#FAF8F4] md:rounded-sm border-0 md:border md:border-[#D4AF37]/55 shadow-[0_32px_90px_-20px_rgba(4,24,16,0.75)] flex flex-col overflow-hidden"
          >
            {/* Full-Width Deep Forest Emerald Header with Shimmer */}
            <div className="relative bg-gradient-to-br from-[#062619] via-[#093221] to-[#062619] text-[#FDFBF7] px-5 sm:px-7 py-5 border-b border-[#D4AF37]/35 flex items-start justify-between gap-4 shrink-0 overflow-hidden">
              <GoldShimmerAura />
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.06, ease: LUXURY_EASE }}
                className="relative z-10"
              >
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#E5C158] font-semibold mb-1">
                  <Sparkles className="w-3 h-3" />
                  <span>{lang === 'ta' ? 'சுய சேவை முன்பதிவு' : 'Self-Service Appointment Pass'}</span>
                </span>
                <h2
                  id="my-booking-modal-title"
                  className="font-editorial text-2xl sm:text-3xl font-medium text-white leading-tight"
                >
                  {lang === 'ta' ? 'என் முன்பதிவை நிர்வகி' : 'Manage My Booking'}
                </h2>
              </motion.div>

              <motion.button
                type="button"
                whileHover={{ rotate: 90, scale: 1.06 }}
                whileTap={{ scale: 0.88 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
                aria-label="Close booking lookup"
                className="relative z-10 w-10 h-10 rounded-sm border border-[#D4AF37]/40 hover:border-[#E5C158] bg-[#0B3524]/70 hover:bg-[#0B3524] text-[#FDFBF7] hover:text-[#E5C158] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Full-Height Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-6 space-y-6">
              {/* Lookup Form */}
              <motion.form
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1, ease: LUXURY_EASE }}
                onSubmit={handleLookup}
                className="bg-white rounded-sm border border-[#E2D7C5] p-5 space-y-4 shadow-[0_12px_28px_-20px_rgba(6,38,25,0.22)]"
              >
                <p className="text-xs sm:text-[13px] text-[#4E5852] leading-relaxed">
                  {lang === 'ta'
                    ? 'உங்கள் முன்பதிவு எண் மற்றும் மொபைல் எண்ணை உள்ளிட்டு நேரத்தை மாற்றவும் அல்லது ரத்து செய்யவும் (நேரத்திற்கு 2 மணி நேரத்திற்கு முன்).'
                    : 'Enter your Booking Reference and registered 10-digit mobile number to view status, reschedule, or cancel online up to 2 hours before your slot.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="lookup-ref"
                      className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#13221B] mb-1.5"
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
                      className="w-full min-h-[46px] px-3.5 py-2 rounded-sm bg-[#FAF8F4] border border-[#D9CEBC] text-sm font-mono uppercase text-[#13221B] placeholder:text-[#4E5852]/55 focus:outline-none focus:border-[#062619] focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lookup-phone"
                      className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#13221B] mb-1.5"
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
                      className="w-full min-h-[46px] px-3.5 py-2 rounded-sm bg-[#FAF8F4] border border-[#D9CEBC] text-sm tabular-nums text-[#13221B] placeholder:text-[#4E5852]/55 focus:outline-none focus:border-[#062619] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <AnimatePresence>
                  {lookupError && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="space-y-2"
                    >
                      <div
                        role="alert"
                        className="p-3 rounded-sm bg-[#FEF2F2] text-[#A62626] text-xs flex items-start gap-2 border border-[#A62626]/25"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{lookupError}</span>
                      </div>
                      {(lookupError.toLowerCase().includes('quota') ||
                        lookupError.toLowerCase().includes('resource-exhausted') ||
                        lookupError.toLowerCase().includes('unable to')) && (
                        <QuotaFallbackNotice
                          lang={lang}
                          whatsappContextText={`Hi BE BLUSH Ambur, please help me check my booking (${refInput} / ${phoneInput}).`}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  type="submit"
                  disabled={searching}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="metallic-gold-btn luxury-gold-cta w-full min-h-[48px] px-5 py-3 rounded-sm text-xs uppercase tracking-[0.16em] font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
                </motion.button>
              </motion.form>

              {/* Action Success Notice */}
              <AnimatePresence>
                {successNotice && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: LUXURY_EASE }}
                    className="p-4 rounded-sm bg-[#FAF4E4] border border-[#D4AF37] text-[#062619] space-y-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#062619] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.14em]">
                          {successNotice.title}
                        </p>
                        <p className="text-xs text-[#13221B] mt-1 leading-relaxed">
                          {successNotice.detail}
                        </p>
                      </div>
                    </div>
                    {successNotice.whatsappUrl && (
                      <motion.a
                        whileTap={{ scale: 0.98 }}
                        href={successNotice.whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="metallic-gold-btn luxury-gold-cta w-full min-h-[44px] px-4 py-2 rounded-sm text-xs uppercase tracking-[0.14em] font-bold inline-flex items-center justify-center gap-2"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Send Updated Timing on WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </motion.a>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Found Pass View */}
              <AnimatePresence mode="wait">
                {pass ? (
                  <motion.div
                    key={pass.referenceCode}
                    initial={{ opacity: 0, y: 16, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.32, ease: LUXURY_EASE }}
                    className="rounded-sm border border-[#D4AF37]/60 bg-white p-5 space-y-5 shadow-[0_14px_34px_-22px_rgba(6,38,25,0.28)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFE8DC]">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-[#9E7828]">
                          {pass.referenceCode}
                        </span>
                        <h3 className="font-editorial text-2xl font-semibold text-[#13221B] mt-0.5">
                          {pass.customerName}
                        </h3>
                        <p className="text-xs text-[#4E5852] mt-0.5">
                          {pass.serviceName} ({pass.priceLabel})
                        </p>
                      </div>
                      <span
                        className={`text-[11px] uppercase tracking-[0.14em] font-bold px-2.5 py-1 rounded-sm border ${
                          pass.status === 'confirmed'
                            ? 'bg-[#062619] text-[#E5C158] border-[#D4AF37]/50'
                            : pass.status === 'held' && !passExpiredHold
                            ? 'bg-[#FAF4E4] text-[#062619] border-[#D4AF37]/70'
                            : pass.status === 'cancelled' ||
                              pass.status === 'rejected' ||
                              passExpiredHold
                            ? 'bg-[#FEF2F2] text-[#A62626] border-[#A62626]/30'
                            : 'bg-[#FAF8F4] text-[#4E5852] border-[#E2D7C5]'
                        }`}
                      >
                        {passStatusInfo?.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#4E5852] block">
                          {lang === 'ta' ? 'தேதி & நேரம்' : 'Date & Time'}
                        </span>
                        <span className="font-semibold text-[#13221B] block mt-0.5">
                          {formatPrettyDate(pass.date)}
                        </span>
                        <span className="font-bold text-[#062619]">
                          {formatSlotRange(pass.hour, pass.slotCount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#4E5852] block">
                          {lang === 'ta' ? 'இருக்கை & கட்டணம்' : 'Studio Chair & Terms'}
                        </span>
                        <span className="font-semibold text-[#13221B] block mt-0.5">
                          {getChairLabel(pass.chairId, lang)}
                        </span>
                        <span className="text-[#4E5852]">
                          {lang === 'ta'
                            ? 'முன்பணம் இல்லை · ஸ்டுடியோவில்'
                            : 'No Advance Fee · Pay at Studio'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <a
                        href={buildClientHoldWhatsAppUrl({
                          referenceCode: pass.referenceCode,
                          customerName: pass.customerName,
                          customerPhone: verifiedPhone,
                          chairId: pass.chairId,
                          serviceName: pass.serviceName,
                          priceLabel: pass.priceLabel,
                          date: pass.date,
                          hour: pass.hour,
                          slotCount: pass.slotCount,
                          estimatedMinutes: pass.estimatedMinutes,
                          notes: pass.notes,
                          lang,
                          whatsappNumber: studioSettings.whatsappNumber,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[44px] px-4 py-2 rounded-sm bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-[11px] uppercase tracking-[0.12em] font-bold inline-flex items-center justify-center gap-1.5 text-center"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'ta' ? 'சலூனுக்கு வாட்ஸ்அப்' : 'Send to salon on WhatsApp'}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          downloadBookingCalendarIcs({
                            referenceCode: pass.referenceCode,
                            customerName: pass.customerName,
                            serviceName: pass.serviceName,
                            chairId: pass.chairId,
                            date: pass.date,
                            hour: pass.hour,
                            slotCount: pass.slotCount,
                            priceLabel: pass.priceLabel,
                            notes: pass.notes,
                            studioName: studioSettings.studioName,
                            addressLine: studioSettings.addressLine,
                            studioPhone: studioSettings.phonePrimary,
                          })
                        }
                        className="min-h-[44px] px-4 py-2 rounded-sm border border-[#062619] text-[#062619] hover:bg-[#062619] hover:text-[#FDFBF7] text-[11px] uppercase tracking-[0.12em] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'ta'
                            ? 'காலண்டரில் சேர் (2மணி அலர்ட்)'
                            : 'Add to Calendar (2h alert)'}
                        </span>
                      </button>
                    </div>

                    {actionError && (
                      <div className="space-y-2">
                        <div
                          role="alert"
                          className="p-3 rounded-sm bg-[#FEF2F2] text-[#A62626] text-xs flex items-start gap-2 border border-[#A62626]/25"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{actionError}</span>
                        </div>
                        <QuotaFallbackNotice
                          lang={lang}
                          whatsappContextText={`Hi BE BLUSH Ambur, please help me reschedule or cancel booking ${pass.referenceCode}.`}
                        />
                      </div>
                    )}

                    {/* Eligibility Branching */}
                    {eligibility?.allowed ? (
                      <div className="space-y-4 pt-1">
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <motion.button
                            type="button"
                            disabled={actionBusy}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => {
                              setRescheduleOpen((prev) => !prev);
                              setConfirmCancelStep(false);
                              setActionError('');
                            }}
                            className="flex-1 min-h-[46px] px-4 py-2.5 rounded-sm bg-[#062619] hover:bg-[#0B3524] text-[#FDFBF7] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <CalendarClock className="w-4 h-4 text-[#E5C158]" />
                            <span>
                              {rescheduleOpen ? 'Hide Time Picker' : 'Reschedule Slot'}
                            </span>
                          </motion.button>
                          <motion.button
                            type="button"
                            disabled={actionBusy}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => {
                              setConfirmCancelStep((prev) => !prev);
                              setRescheduleOpen(false);
                              setActionError('');
                            }}
                            className="min-h-[46px] px-4 py-2.5 rounded-sm bg-white hover:bg-[#FEF2F2] border border-[#D9CEBC] hover:border-[#A62626]/50 text-[#4E5852] hover:text-[#A62626] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Cancel Slot</span>
                          </motion.button>
                        </div>

                        {/* Animated Inline Cancel Confirmation */}
                        <AnimatePresence initial={false}>
                          {confirmCancelStep && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.28, ease: LUXURY_EASE }}
                              className="overflow-hidden"
                            >
                              <div className="p-4 rounded-sm bg-[#FAF8F4] border border-[#A62626]/35 space-y-3">
                                <p className="text-xs text-[#13221B] font-medium leading-relaxed">
                                  Are you sure you want to cancel this appointment? Your{' '}
                                  {getChairLabel(pass.chairId)} slot will be released immediately for
                                  other guests.
                                </p>
                                <div className="flex items-center gap-2.5">
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.96 }}
                                    disabled={actionBusy}
                                    onClick={handleConfirmCancel}
                                    className="min-h-[42px] px-4 py-2 rounded-sm bg-[#A62626] text-white text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50"
                                  >
                                    {actionBusy ? 'Cancelling...' : 'Yes, Release My Slot'}
                                  </motion.button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelStep(false)}
                                    className="min-h-[42px] px-3 py-2 text-xs text-[#4E5852] hover:text-[#13221B] font-medium cursor-pointer"
                                  >
                                    Keep Appointment
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Animated Inline Reschedule Picker */}
                        <AnimatePresence initial={false}>
                          {rescheduleOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.32, ease: LUXURY_EASE }}
                              className="overflow-hidden"
                            >
                              <div className="p-4 rounded-sm bg-[#FAF8F4] border border-[#D4AF37]/60 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#062619] inline-flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-[#9E7828]" />
                                    <span>Pick New Date &amp; Time ({getChairLabel(pass.chairId)})</span>
                                  </span>
                                  <input
                                    type="date"
                                    min={todayStr}
                                    value={newDate}
                                    onChange={(e) => {
                                      if (e.target.value) setNewDate(e.target.value);
                                    }}
                                    className="px-2.5 py-1.5 rounded-sm bg-white border border-[#D9CEBC] text-xs font-semibold tabular-nums"
                                  />
                                </div>

                                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                                  {upcomingDays.slice(0, 10).map((day) => (
                                    <motion.button
                                      key={day.dateStr}
                                      type="button"
                                      whileTap={{ scale: 0.94 }}
                                      onClick={() => setNewDate(day.dateStr)}
                                      className={`shrink-0 px-3 py-2 rounded-sm border text-center tabular-nums cursor-pointer transition-colors ${
                                        newDate === day.dateStr
                                          ? 'bg-[#062619] text-[#E5C158] border-[#D4AF37]'
                                          : 'bg-white border-[#E2D7C5] text-[#13221B] hover:border-[#062619]'
                                      }`}
                                    >
                                      <span className="block text-[10px] uppercase">
                                        {day.isToday ? 'Today' : day.weekday}
                                      </span>
                                      <span className="block text-sm font-semibold">{day.dayNum}</span>
                                    </motion.button>
                                  ))}
                                </div>

                                {loadingDateLocks ? (
                                  <p className="text-xs text-[#4E5852] py-3 text-center">
                                    Checking open slots on {formatPrettyDate(newDate)}...
                                  </p>
                                ) : rescheduleHoliday ? (
                                  <p className="text-xs font-semibold text-[#7D5F1C] bg-[#FFF8EA] border border-[#E7CF9B] rounded-sm p-3 text-center">
                                    {getLocalizedHolidayLabel(rescheduleHoliday, lang)} —{' '}
                                    {lang === 'ta'
                                      ? 'இந்த நாளில் முன்பதிவு இல்லை.'
                                      : 'Closed for holiday on this date.'}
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
                                        <motion.button
                                          key={hr}
                                          type="button"
                                          disabled={disabled}
                                          whileTap={disabled ? undefined : { scale: 0.93 }}
                                          onClick={() => setNewHour(hr)}
                                          className={`py-2.5 px-2 rounded-sm border text-xs font-semibold transition-colors ${
                                            isPicked
                                              ? 'bg-[#062619] text-[#E5C158] border-[#D4AF37] cursor-pointer'
                                              : isCurrent
                                              ? 'bg-[#FAF4E4] text-[#9E7828] border-[#D4AF37]/50 cursor-not-allowed'
                                              : disabled
                                              ? 'bg-[#F5F1E9] text-[#4E5852]/40 border-[#E2D7C5]/50 cursor-not-allowed'
                                              : 'bg-white hover:border-[#062619] text-[#13221B] border-[#E2D7C5] cursor-pointer'
                                          }`}
                                        >
                                          <span className="block">{formatHourLabel(hr)}</span>
                                          <span className="block text-[10px] font-normal opacity-80">
                                            {isCurrent ? 'Current' : hr < 9 ? 'Muhurtham' : evalRes.available ? 'Open' : 'Full'}
                                          </span>
                                        </motion.button>
                                      );
                                    })}
                                  </div>
                                )}

                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.98 }}
                                  disabled={actionBusy || newHour === null}
                                  onClick={handleConfirmReschedule}
                                  className="metallic-gold-btn luxury-gold-cta w-full min-h-[46px] px-5 py-2.5 rounded-sm disabled:opacity-45 text-xs uppercase tracking-[0.15em] font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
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
                                </motion.button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ) : eligibility?.reason === 'within_cutoff' ? (
                      <div className="p-4 rounded-sm bg-[#FAF8F4] border border-[#D4AF37]/60 space-y-3">
                        <p className="text-xs text-[#13221B] leading-relaxed">
                          <strong className="text-[#9E7828]">2-Hour Online Cutoff Active:</strong>{' '}
                          Online rescheduling and cancellation close 2 hours before your appointment
                          start time. Please contact our Ambur studio desk directly for urgent
                          changes.
                        </p>
                        <div className="flex flex-wrap gap-2.5">
                          <a
                            href={toTelHref(studioSettings.phonePrimary)}
                            className="flex-1 min-h-[44px] px-4 py-2 rounded-sm bg-[#062619] text-[#E5C158] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>Call {studioSettings.phonePrimary}</span>
                          </a>
                          <a
                            href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                              `Hi BE BLUSH Ambur, I need urgent assistance with Booking Ref ${pass.referenceCode} (${pass.serviceName}).`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="metallic-gold-btn luxury-gold-cta flex-1 min-h-[44px] px-4 py-2 rounded-sm text-xs uppercase tracking-[0.14em] font-bold inline-flex items-center justify-center gap-2"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Desk</span>
                          </a>
                        </div>
                      </div>
                    ) : null}
                  </motion.div>
                ) : (
                  <motion.div
                    key="help-card"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.16, ease: LUXURY_EASE }}
                    className="rounded-sm bg-white border border-[#E2D7C5] p-5 space-y-3"
                  >
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#9E7828] font-semibold">
                      {lang === 'ta' ? 'உதவி வேண்டுமா?' : 'Need Direct Studio Assistance?'}
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#4E5852] leading-relaxed">
                      {lang === 'ta'
                        ? 'உங்கள் முன்பதிவு எண் மறந்துவிட்டதா? ஆம்பூர் ஸ்டுடியோ வரவேற்பறையை நேரடியாக அழைக்கலாம் அல்லது வாட்ஸ்அப்பில் செய்தி அனுப்பலாம்.'
                        : 'Misplaced your reference code? Reach our Krishnapuram, Ambur reception desk directly by phone or WhatsApp and we will look up your slot in seconds.'}
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <motion.a
                        whileTap={{ scale: 0.97 }}
                        href={toTelHref(studioSettings.phonePrimary)}
                        className="flex-1 min-h-[44px] px-4 py-2 rounded-sm bg-[#062619] hover:bg-[#0B3524] text-[#E5C158] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{studioSettings.phonePrimary}</span>
                      </motion.a>
                      <motion.a
                        whileTap={{ scale: 0.97 }}
                        href={`https://wa.me/${studioSettings.whatsappNumber}?text=Hi%20BE%20BLUSH%20Ambur,%20please%20help%20me%20check%20my%20appointment.`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 min-h-[44px] px-4 py-2 rounded-sm border border-[#062619] text-[#062619] hover:bg-[#062619] hover:text-[#FDFBF7] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp Desk</span>
                      </motion.a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
