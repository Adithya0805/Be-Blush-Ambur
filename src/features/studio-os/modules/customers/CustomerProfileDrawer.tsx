import React, { useMemo } from 'react';
import {
  CalendarPlus,
  Edit3,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import {
  BookingRecord,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
} from '../../../../lib/bookingService';
import { normalizeCustomerPhoneKey } from '../../../../lib/customerDirectoryRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDrawer, AdminStatusBadge } from '../../components/ui';
import { buildProfileWhatsAppUrl, CustomerCrmRow } from './customerRules';
import { getCustomersCopy } from './customersI18n';

interface CustomerProfileDrawerProps {
  open: boolean;
  lang: PortalLanguage;
  studioName: string;
  customer: CustomerCrmRow | null;
  allBookings: BookingRecord[];
  onClose: () => void;
  onEdit: (customer: CustomerCrmRow) => void;
  onDelete: (customer: CustomerCrmRow) => void;
  onRebook: (customer: CustomerCrmRow) => void;
  onViewAppointment: (booking: BookingRecord) => void;
}

export const CustomerProfileDrawer: React.FC<CustomerProfileDrawerProps> = ({
  open,
  lang,
  studioName,
  customer,
  allBookings,
  onClose,
  onEdit,
  onDelete,
  onRebook,
  onViewAppointment,
}) => {
  const copy = getCustomersCopy(lang);

  const visitHistory = useMemo(() => {
    if (!customer) return [];
    const target10 = customer.phoneDigits.slice(-10);
    return allBookings
      .filter((b) => normalizeCustomerPhoneKey(b.customerPhone).slice(-10) === target10)
      .slice()
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.hour - a.hour;
      });
  }, [customer, allBookings]);

  const completedServices = useMemo(
    () => visitHistory.filter((b) => b.status === 'completed'),
    [visitHistory]
  );

  if (!customer) {
    return (
      <AdminDrawer
        open={open}
        title={copy.profile.title}
        closeLabel={copy.profile.close}
        onClose={onClose}
      >
        {null}
      </AdminDrawer>
    );
  }

  const phoneDigits = customer.phoneDigits.replace(/\D/g, '').slice(-10);
  const waUrl = buildProfileWhatsAppUrl(customer, studioName, lang);

  return (
    <AdminDrawer
      open={open}
      title={customer.name}
      subtitle={customer.phoneDisplay}
      closeLabel={copy.profile.close}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <AdminButton
              variant="primary"
              size="sm"
              icon={<CalendarPlus className="w-3.5 h-3.5" />}
              onClick={() => {
                onClose();
                onRebook(customer);
              }}
            >
              {copy.profile.newBooking}
            </AdminButton>
            <AdminButton
              variant="outline"
              size="sm"
              icon={<Edit3 className="w-3.5 h-3.5" />}
              onClick={() => onEdit(customer)}
            >
              {copy.profile.editProfile}
            </AdminButton>
          </div>
          <AdminButton
            variant="danger"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => onDelete(customer)}
          >
            {copy.profile.deleteProfile}
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Quick Contact + Identity Badges */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {customer.vip && (
              <AdminStatusBadge
                tone="gold"
                label={copy.classifications.vip}
                icon={<Star className="w-3 h-3" />}
              />
            )}
            <AdminStatusBadge
              tone="neutral"
              label={getChairLabel(customer.preferredChair, lang)}
            />
            {customer.tags.map((tag) => (
              <AdminStatusBadge key={tag} tone="info" label={tag} />
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`tel:+91${phoneDigits}`}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#172421] inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{copy.profile.call}</span>
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{copy.profile.sendWhatsApp}</span>
            </a>
          </div>
        </div>

        {/* Appointment Overview */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-[#F6F7F5] border border-[#E2E8E5]">
            <p className="text-[11px] text-[#64748B]">{copy.profile.completedCount}</p>
            <p className="text-lg font-semibold text-[#172421] tabular-nums">
              {customer.completedVisitsInPeriod}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#F6F7F5] border border-[#E2E8E5]">
            <p className="text-[11px] text-[#64748B]">{copy.profile.estCompletedValue}</p>
            <p className="text-lg font-semibold text-[#0B3D2E] tabular-nums">
              ₹{customer.estimatedCompletedValueInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#F6F7F5] border border-[#E2E8E5]">
            <p className="text-[11px] text-[#64748B]">{copy.profile.lastVisit}</p>
            <p className="text-xs font-semibold text-[#172421] mt-0.5">
              {customer.lastCompletedDate
                ? formatPrettyDate(customer.lastCompletedDate, lang)
                : copy.table.noVisitYet}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#F6F7F5] border border-[#E2E8E5]">
            <p className="text-[11px] text-[#64748B]">{copy.profile.upcomingCount}</p>
            <p className="text-lg font-semibold text-[#2563EB] tabular-nums">
              {customer.upcomingConfirmedCount}
            </p>
          </div>
        </div>

        {/* Retention Follow-Up Card (Deterministic & Manual Only) */}
        {customer.followUpEligible && (
          <section className="p-3.5 rounded-xl border border-[#FDE68A] bg-[#FEF3C7]/60 space-y-2">
            <p className="text-xs font-bold text-[#92400E]">{copy.profile.followUpTitle}</p>
            <p className="text-xs text-[#92400E]">{customer.followUpReason}</p>
            <p className="text-[11px] text-[#78350F]">{copy.profile.followUpNotice}</p>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B3D2E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{copy.profile.sendWhatsApp}</span>
            </a>
          </section>
        )}

        {/* Beauty Passport Foundation (Strictly Existing Operational Data) */}
        <section className="p-3.5 rounded-xl border border-[#E2E8E5] bg-[#FAFBF9] space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#C9A96E]" />
            <h3 className="text-sm font-semibold text-[#172421]">
              {copy.profile.beautyPassport}
            </h3>
          </div>
          <p className="text-[11px] text-[#64748B] leading-relaxed">
            {copy.profile.beautyPassportHint}
          </p>
          <div className="text-xs space-y-1">
            <p>
              <span className="text-[#64748B]">{copy.table.preferred}:</span>{' '}
              <span className="font-medium text-[#172421]">
                {getChairLabel(customer.preferredChair, lang)}
              </span>
            </p>
            <p>
              <span className="text-[#64748B]">{copy.profile.notes}:</span>{' '}
              <span className="text-[#172421]">{customer.notes || copy.profile.noNotes}</span>
            </p>
            {completedServices.length > 0 && (
              <p>
                <span className="text-[#64748B]">{copy.profile.visitHistory}:</span>{' '}
                <span className="font-medium text-[#172421]">
                  {Array.from(new Set(completedServices.map((s) => s.serviceName)))
                    .slice(0, 5)
                    .join(', ')}
                </span>
              </p>
            )}
          </div>
        </section>

        {/* Chronological Visit History */}
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-[#172421]">{copy.profile.visitHistory}</h3>
          {visitHistory.length === 0 ? (
            <p className="text-xs text-[#64748B]">{copy.profile.noHistory}</p>
          ) : (
            <div className="divide-y divide-[#E2E8E5] rounded-xl border border-[#E2E8E5] overflow-hidden">
              {visitHistory.slice(0, 15).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onViewAppointment(b)}
                  className="w-full p-3 text-left flex items-center justify-between gap-2 hover:bg-[#F6F7F5] cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#172421] truncate">
                      {b.serviceName}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {formatPrettyDate(b.date, lang)} ·{' '}
                      {formatSlotRange(b.hour, getBookingSlotCount(b))} · {b.referenceCode}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <AdminStatusBadge
                      tone={
                        b.status === 'completed'
                          ? 'success'
                          : b.status === 'confirmed'
                          ? 'info'
                          : b.status === 'held'
                          ? 'warning'
                          : 'error'
                      }
                      label={b.status}
                    />
                    <p className="text-[11px] font-semibold text-[#0B3D2E]">{b.priceLabel}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminDrawer>
  );
};
