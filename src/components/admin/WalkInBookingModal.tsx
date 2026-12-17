import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Crown,
  Plus,
  RotateCw,
  Scissors,
  X,
} from 'lucide-react';
import {
  BookingRecord,
  calculateRequiredSlots,
  ChairId,
  createAdminWalkInBooking,
  createEmptyDualChairLocks,
  DualChairDateLocks,
  evaluateConsecutiveStartHour,
  formatDurationCompact,
  formatHourLabel,
  formatSlotRange,
  getChairLabel,
  getTodayDateString,
  isBridalServiceSelection,
  subscribeDateSlotLocksByChair,
  WaitlistRequestRecord,
} from '../../lib/bookingService';

import type { PortalLanguage } from '../../onboarding/types';
import { usePublishedServicesCatalog } from '../../lib/servicesCatalog';
import { getChairHoursFromSettings, useStudioSettings } from '../../lib/studioSettings';

interface WalkInBookingModalProps {
  isOpen: boolean;
  lang?: PortalLanguage;
  initialDate?: string;
  initialChairId?: ChairId;
  initialHour?: number | null;
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  initialWaitlist?: WaitlistRequestRecord | null;
  onClose: () => void;
  onCreated: (booking: BookingRecord) => void;
}

const DESK_SERVICE_OPTIONS = [
  { id: 'hydrafacial', name: 'Hydra Facial & Skin Glow (Quick · 1 hr)', priceLabel: '₹4,000', minutes: 75 },
  { id: 'haircut-styling', name: 'Haircut, Wash & Styling (Quick · 1 hr)', priceLabel: '₹500+', minutes: 45 },
  { id: 'express-grooming', name: 'Threading, Waxing & Cleanup (Quick · 1 hr)', priceLabel: '₹350+', minutes: 45 },
  { id: 'hair-spa-care', name: 'Hair Spa & Scalp Ritual (Quick · 1 hr)', priceLabel: '₹1,200+', minutes: 60 },
  { id: 'keratin', name: 'Keratin & Nanoplastia Smoothing (Extended · 3 hrs)', priceLabel: '₹4,300', minutes: 150 },
  { id: 'pre-bridal-glow', name: 'Pre-Bridal Full Skin & Spa Package (Extended · 3 hrs)', priceLabel: '₹6,500+', minutes: 180 },
  { id: 'hd-bridal', name: 'HD & Airbrush Bridal Makeup (Special Event)', priceLabel: '₹10,000+', minutes: 180 },
  { id: 'muhurtham-bridal', name: 'Muhurtham Silk Saree Bridal (Special Event)', priceLabel: '₹25,000', minutes: 210 },
  { id: 'reception-glam', name: 'Reception & Engagement Glam (Special Event)', priceLabel: '₹15,000+', minutes: 180 },
  { id: 'party-event-look', name: 'Party Makeover & Saree Draping (Special Event)', priceLabel: '₹3,000+', minutes: 90 },
  { id: 'custom-salon', name: 'Custom Walk-In Salon Service', priceLabel: 'Pay at Studio', minutes: 60 },
];

