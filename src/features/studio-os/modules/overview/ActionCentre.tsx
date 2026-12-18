import React from 'react';
import { AlertTriangle, Check, Clock, Eye, MessageCircle, RefreshCw, X } from 'lucide-react';
import {
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  WaitlistRequestRecord,
} from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, AdminEmptyState, AdminStatusBadge } from '../../components/ui';
import { getOverviewCopy } from './overviewI18n';
import type { ActionQueueItem } from './overviewMetrics';

interface ActionCentreProps {
  lang: PortalLanguage;
  items: ActionQueueItem[];
  busyBookingId: string | null;
  waitlistBusyId: string | null;
  onConfirmBooking: (booking: BookingRecord) => void;
  onRejectBooking: (booking: BookingRecord) => void;
  onViewBooking: (booking: BookingRecord) => void;
  onConvertWaitlist: (req: WaitlistRequestRecord) => void;
  onWaitlistContacted: (req: WaitlistRequestRecord) => void;
  onDismissWaitlist: (req: WaitlistRequestRecord) => void;
  onRetrySync: () => void;
}

export const ActionCentre: React.FC<ActionCentreProps> = ({
  lang,
  items,
  busyBookingId,
  waitlistBusyId,
  onConfirmBooking,
  onRejectBooking,
  onViewBooking,
  onConvertWaitlist,
  onWaitlistContacted,
  onDismissWaitlist,
  onRetrySync,
}) => {
  const copy = getOverviewCopy(lang);

  return (
    <AdminCard className="p-0 overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8E5] flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-[#172421]">
            {copy.actionCentre.title}
          </h3>
          <p className="text-xs text-[#64748B]">{copy.actionCentre.subtitle}</p>
        </div>
        <AdminStatusBadge
          tone={items.length > 0 ? 'warning' : 'success'}
          label={String(items.length)}
        />
      </div>

      {items.length === 0 ? (
        <div className="p-4 sm:p-5">
          <AdminEmptyState
            title={copy.actionCentre.emptyTitle}
            description={copy.actionCentre.emptyBody}
          />
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8E5]">
          {items.map((item) => {
            if (item.kind === 'sync_error') {
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FEF2F2]/60"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <AdminStatusBadge tone="error" label={copy.actionCentre.syncIssueBadge} />
                      <p className="text-sm font-medium text-[#172421] mt-1 break-words">
                        {item.message}
                      </p>
                    </div>
                  </div>
                  <AdminButton
                    variant="outline"
                    size="sm"
                    icon={<RefreshCw className="w-3.5 h-3.5" />}
                    onClick={onRetrySync}
                  >
                    {copy.actionCentre.retrySync}
                  </AdminButton>
                </div>
              );
            }

            if (item.kind === 'waitlist') {
              const req = item.waitlist;
              const isBusy = waitlistBusyId === req.id;
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AdminStatusBadge tone="info" label={copy.actionCentre.waitlistBadge} />
                      <span className="text-sm font-semibold text-[#172421]">
                        {req.customerName}
                      </span>
                      <span className="text-xs text-[#64748B]">
                        {getChairLabel(req.chairId, lang)}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      {req.serviceName} · {formatPrettyDate(req.date, lang)} · {req.priceLabel}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <AdminButton
                      variant="primary"
                      size="sm"
                      loading={isBusy}
                      onClick={() => onConvertWaitlist(req)}
                    >
                      {copy.actionCentre.convertSlot}
                    </AdminButton>
                    <AdminButton
                      variant="outline"
                      size="sm"
                      loading={isBusy}
                      onClick={() => onWaitlistContacted(req)}
                    >
                      {copy.actionCentre.markContacted}
                    </AdminButton>
                    <AdminButton
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onDismissWaitlist(req)}
                    >
                      {copy.actionCentre.dismiss}
                    </AdminButton>
                  </div>
                </div>
              );
            }

            const b = item.booking;
            const isBusy = busyBookingId === b.id;
            const isExpiring = item.kind === 'expiring_hold';
            const minsLeft =
              item.msRemaining !== null ? Math.max(1, Math.ceil(item.msRemaining / 60_000)) : null;
            const slotRange = formatSlotRange(b.hour, getBookingSlotCount(b));
            const waUrl = buildOwnerDecisionWhatsAppUrl('confirmed', b, lang);

            return (
              <div
                key={item.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#F6F7F5]/60 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminStatusBadge
                      tone={isExpiring ? 'error' : 'warning'}
                      label={
                        isExpiring
                          ? copy.actionCentre.expiringSoon
                          : copy.actionCentre.pendingApproval
                      }
                      icon={<Clock className="w-3 h-3" />}
                    />
                    <span className="text-sm font-semibold text-[#172421]">{b.customerName}</span>
                    <span className="text-xs font-mono text-[#64748B]">{b.referenceCode}</span>
                    {minsLeft !== null && (
                      <span className="text-xs font-semibold text-[#D97706] tabular-nums">
                        {copy.actionCentre.expiresIn(minsLeft)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#64748B] leading-snug">
                    <span className="font-medium text-[#172421]">{b.serviceName}</span> ·{' '}
                    {formatPrettyDate(b.date, lang)} · {slotRange} ·{' '}
                    {getChairLabel(b.chairId, lang)} · {b.priceLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <AdminButton
                    variant="primary"
                    size="sm"
                    loading={isBusy}
                    icon={<Check className="w-3.5 h-3.5" />}
                    onClick={() => onConfirmBooking(b)}
                  >
                    {copy.actionCentre.confirm}
                  </AdminButton>
                  <AdminButton
                    variant="danger"
                    size="sm"
                    disabled={isBusy}
                    icon={<X className="w-3.5 h-3.5" />}
                    onClick={() => onRejectBooking(b)}
                  >
                    {copy.actionCentre.reject}
                  </AdminButton>
                  <AdminButton
                    variant="outline"
                    size="sm"
                    icon={<Eye className="w-3.5 h-3.5" />}
                    onClick={() => onViewBooking(b)}
                  >
                    {copy.actionCentre.details}
                  </AdminButton>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{copy.actionCentre.whatsapp}</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminCard>
  );
};
