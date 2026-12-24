import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Play,
  ReceiptText,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { formatPaiseInr } from '../../../../lib/visitReceiptRules';
import {
  canIssueReceiptForVisit,
  confirmVisitPayment,
  fetchUnifiedVisits,
  isUnifiedVisitsEnabled,
  transitionVisitLifecycle,
  type UnifiedVisitRecord,
  type VisitLifecycleStatus,
  type VisitPaymentMethod,
} from '../../../../lib/unifiedVisitService';
import { getAdminCacheSessionEpoch } from '../../../../lib/adminCache';
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminErrorState,
  AdminSearchInput,
  AdminStatusBadge,
} from '../../components/ui';
import { getVisitsModuleCopy } from './visitsModuleI18n';

interface VisitsModuleProps {
  lang: PortalLanguage;
  reloadSignal: number;
  onMutated: () => void;
  onToast: (message: string) => void;
  onOpenPreviewDrawer?: () => void;
}

const LIFECYCLE_FILTERS: ReadonlyArray<'all' | VisitLifecycleStatus> = [
  'all',
  'registered',
  'in_service',
  'completed',
  'cancelled',
];

function lifecycleTone(status: VisitLifecycleStatus): 'neutral' | 'info' | 'success' | 'error' {
  if (status === 'completed') return 'success';
  if (status === 'in_service') return 'info';
  if (status === 'cancelled') return 'error';
  return 'neutral';
}

function paymentTone(status: UnifiedVisitRecord['paymentStatus']): 'warning' | 'success' | 'error' {
  if (status === 'paid') return 'success';
  if (status === 'voided') return 'error';
  return 'warning';
}