export const WalkInBookingModal: React.FC<WalkInBookingModalProps> = ({
  isOpen,
  lang = 'en',
  initialDate,
  initialChairId,
  initialHour,
  initialCustomerName,
  initialCustomerPhone,
  initialWaitlist,
  onClose,
  onCreated,
}) => {
  const isTa = lang === 'ta';
  const todayStr = getTodayDateString();
  const studioSettings = useStudioSettings();
  const catalogServices = usePublishedServicesCatalog();
  const deskServiceOptions = useMemo(() => {
    const quickIds = new Set(DESK_SERVICE_OPTIONS.map((o) => o.id));
    const catalogExtras = catalogServices
      .filter((s) => !quickIds.has(s.id))
      .map((s) => ({
        id: s.id,
        name: `${s.name}${s.qualifier ? ` (${s.qualifier})` : ''}`,
        priceLabel: s.priceDisplay,
        minutes: s.estimatedMinutes,
      }));
    return [
      ...DESK_SERVICE_OPTIONS.slice(0, -1),
      ...catalogExtras,
      DESK_SERVICE_OPTIONS[DESK_SERVICE_OPTIONS.length - 1],
    ];
  }, [catalogServices]);
  const [chairId, setChairId] = useState<ChairId>('salon');
  const [date, setDate] = useState<string>(initialDate || todayStr);
  const [serviceId, setServiceId] = useState<string>(DESK_SERVICE_OPTIONS[0].id);
  const [customServiceName, setCustomServiceName] = useState<string>('');
  const [customPrice, setCustomPrice] = useState<string>('');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(60);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [dualLocks, setDualLocks] = useState<DualChairDateLocks>(createEmptyDualChairLocks());
  const [loadingLocks, setLoadingLocks] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialWaitlist) {
      setChairId(initialWaitlist.chairId);
      setDate(initialWaitlist.date >= todayStr ? initialWaitlist.date : todayStr);
      const matched = deskServiceOptions.find((o) => o.id === initialWaitlist.serviceId);
      setServiceId(matched ? matched.id : 'custom-salon');
      setCustomServiceName(initialWaitlist.serviceName);
      setCustomPrice(initialWaitlist.priceLabel);
      setEstimatedMinutes(initialWaitlist.estimatedMinutes || 60);
      setCustomerName(initialWaitlist.customerName);
      setCustomerPhone(initialWaitlist.customerPhone);
      setNotes(initialWaitlist.notes || 'Converted from Priority Waitlist');
      setSelectedHour(null);
    } else {
      setChairId(initialChairId ?? 'salon');
      setDate(initialDate || todayStr);
      setServiceId('custom-salon');
      setCustomServiceName('');
      setCustomPrice('Pay at Studio');
      setEstimatedMinutes(60);
      setCustomerName(initialCustomerName || '');
      setCustomerPhone(initialCustomerPhone || '');
      setNotes('');
      setSelectedHour(typeof initialHour === 'number' ? initialHour : null);
    }
  }, [
    isOpen,
    initialDate,
    initialChairId,
    initialHour,
    initialCustomerName,
    initialCustomerPhone,
    initialWaitlist,
    todayStr,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    setLoadingLocks(true);
    const unsub = subscribeDateSlotLocksByChair(
      date,
      (locks) => {
        setDualLocks(locks);
        setLoadingLocks(false);
      },
      () => setLoadingLocks(false)
    );
    return () => unsub();
  }, [isOpen, date]);

  const selectedOption =
    deskServiceOptions.find((o) => o.id === serviceId) || deskServiceOptions[0];
  const requiredSlots = useMemo(
    () => calculateRequiredSlots(estimatedMinutes),
    [estimatedMinutes]
  );
  const chairHours = useMemo(
    () => getChairHoursFromSettings(studioSettings, chairId),
    [studioSettings, chairId]
  );
  const chairLocks = dualLocks[chairId];

  if (!isOpen) return null;

  const handleServiceSelect = (nextId: string) => {
    setServiceId(nextId);
    const opt = deskServiceOptions.find((o) => o.id === nextId);
    if (opt) {
      setEstimatedMinutes(opt.minutes);
      if (nextId !== 'custom-salon') {
        setCustomServiceName(opt.name);
        setCustomPrice(opt.priceLabel);
        if (isBridalServiceSelection(opt.id, opt.name)) {
          setChairId('bridal');
        }
      }
    }
    setSelectedHour(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (selectedHour === null) {
      setError('Select an open start hour on the grid below.');
      return;
    }

    const finalServiceName =
      serviceId === 'custom-salon'
        ? customServiceName.trim() || 'Walk-In Salon Service'
        : selectedOption.name;
    const finalPrice =
      serviceId === 'custom-salon'
        ? customPrice.trim() || 'Pay at Studio'
        : selectedOption.priceLabel;

    setSubmitting(true);
    try {
      const fallbackServiceId =
        serviceId === 'custom-salon'
          ? catalogServices[0]?.id || 'sk-basic-cleanup'
          : selectedOption.id;
      const created = await createAdminWalkInBooking({
        date,
        chairId,
        hour: selectedHour,
        slotCount: requiredSlots,
        estimatedMinutes,
        serviceId: fallbackServiceId,
        serviceName: finalServiceName,
        priceLabel: finalPrice,
        customerName,
        customerPhone,
        notes,
        source: initialWaitlist ? 'waitlist' : 'walkin',
        waitlistRequestId: initialWaitlist?.id,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save walk-in booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#001815]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="walkin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl bg-white border border-outline-variant/45 rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="bg-[#002823] text-white px-6 py-4 flex items-center justify-between gap-4 sticky top-0 z-10">
          <div>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#e6c770] font-semibold">
              {initialWaitlist
                ? isTa
                  ? 'காத்திருப்புப் பட்டியல் மாற்றம்'
                  : 'Convert Priority Waitlist'
                : isTa
                ? '5-வினாடி நேரடி பதிவு'
                : '5-Second Studio Desk'}
            </span>
            <h2 id="walkin-modal-title" className="font-serif-display text-xl font-semibold">
              {initialWaitlist
                ? isTa
                  ? `${initialWaitlist.customerName} — நேரம் ஒதுக்கவும்`
                  : `Book Slot for ${initialWaitlist.customerName}`
                : isTa
                ? 'விரைவு நேரடி / தொலைபேசி பதிவு'
                : 'Quick Walk-In / Phone Booking'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close walk-in desk"
            className="w-8 h-8 rounded-lg border border-white/20 hover:border-[#e6c770] text-white/80 hover:text-[#e6c770] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Row 1: Chair & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-on-surface mb-1.5">
                Studio Chair
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['salon', 'bridal'] as ChairId[]).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setChairId(ch);
                      setSelectedHour(null);
                    }}
                    className={`min-h-[44px] py-2.5 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      chairId === ch
                        ? 'bg-[#002823] text-[#e6c770] border-[#d6ad45]'
                        : 'bg-surface-container-low text-on-surface border-outline-variant/40 hover:border-[#003b35]'
                    }`}
                  >
                    {ch === 'bridal' ? (
                      <Crown className="w-3.5 h-3.5" />
                    ) : (
                      <Scissors className="w-3.5 h-3.5" />
                    )}
                    <span>{getChairLabel(ch, lang)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="walkin-date"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Appointment Date
              </label>
              <input
                id="walkin-date"
                type="date"
                min={todayStr}
                value={date}
                onChange={(e) => {
                  if (e.target.value) setDate(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold tabular-nums text-on-surface"
              />
            </div>
          </div>

          {/* Row 2: Service & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="walkin-service"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Service
              </label>
              <select
                id="walkin-service"
                value={serviceId}
                onChange={(e) => handleServiceSelect(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-medium text-on-surface"
              >
                {deskServiceOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name} ({opt.priceLabel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="walkin-duration"
                className="block text-xs font-semibold text-on-surface mb-1.5"
              >
                Est. Duration (mins)
              </label>
              <input
                id="walkin-duration"
                type="number"
                min={15}
                max={360}
                step={15}
                value={estimatedMinutes}
                onChange={(e) => {
                  const val = Math.max(15, Math.min(360, Number(e.target.value) || 60));
                  setEstimatedMinutes(val);
                  setSelectedHour(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold tabular-nums text-on-surface"
              />
            </div>
          </div>

          {serviceId === 'custom-salon' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                maxLength={80}
                value={customServiceName}
                onChange={(e) => setCustomServiceName(e.target.value)}
                placeholder="Custom service (e.g., Layer Cut + Hair Spa)"
                className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
              />
              <input
                type="text"
                maxLength={32}
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="Est. Price (e.g., ₹1,200)"
                className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
              />
            </div>
          )}

          {/* Row 3: Live Open Start Hours */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-on-surface">
                Pick Open Start Hour ({getChairLabel(chairId)})
              </span>
              <span className="text-[11px] text-on-surface-variant tabular-nums">
                ~{formatDurationCompact(estimatedMinutes)} →{' '}
                <strong>
                  {requiredSlots} {requiredSlots === 1 ? 'hr slot' : 'consecutive hrs'}
                </strong>
              </span>
            </div>

            {loadingLocks ? (
              <p className="text-xs text-on-surface-variant py-3 text-center">
                Syncing live chair availability...
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 tabular-nums">
                {chairHours.map((hr) => {
                  const res = evaluateConsecutiveStartHour(
                    date,
                    hr,
                    requiredSlots,
                    chairLocks,
                    chairId
                  );
                  const isPicked = selectedHour === hr;
                  return (
                    <button
                      key={hr}
                      type="button"
                      disabled={!res.available}
                      onClick={() => setSelectedHour(hr)}
                      className={`min-h-[48px] py-2 px-2 rounded-lg border text-xs font-semibold transition-colors ${
                        isPicked
                          ? 'bg-[#002823] text-[#e6c770] border-[#d6ad45] cursor-pointer'
                          : res.available
                          ? hr < 9
                            ? 'bg-[#fbf6e9] hover:border-[#003b35] border-[#d6ad45]/50 text-on-surface cursor-pointer'
                            : 'bg-surface-container-low hover:border-[#003b35] border-outline-variant/40 text-on-surface cursor-pointer'
                          : 'bg-surface-container-low/40 border-outline-variant/20 text-on-surface-variant/40 cursor-not-allowed'
                      }`}
                    >
                      <span className="block">{formatHourLabel(hr)}</span>
                      <span className="block text-[10px] font-normal opacity-80">
                        {!res.available
                          ? isTa
                            ? 'நிரம்பியது'
                            : 'Taken'
                          : hr < 9
                          ? isTa
                            ? 'முகூர்த்தம்'
                            : 'Muhurtham'
                          : isTa
                          ? 'காலி'
                          : 'Open'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Row 4: Guest Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="walkin-name"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Client Name
              </label>
              <input
                id="walkin-name"
                type="text"
                required
                maxLength={80}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Kavitha S."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
              />
            </div>
            <div>
              <label
                htmlFor="walkin-phone"
                className="block text-xs font-semibold text-on-surface mb-1"
              >
                Client WhatsApp / Phone
              </label>
              <input
                id="walkin-phone"
                type="tel"
                required
                maxLength={16}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm tabular-nums text-on-surface"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="walkin-notes"
              className="block text-xs font-semibold text-on-surface mb-1"
            >
              Desk Note (Optional)
            </label>
            <input
              id="walkin-notes"
              type="text"
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Walk-in at reception / phone call confirmation"
              className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-error-container text-error text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-outline-variant/25">
            <div className="text-xs text-on-surface-variant inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <span>
                {selectedHour !== null
                  ? `Locking ${formatSlotRange(selectedHour, requiredSlots)} (${getChairLabel(
                      chairId
                    )})`
                  : 'Instant Confirmed lock · Pay at Studio'}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || selectedHour === null}
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 whitespace-nowrap"
            >
              {submitting ? (
                <>
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{isTa ? 'உறுதிப்படுத்துகிறது...' : 'Confirming Slot...'}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>{isTa ? 'நேரடி பதிவை உறுதி செய்' : 'Confirm Walk-In Slot'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
