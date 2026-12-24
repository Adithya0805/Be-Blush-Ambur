import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle2, CreditCard, RotateCcw, Search, Smartphone, Wallet, X } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import {
  buildDemoReceiptPreview,
  computeVisitTotalsPaise,
  createInitialVisitDraft,
  filterSyntheticServices,
  formatPaiseInr,
  lookupSyntheticCustomer,
  SYNTHETIC_DEMO_CUSTOMERS,
  validateVisitStep,
  VISIT_PAYMENT_METHOD_IDS,
  VISIT_SOURCE_IDS,
  type VisitDraftState,
  type VisitPaymentMethodId,
  type VisitSourceId,
  type VisitStepIndex,
  type VisitTimingId,
} from '../../../../lib/visitReceiptRules';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminSearchInput,
  AdminSelect,
  AdminStatusBadge,
} from '../../components/ui';
import { getVisitReceiptCopy } from './visitReceiptI18n';

interface NewVisitDrawerProps {
  open: boolean;
  lang: PortalLanguage;
  onChangeLang: (lang: PortalLanguage) => void;
  onClose: () => void;
}

const PAYMENT_ICONS: Record<VisitPaymentMethodId, React.ReactNode> = {
  cash: <Wallet className="w-4 h-4 shrink-0" />,
  upi: <Smartphone className="w-4 h-4 shrink-0" />,
  card: <CreditCard className="w-4 h-4 shrink-0" />,
};