export const VisitsModule: React.FC<VisitsModuleProps> = ({
  lang,
  reloadSignal,
  onMutated,
  onToast,
  onOpenPreviewDrawer,
}) => {
  const copy = getVisitsModuleCopy(lang);
  const enabled = isUnifiedVisitsEnabled();

  const [visits, setVisits] = useState<UnifiedVisitRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');
  const [filter, setFilter] = useState<'all' | VisitLifecycleStatus>('all');
  const [search, setSearch] = useState<string>('');

  const [busyId, setBusyId] = useState<string | null>(null);
  const mutationLockRef = useRef<boolean>(false);

  const [checkoutTarget, setCheckoutTarget] = useState<UnifiedVisitRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<VisitPaymentMethod>('upi');
  const [attestChecked, setAttestChecked] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string>('');

  const [receiptModalVisit, setReceiptModalVisit] = useState<UnifiedVisitRecord | null>(null);

  const loadVisits = useCallback(async () => {
    if (!enabled) return;
    const epoch = getAdminCacheSessionEpoch();
    setLoading(true);
    setLoadError('');
    const res = await fetchUnifiedVisits({ sessionEpoch: epoch });
    if (epoch !== getAdminCacheSessionEpoch()) return;
    setLoading(false);
    if (!res.ok) {
      if (res.kind !== 'session_changed') {
        setLoadError(res.message);
      }
      return;
    }
    setVisits(res.data);
  }, [enabled]);

  useEffect(() => {
    void loadVisits();
  }, [loadVisits, reloadSignal]);

  const filteredVisits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visits.filter((v) => {
      if (filter !== 'all' && v.lifecycleStatus !== filter) return false;
      if (!q) return true;
      const itemText = v.items.map((i) => `${i.serviceNameEn} ${i.serviceNameTa ?? ''}`).join(' ');
      return `${v.customerPhone} ${v.source} ${itemText}`.toLowerCase().includes(q);
    });
  }, [visits, filter, search]);

  if (!enabled) {
    return (
      <AdminCard className="max-w-2xl p-5 sm:p-6 space-y-4">
        <AdminStatusBadge tone="gold" label={copy.disabledBadge} icon={<ShieldAlert className="w-3 h-3" />} />
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold text-[#172421]">{copy.disabledTitle}</h3>
          <p className="text-sm text-[#64748B] leading-relaxed">{copy.disabledBody}</p>
        </div>
        {onOpenPreviewDrawer && (
          <AdminButton
            variant="gold"
            onClick={onOpenPreviewDrawer}
            icon={<ReceiptText className="w-4 h-4" />}
          >
            {copy.openPreviewCta}
          </AdminButton>
        )}
      </AdminCard>
    );
  }

  const runLifecycle = async (
    visit: UnifiedVisitRecord,
    targetStatus: Exclude<VisitLifecycleStatus, 'registered'>
  ) => {
    if (mutationLockRef.current) return;
    mutationLockRef.current = true;
    setBusyId(visit.id);
    const epoch = getAdminCacheSessionEpoch();
    try {
      const res = await transitionVisitLifecycle({
        visitId: visit.id,
        targetStatus,
        sessionEpoch: epoch,
      });
      if (epoch !== getAdminCacheSessionEpoch()) return;
      if (!res.ok) {
        setLoadError(res.message);
        return;
      }
      onToast(
        targetStatus === 'in_service'
          ? copy.toasts.started
          : targetStatus === 'completed'
            ? copy.toasts.completed
            : copy.toasts.cancelled
      );
      await loadVisits();
      onMutated();
    } finally {
      mutationLockRef.current = false;
      setBusyId(null);
    }
  };

  const openCheckout = (visit: UnifiedVisitRecord) => {
    setCheckoutTarget(visit);
    setPaymentMethod(visit.financials.finalAmountPaise === 0 ? 'complimentary' : 'upi');
    setAttestChecked(false);
    setCheckoutError('');
  };

  const submitCheckout = async () => {
    if (!checkoutTarget || mutationLockRef.current) return;
    if (!attestChecked) {
      setCheckoutError(copy.errors.selectConfirm);
      return;
    }
    mutationLockRef.current = true;
    setBusyId(checkoutTarget.id);
    setCheckoutError('');
    const epoch = getAdminCacheSessionEpoch();
    try {
      const res = await confirmVisitPayment({
        visitId: checkoutTarget.id,
        paymentMethod,
        expectedFinalPaise: checkoutTarget.financials.finalAmountPaise,
        sessionEpoch: epoch,
      });
      if (epoch !== getAdminCacheSessionEpoch()) return;
      if (!res.ok) {
        setCheckoutError(res.message);
        return;
      }
      setCheckoutTarget(null);
      onToast(copy.toasts.paid);
      await loadVisits();
      onMutated();
    } finally {
      mutationLockRef.current = false;
      setBusyId(null);
    }
  };

  const receiptReason = (v: UnifiedVisitRecord) => {
    if (canIssueReceiptForVisit(v)) return copy.receiptReadyYes;
    if (v.lifecycleStatus === 'cancelled') return copy.receiptReadyNoCancelled;
    if (v.lifecycleStatus !== 'completed') return copy.receiptReadyNoIncomplete;
    if (v.paymentStatus !== 'paid') return copy.receiptReadyNoUnpaid;
    return copy.receiptReadyNoOfficial;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-[#172421]">{copy.title}</h3>
          <p className="text-xs sm:text-sm text-[#64748B]">{copy.subtitle}</p>
        </div>
        <AdminButton
          variant="outline"
          onClick={() => void loadVisits()}
          disabled={loading}
          icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
        >
          {copy.refresh}
        </AdminButton>
      </div>

      {loadError && (
        <AdminErrorState
          title={copy.errors.generic}
          message={loadError}
          onRetry={() => void loadVisits()}
          retryLabel={copy.retry}
        />
      )}

      <div className="space-y-3">
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={copy.searchPlaceholder}
          ariaLabel={copy.searchPlaceholder}
        />

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Visit status filter">
          {LIFECYCLE_FILTERS.map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(key)}
                className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                    : 'bg-white border-[#E2E8E5] text-[#172421] hover:bg-[#F6F7F5]'
                }`}
              >
                {copy.filters[key]}
              </button>
            );
          })}
        </div>
      </div>

      {loading && visits.length === 0 ? (
        <AdminCard className="p-6 text-sm text-[#64748B]">{copy.loading}</AdminCard>
      ) : filteredVisits.length === 0 ? (
        <AdminEmptyState title={copy.emptyTitle} description={copy.emptyBody} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {filteredVisits.map((visit) => {
            const isBusy = busyId === visit.id;
            const canStart = visit.lifecycleStatus === 'registered';
            const canComplete =
              visit.lifecycleStatus === 'registered' || visit.lifecycleStatus === 'in_service';
            const canCancel =
              (visit.lifecycleStatus === 'registered' || visit.lifecycleStatus === 'in_service') &&
              visit.paymentStatus !== 'paid';
            const canPay =
              visit.lifecycleStatus === 'completed' && visit.paymentStatus === 'unpaid';

            return (
              <AdminCard key={visit.id} className="p-4 space-y-3 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#172421] tabular-nums">
                      {visit.customerPhone}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {copy.sources[visit.source]}
                      {visit.resourceChair ? ` · ${copy.chair[visit.resourceChair]}` : ''} ·{' '}
                      {visit.totalDurationMinutes} {copy.durationUnit}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AdminStatusBadge
                      tone={lifecycleTone(visit.lifecycleStatus)}
                      label={copy.lifecycle[visit.lifecycleStatus]}
                    />
                    <AdminStatusBadge
                      tone={paymentTone(visit.paymentStatus)}
                      label={copy.payment[visit.paymentStatus]}
                    />
                  </div>
                </div>

                <div className="border-t border-b border-[#E2E8E5] py-2 space-y-1">
                  {visit.items.map((item) => (
                    <div
                      key={item.serviceId}
                      className="flex items-baseline justify-between gap-2 text-xs sm:text-sm"
                    >
                      <span className="text-[#172421] min-w-0 break-words">
                        {lang === 'ta' && item.serviceNameTa
                          ? item.serviceNameTa
                          : item.serviceNameEn}
                        {item.isStartingPrice && (
                          <span className="ml-1 text-[10px] text-[#664915] bg-[#FFF6E3] px-1.5 py-0.5 rounded">
                            {copy.startingPriceHint}
                          </span>
                        )}
                      </span>
                      <span className="font-semibold text-[#0B3D2E] tabular-nums whitespace-nowrap shrink-0">
                        {formatPaiseInr(item.unitPricePaise)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#64748B]">
                    {copy.finalAmount}
                    {visit.financials.discountPaise > 0
                      ? ` (${copy.discount}: ${formatPaiseInr(visit.financials.discountPaise)})`
                      : ''}
                  </span>
                  <span className="text-lg font-extrabold text-[#062619] tabular-nums">
                    {formatPaiseInr(visit.financials.finalAmountPaise)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {canStart && (
                    <AdminButton
                      variant="outline"
                      disabled={isBusy}
                      icon={<Play className="w-4 h-4" />}
                      onClick={() => void runLifecycle(visit, 'in_service')}
                    >
                      {copy.actions.start}
                    </AdminButton>
                  )}
                  {canComplete && (
                    <AdminButton
                      variant="primary"
                      disabled={isBusy}
                      icon={<CheckCircle2 className="w-4 h-4" />}
                      onClick={() => void runLifecycle(visit, 'completed')}
                    >
                      {copy.actions.complete}
                    </AdminButton>
                  )}
                  {canPay && (
                    <AdminButton
                      variant="gold"
                      disabled={isBusy}
                      icon={<CreditCard className="w-4 h-4" />}
                      onClick={() => openCheckout(visit)}
                    >
                      {copy.actions.pay}
                    </AdminButton>
                  )}
                  {canCancel && (
                    <AdminButton
                      variant="outline"
                      disabled={isBusy}
                      icon={<XCircle className="w-4 h-4" />}
                      onClick={() => void runLifecycle(visit, 'cancelled')}
                    >
                      {copy.actions.cancel}
                    </AdminButton>
                  )}
                  <AdminButton
                    variant="outline"
                    icon={<ReceiptText className="w-4 h-4" />}
                    onClick={() => setReceiptModalVisit(visit)}
                  >
                    {copy.actions.receiptCheck}
                  </AdminButton>
                </div>
              </AdminCard>
            );
          })}
        </div>
      )}

      {/* Checkout Modal (manual admin attestation only) */}
      {checkoutTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062619]/50 backdrop-blur-[1px] p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={copy.checkoutTitle}
          >
            <div className="studio-os-root w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-[#E2E8E5] shadow-2xl overflow-hidden">
              <div className="px-4 py-3.5 bg-[#062619] text-white border-b-2 border-[#C9A96E] flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">{copy.checkoutTitle}</h3>
                <button
                  type="button"
                  aria-label={copy.cancelCta}
                  onClick={() => setCheckoutTarget(null)}
                  className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-4">
                <p
                  role="note"
                  className="rounded-lg border border-[#E8D7AA] bg-[#FFF6E3] px-3 py-2 text-xs text-[#664915]"
                >
                  {copy.checkoutNotice}
                </p>

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">{copy.subtotal}</span>
                    <span className="tabular-nums font-medium">
                      {formatPaiseInr(checkoutTarget.financials.subtotalPaise)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">{copy.discount}</span>
                    <span className="tabular-nums font-medium">
                      {formatPaiseInr(checkoutTarget.financials.discountPaise)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E2E8E5] pt-2 text-base font-bold text-[#062619]">
                    <span>{copy.finalAmount}</span>
                    <span className="tabular-nums">
                      {formatPaiseInr(checkoutTarget.financials.finalAmountPaise)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#172421]">
                    {copy.paymentMethod}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(checkoutTarget.financials.finalAmountPaise === 0
                      ? (['complimentary'] as VisitPaymentMethod[])
                      : (['cash', 'upi', 'card'] as VisitPaymentMethod[])
                    ).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={paymentMethod === m}
                        onClick={() => setPaymentMethod(m)}
                        className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          paymentMethod === m
                            ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                            : 'bg-white border-[#E2E8E5] text-[#172421]'
                        }`}
                      >
                        {m === 'cash' && <Wallet className="w-4 h-4" />}
                        {m === 'upi' && <Smartphone className="w-4 h-4" />}
                        {m === 'card' && <CreditCard className="w-4 h-4" />}
                        {m === 'complimentary' && <Clock className="w-4 h-4" />}
                        <span>{copy.methods[m]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 min-h-[44px] text-xs sm:text-sm text-[#172421] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attestChecked}
                    onChange={(e) => {
                      setCheckoutError('');
                      setAttestChecked(e.target.checked);
                    }}
                    className="mt-0.5 w-5 h-5 accent-[#0B3D2E] shrink-0"
                  />
                  <span>
                    {checkoutTarget.financials.finalAmountPaise === 0
                      ? copy.confirmComplimentaryCheckbox
                      : copy.confirmCheckbox}
                  </span>
                </label>

                {checkoutError && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">
                    {checkoutError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                  <AdminButton variant="outline" onClick={() => setCheckoutTarget(null)}>
                    {copy.cancelCta}
                  </AdminButton>
                  <AdminButton
                    variant="gold"
                    disabled={busyId === checkoutTarget.id}
                    className="flex-1"
                    onClick={() => void submitCheckout()}
                  >
                    {copy.confirmPayCta}
                  </AdminButton>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Receipt Readiness Modal (never issues official receipt in DR-04) */}
      {receiptModalVisit &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#062619]/50 backdrop-blur-[1px] p-4"
            role="dialog"
            aria-modal="true"
            aria-label={copy.receiptReadyTitle}
          >
            <div className="studio-os-root w-full max-w-md bg-white rounded-2xl border border-[#E2E8E5] shadow-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#172421]">{copy.receiptReadyTitle}</h3>
                <AdminStatusBadge
                  tone={canIssueReceiptForVisit(receiptModalVisit) ? 'success' : 'gold'}
                  label={
                    canIssueReceiptForVisit(receiptModalVisit)
                      ? 'READY (DR-05+)'
                      : 'NOT READY'
                  }
                />
              </div>
              <p className="text-sm text-[#172421] leading-relaxed">
                {receiptReason(receiptModalVisit)}
              </p>
              <p className="text-xs text-[#64748B]">{copy.receiptReadyNoOfficial}</p>
              <AdminButton
                variant="outline"
                className="w-full"
                onClick={() => setReceiptModalVisit(null)}
              >
                {copy.cancelCta}
              </AdminButton>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