export const NewVisitDrawer: React.FC<NewVisitDrawerProps> = ({
  open,
  lang,
  onChangeLang,
  onClose,
}) => {
  const copy = getVisitReceiptCopy(lang);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<VisitStepIndex>(0);
  const [draft, setDraft] = useState<VisitDraftState>(() => createInitialVisitDraft());
  const [errorKey, setErrorKey] = useState<ReturnType<typeof validateVisitStep>>(null);

  useFocusTrap(open, panelRef, onClose);

  const filteredServices = useMemo(
    () => filterSyntheticServices(draft.searchQuery),
    [draft.searchQuery]
  );
  const totals = useMemo(
    () => computeVisitTotalsPaise(draft.selectedServiceIds, draft.discountInput),
    [draft.selectedServiceIds, draft.discountInput]
  );
  const receiptPreview = useMemo(
    () => (step === 3 ? buildDemoReceiptPreview(draft) : null),
    [step, draft]
  );

  if (!open || typeof document === 'undefined') return null;

  const scrollBodyTop = () => {
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLookup = (rawOverride?: string) => {
    const raw = rawOverride ?? draft.phone;
    const result = lookupSyntheticCustomer(raw);
    if (!result.validPhone) {
      setDraft((prev) => ({
        ...prev,
        phone: result.normalizedPhone || raw,
        lookupStatus: '',
        lookupCustomerName: undefined,
        lookupVisitCount: undefined,
      }));
      setErrorKey('invalidPhone');
      return;
    }
    setErrorKey(null);
    if (result.customer) {
      setDraft((prev) => ({
        ...prev,
        phone: result.normalizedPhone,
        name: lang === 'ta' ? result.customer!.nameTa : result.customer!.nameEn,
        lookupStatus: 'known',
        lookupCustomerName: result.customer!.nameEn,
        lookupVisitCount: result.customer!.visitCount,
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        phone: result.normalizedPhone,
        lookupStatus: 'new',
        lookupCustomerName: undefined,
        lookupVisitCount: undefined,
      }));
    }
  };

  const toggleService = (serviceId: string) => {
    setErrorKey(null);
    setDraft((prev) => {
      const exists = prev.selectedServiceIds.includes(serviceId);
      const nextIds = exists
        ? prev.selectedServiceIds.filter((id) => id !== serviceId)
        : [...prev.selectedServiceIds, serviceId];
      return {
        ...prev,
        selectedServiceIds: nextIds,
        paymentConfirmed: false,
      };
    });
  };

  const handleAdvance = () => {
    if (step === 3) {
      setDraft(createInitialVisitDraft());
      setStep(0);
      setErrorKey(null);
      scrollBodyTop();
      return;
    }
    const err = validateVisitStep(step, draft);
    if (err) {
      setErrorKey(err);
      return;
    }
    setErrorKey(null);
    setStep((prev) => Math.min(3, prev + 1) as VisitStepIndex);
    scrollBodyTop();
  };

  const handleBack = () => {
    setErrorKey(null);
    setStep((prev) => Math.max(0, prev - 1) as VisitStepIndex);
    scrollBodyTop();
  };

  const receiptRow = (label: string, value: string, strong = false, nowrapValue = false) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2 border-b border-[#E2E8E5] text-sm">
      <span className="text-[#536575] whitespace-nowrap">{label}</span>
      <span
        className={`text-right tabular-nums min-w-0 break-words ${
          nowrapValue ? 'whitespace-nowrap shrink-0' : ''
        } ${strong ? 'font-bold text-[#062619]' : 'font-semibold text-[#172421]'}`}
      >
        {value}
      </span>
    </div>
  );

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#062619]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="studio-os-root relative z-10 w-full sm:max-w-lg h-full bg-[#F6F7F5] border-l border-[#E2E8E5] flex flex-col shadow-2xl focus:outline-none overflow-hidden"
      >
        {/* Emerald Executive Header */}
        <header className="px-3.5 sm:px-5 py-3.5 bg-[#062619] text-white border-b-2 border-[#C9A96E] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#E1CB9B] uppercase">
              BE BLUSH · STUDIO OS
            </p>
            <h2 className="text-base sm:text-lg font-semibold leading-snug break-words">
              {copy.title}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeLang(lang === 'en' ? 'ta' : 'en')}
              aria-label={lang === 'en' ? 'Switch to Tamil' : 'Switch to English'}
              className="min-h-[44px] px-2.5 rounded-lg border border-[#C9A96E]/80 bg-transparent hover:bg-white/10 text-xs font-semibold text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
            >
              {copy.switchLang}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="min-w-[44px] min-h-[44px] rounded-lg text-white/80 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div
          ref={bodyRef}
          className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-4 min-w-0"
        >
          {/* Explicit Prototype Isolation Notice */}
          <div
            role="note"
            className="rounded-xl border border-[#E8D7AA] bg-[#FFF6E3] px-3 py-2.5 text-xs text-[#664915] leading-relaxed flex flex-col items-start gap-1.5"
          >
            <AdminStatusBadge tone="gold" label={copy.previewBadge} />
            <span className="w-full break-words">{copy.notice}</span>
          </div>

          {/* 4-Step Progress Bar */}
          <nav aria-label="Visit progress" className="grid grid-cols-4 gap-1 sm:gap-1.5">
            {copy.steps.map((label, idx) => {
              const active = idx === step;
              const done = idx < step;
              return (
                <div
                  key={label}
                  aria-current={active ? 'step' : undefined}
                  className={`border-t-[3px] pt-2 text-center min-w-0 ${
                    active
                      ? 'border-[#C9A96E] text-[#062619] font-bold'
                      : done
                        ? 'border-[#0B3D2E] text-[#0B3D2E] font-semibold'
                        : 'border-[#E2E8E5] text-[#64748B]'
                  }`}
                >
                  <span className="block text-[10px] sm:text-[11px] leading-tight break-words">
                    {idx + 1}. {label}
                  </span>
                </div>
              );
            })}
          </nav>

          {/* Form Steps */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAdvance();
            }}
            noValidate
            className="space-y-4"
          >
            {step === 0 && (
              <AdminCard className="p-3.5 sm:p-5 space-y-3.5">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#172421]">{copy.steps[0]}</h3>
                  <p className="text-xs text-[#64748B]">{copy.subtitle}</p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                  <div className="flex-1 min-w-0">
                    <AdminInput
                      id="dr02-mobile"
                      label={copy.mobile}
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      placeholder={copy.mobilePlaceholder}
                      value={draft.phone}
                      onChange={(e) => {
                        setErrorKey(null);
                        setDraft((prev) => ({
                          ...prev,
                          phone: e.target.value,
                          lookupStatus: '',
                        }));
                      }}
                    />
                  </div>
                  <AdminButton
                    variant="outline"
                    icon={<Search className="w-4 h-4" />}
                    onClick={() => handleLookup()}
                    className="sm:w-auto w-full shrink-0"
                  >
                    {copy.lookup}
                  </AdminButton>
                </div>

                {/* One-tap synthetic sample lookup chips */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                  <span>{copy.sampleHint}</span>
                  {SYNTHETIC_DEMO_CUSTOMERS.map((cust) => (
                    <button
                      key={cust.phone}
                      type="button"
                      onClick={() => handleLookup(cust.phone)}
                      className="min-h-[44px] px-3 rounded-md border border-[#E2E8E5] bg-white hover:bg-[#F2F7F4] text-[#0B3D2E] font-semibold tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E]"
                    >
                      {cust.phone}
                    </button>
                  ))}
                </div>

                {draft.lookupStatus && (
                  <p
                    role="status"
                    className={`text-xs font-medium rounded-lg px-3 py-2 border ${
                      draft.lookupStatus === 'known'
                        ? 'bg-[#EDF6EF] border-[#BBF7D0] text-[#12603B]'
                        : 'bg-[#F6F7F5] border-[#E2E8E5] text-[#172421]'
                    }`}
                  >
                    {draft.lookupStatus === 'known'
                      ? copy.knownFound(draft.lookupVisitCount ?? 1)
                      : copy.newCustomer}
                  </p>
                )}

                <AdminInput
                  id="dr02-name"
                  label={copy.name}
                  autoComplete="off"
                  placeholder={copy.namePlaceholder}
                  value={draft.name}
                  onChange={(e) => {
                    setErrorKey(null);
                    setDraft((prev) => ({ ...prev, name: e.target.value }));
                  }}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <AdminSelect
                    id="dr02-source"
                    label={copy.source}
                    value={draft.source}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        source: e.target.value as VisitSourceId,
                      }))
                    }
                  >
                    {VISIT_SOURCE_IDS.map((src) => (
                      <option key={src} value={src}>
                        {copy.sources[src]}
                      </option>
                    ))}
                  </AdminSelect>

                  <AdminSelect
                    id="dr02-timing"
                    label={copy.timing}
                    value={draft.timing}
                    onChange={(e) => {
                      setErrorKey(null);
                      setDraft((prev) => ({
                        ...prev,
                        timing: e.target.value as VisitTimingId,
                      }));
                    }}
                  >
                    <option value="now">{copy.timings.now}</option>
                    <option value="scheduled">{copy.timings.scheduled}</option>
                  </AdminSelect>
                </div>

                {draft.timing === 'scheduled' && (
                  <AdminInput
                    id="dr02-date"
                    label={copy.date}
                    type="date"
                    value={draft.scheduledDate}
                    onChange={(e) => {
                      setErrorKey(null);
                      setDraft((prev) => ({ ...prev, scheduledDate: e.target.value }));
                    }}
                  />
                )}
              </AdminCard>
            )}

            {step === 1 && (
              <AdminCard className="p-3.5 sm:p-5 space-y-3">
                <h3 className="text-base font-semibold text-[#172421]">{copy.serviceTitle}</h3>
                <AdminSearchInput
                  value={draft.searchQuery}
                  onChange={(val) => setDraft((prev) => ({ ...prev, searchQuery: val }))}
                  placeholder={copy.searchPlaceholder}
                  ariaLabel={copy.searchPlaceholder}
                />

                <div className="space-y-2">
                  {filteredServices.map((svc) => {
                    const selected = draft.selectedServiceIds.includes(svc.id);
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleService(svc.id)}
                        className={`w-full min-h-[62px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E] ${
                          selected
                            ? 'border-2 border-[#0B3D2E] bg-[#EEF6F0]'
                            : 'border-[#E2E8E5] bg-white hover:bg-[#F6F7F5]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#172421] break-words">
                            {lang === 'ta' ? svc.ta : svc.en}
                          </p>
                          <p className="text-xs text-[#64748B] mt-0.5 break-words">
                            {lang === 'ta' ? svc.categoryTa : svc.categoryEn} · {svc.minutes}{' '}
                            {copy.mins}
                          </p>
                        </div>
                        <span className="shrink-0 inline-flex items-center gap-1 text-sm font-bold text-[#0B3D2E] tabular-nums whitespace-nowrap">
                          {selected ? (
                            <Check className="w-4 h-4 shrink-0" />
                          ) : (
                            <span aria-hidden="true">+</span>
                          )}
                          {formatPaiseInr(svc.pricePaise)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p role="status" className="text-xs text-[#64748B] pt-1">
                  {filteredServices.length === 0
                    ? copy.noResults
                    : copy.selectedCount(draft.selectedServiceIds.length, totals.totalMinutes)}
                </p>
              </AdminCard>
            )}

            {step === 2 && (
              <AdminCard className="p-3.5 sm:p-5 space-y-4">
                <h3 className="text-base font-semibold text-[#172421]">{copy.paymentTitle}</h3>

                <div>
                  {filterSyntheticServices('')
                    .filter((svc) => draft.selectedServiceIds.includes(svc.id))
                    .map((svc) => (
                      <div key={svc.id}>
                        {receiptRow(
                          lang === 'ta' ? svc.ta : svc.en,
                          formatPaiseInr(svc.pricePaise),
                          false,
                          true
                        )}
                      </div>
                    ))}
                  {receiptRow(copy.subtotal, formatPaiseInr(totals.subtotalPaise), true, true)}
                </div>

                <AdminInput
                  id="dr02-discount"
                  label={copy.discount}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={draft.discountInput}
                  hint={copy.discountHint}
                  error={
                    draft.discountInput.trim() !== '' && !totals.discountValid
                      ? copy.errors.invalidDiscount
                      : undefined
                  }
                  onChange={(e) => {
                    setErrorKey(null);
                    setDraft((prev) => ({
                      ...prev,
                      discountInput: e.target.value,
                      paymentConfirmed: false,
                    }));
                  }}
                />

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#172421]">{copy.method}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {VISIT_PAYMENT_METHOD_IDS.map((method) => {
                      const active = draft.paymentMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, paymentMethod: method }))
                          }
                          className={`min-h-[46px] px-2 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E] ${
                            active
                              ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                              : 'bg-white border-[#E2E8E5] text-[#172421] hover:bg-[#F6F7F5]'
                          }`}
                        >
                          {PAYMENT_ICONS[method]}
                          <span className="break-words">{copy.methods[method]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 min-h-[44px] pt-1 text-xs sm:text-sm text-[#172421] cursor-pointer">
                  <input
                    id="dr02-confirm-paid"
                    type="checkbox"
                    checked={draft.paymentConfirmed}
                    onChange={(e) => {
                      setErrorKey(null);
                      setDraft((prev) => ({ ...prev, paymentConfirmed: e.target.checked }));
                    }}
                    className="mt-0.5 w-5 h-5 accent-[#0B3D2E] shrink-0"
                  />
                  <span className="leading-snug">{copy.confirmPayment}</span>
                </label>
              </AdminCard>
            )}

            {step === 3 && receiptPreview && (
              <div className="space-y-3">
                <article className="bg-white rounded-xl border border-[#C9A96E] overflow-hidden shadow-md">
                  <div className="bg-[#062619] text-white text-center px-4 py-6 border-b-4 border-[#C9A96E] space-y-1">
                    <p className="text-xl sm:text-2xl font-bold tracking-[0.14em]">BE BLUSH</p>
                    <p className="text-[11px] tracking-[0.12em] text-white/85">
                      {copy.receiptSubBrand}
                    </p>
                    <p className="text-xs font-semibold text-[#E1CB9B] pt-1">
                      {copy.receiptBanner}
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                      <span className="text-xs font-mono text-[#64748B]">
                        {copy.receiptNoLabel}: {receiptPreview.receiptNumber}
                      </span>
                      <AdminStatusBadge tone="gold" label={copy.previewBadge} />
                    </div>

                    {receiptRow(copy.customerLabel, receiptPreview.customerName)}
                    {receiptRow(copy.mobile, receiptPreview.customerPhone)}
                    {receiptRow(copy.source, copy.sources[receiptPreview.source])}
                    {receiptPreview.timing === 'scheduled' &&
                      receiptPreview.scheduledDate &&
                      receiptRow(copy.date, receiptPreview.scheduledDate)}
                    {receiptRow(copy.durationLabel, `${receiptPreview.totalMinutes} ${copy.mins}`)}

                    <div className="pt-2">
                      {receiptPreview.services.map((svc) => (
                        <div key={svc.id}>
                          {receiptRow(
                            lang === 'ta' ? svc.ta : svc.en,
                            formatPaiseInr(svc.pricePaise),
                            false,
                            true
                          )}
                        </div>
                      ))}
                    </div>

                    {receiptRow(copy.subtotal, formatPaiseInr(receiptPreview.subtotalPaise), false, true)}
                    {receiptRow(copy.discount, formatPaiseInr(receiptPreview.discountPaise), false, true)}
                    {receiptRow(copy.method, copy.methods[receiptPreview.paymentMethod], false, true)}

                    <div className="flex items-baseline justify-between gap-3 pt-3">
                      <span className="text-sm font-bold text-[#172421]">{copy.total}</span>
                      <span className="text-2xl font-extrabold text-[#062619] tabular-nums">
                        {formatPaiseInr(receiptPreview.totalPaise)}
                      </span>
                    </div>

                    <div className="mt-3 rounded-lg bg-[#EDF6EF] border border-[#BBF7D0] px-3 py-2.5 text-center text-xs font-bold text-[#12603B] flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{copy.paidDemo}</span>
                    </div>

                    <p className="text-xs text-[#64748B] text-center pt-2">{copy.thanks}</p>
                  </div>
                </article>

                <p
                  role="note"
                  className="rounded-xl border border-[#E8D7AA] bg-[#FFF6E3] px-3 py-2.5 text-xs text-[#664915] leading-relaxed"
                >
                  <strong className="block mb-0.5">{copy.notOfficialNotice}</strong>
                  <span>{copy.deliveryNote}</span>
                </p>
              </div>
            )}

            {errorKey &&
              !(
                step === 2 &&
                errorKey === 'invalidDiscount' &&
                draft.discountInput.trim() !== '' &&
                !totals.discountValid
              ) && (
                <p role="alert" className="text-xs sm:text-sm font-medium text-[#A51B1B] px-1">
                  {copy.errors[errorKey]}
                </p>
              )}
          </form>
        </div>

        {/* Sticky Mobile Action Footer */}
        <footer className="px-3 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E2E8E5] shrink-0">
          <div className="flex items-center gap-2 sm:gap-3">
            {step > 0 && step < 3 && (
              <AdminButton
                variant="outline"
                onClick={handleBack}
                className="min-h-[48px] shrink-0"
              >
                {copy.back}
              </AdminButton>
            )}

            {(step === 1 || step === 2) && (
              <div className="min-w-0 shrink-0">
                <p className="text-[10px] font-medium text-[#64748B] leading-none">{copy.total}</p>
                <p
                  data-testid="dr02-live-total"
                  className="text-base sm:text-lg font-extrabold text-[#062619] tabular-nums leading-tight mt-0.5"
                >
                  {formatPaiseInr(step === 1 ? totals.subtotalPaise : totals.totalPaise)}
                </p>
              </div>
            )}

            <AdminButton
              variant={step === 3 ? 'gold' : 'primary'}
              onClick={handleAdvance}
              icon={step === 3 ? <RotateCcw className="w-4 h-4 shrink-0" /> : undefined}
              className="min-h-[48px] flex-1 min-w-0"
            >
              <span className="truncate">
                {step === 3 ? copy.restart : step === 2 ? copy.previewCta : copy.next}
              </span>
            </AdminButton>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
};
