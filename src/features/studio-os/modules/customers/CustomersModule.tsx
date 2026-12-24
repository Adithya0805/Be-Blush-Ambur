import React, { useState } from 'react';
import type { BookingRecord, ChairId } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import type { DataFreshnessState } from '../../types';
import { AppointmentDetailDrawer } from '../appointments/AppointmentDetailDrawer';
import { CustomerDeleteDialog } from './CustomerDeleteDialog';
import { CustomerFilterBar } from './CustomerFilterBar';
import { CustomerHeader } from './CustomerHeader';
import { CustomerMetrics } from './CustomerMetrics';
import { CustomerMobileCard } from './CustomerMobileCard';
import { CustomerPagination } from './CustomerPagination';
import { CustomerProfileDrawer } from './CustomerProfileDrawer';
import { CustomerProfileForm } from './CustomerProfileForm';
import { CustomerTable } from './CustomerTable';
import { useCustomers } from './useCustomers';

interface CustomersModuleProps {
  lang: PortalLanguage;
  todayStr: string;
  nowMs: number;
  refreshNonce: number;
  studioName: string;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  busyBookingId: string | null;
  onBookCustomer: (name: string, phone: string, chairId: ChairId) => void;
  onConfirmBooking: (b: BookingRecord) => void;
  onRequestRejectBooking: (b: BookingRecord) => void;
  onCompleteBooking: (b: BookingRecord) => void;
  onRequestCancelBooking: (b: BookingRecord) => void;
  onMutated: () => void;
  onToast: (msg: string) => void;
}

export const CustomersModule: React.FC<CustomersModuleProps> = ({
  lang,
  todayStr,
  nowMs,
  refreshNonce,
  studioName,
  freshnessState,
  lastSyncedAtMs,
  busyBookingId,
  onBookCustomer,
  onConfirmBooking,
  onRequestRejectBooking,
  onCompleteBooking,
  onRequestCancelBooking,
  onMutated,
  onToast,
}) => {
  const crm = useCustomers({ todayStr, refreshNonce, onMutated });
  const [formState, setFormState] = useState<{ open: boolean; mode: 'create' | 'edit' }>({
    open: false,
    mode: 'create',
  });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  const selectedBooking = selectedBookingId
    ? crm.bookings.find((b) => b.id === selectedBookingId) ?? null
    : null;

  const effectiveFreshness: DataFreshnessState = crm.error
    ? 'error'
    : !crm.hasLoaded
    ? 'refreshing'
    : crm.fromCache
    ? 'cached'
    : freshnessState;

  return (
    <div className="space-y-4">
      <CustomerHeader
        lang={lang}
        freshnessState={effectiveFreshness}
        lastSyncedAtMs={lastSyncedAtMs}
        onRefresh={crm.refresh}
        onAddCustomer={() => setFormState({ open: true, mode: 'create' })}
      />

      <CustomerMetrics
        lang={lang}
        metrics={crm.metrics}
        lookbackDays={crm.lookbackDays}
        loading={crm.loading}
        hasError={Boolean(crm.error)}
      />

      <CustomerFilterBar
        lang={lang}
        searchInput={crm.searchInput}
        segment={crm.segment}
        onChangeSearch={crm.setSearchInput}
        onChangeSegment={crm.setSegment}
      />

      {/* Desktop Customer Table */}
      <div className="hidden md:block">
        <CustomerTable
          lang={lang}
          rows={crm.visibleRows}
          loading={crm.loading}
          error={crm.error}
          onRetry={crm.refresh}
          onViewProfile={(row) => crm.setSelectedPhone(row.phoneDigits)}
          onRebook={(row) => onBookCustomer(row.name, row.phoneDigits, row.preferredChair)}
        />
      </div>

      {/* Mobile Customer Cards */}
      <div className="md:hidden space-y-3">
        {crm.visibleRows.length === 0 ? (
          <CustomerTable
            lang={lang}
            rows={crm.visibleRows}
            loading={crm.loading}
            error={crm.error}
            onRetry={crm.refresh}
            onViewProfile={(row) => crm.setSelectedPhone(row.phoneDigits)}
            onRebook={(row) => onBookCustomer(row.name, row.phoneDigits, row.preferredChair)}
          />
        ) : (
          crm.visibleRows.map((row) => (
            <CustomerMobileCard
              key={row.id}
              lang={lang}
              row={row}
              onViewProfile={(r) => crm.setSelectedPhone(r.phoneDigits)}
              onRebook={(r) => onBookCustomer(r.name, r.phoneDigits, r.preferredChair)}
            />
          ))
        )}
      </div>

      <CustomerPagination
        lang={lang}
        page={crm.page}
        pageSize={crm.pageSize}
        totalCount={crm.totalSavedCount}
        rowCount={crm.visibleRows.length}
        hasMore={crm.hasMore}
        onPageChange={crm.setPage}
      />

      <CustomerProfileDrawer
        open={Boolean(crm.selectedPhone)}
        lang={lang}
        studioName={studioName}
        customer={crm.selectedCustomer}
        allBookings={crm.bookings}
        onClose={() => crm.setSelectedPhone(null)}
        onEdit={() => setFormState({ open: true, mode: 'edit' })}
        onDelete={() => setDeleteOpen(true)}
        onRebook={(c) => onBookCustomer(c.name, c.phoneDigits, c.preferredChair)}
        onViewAppointment={(b) => setSelectedBookingId(b.id)}
      />

      <CustomerProfileForm
        open={formState.open}
        mode={formState.mode}
        lang={lang}
        initialCustomer={crm.selectedCustomer}
        onClose={() => setFormState((s) => ({ ...s, open: false }))}
        onCreate={async (input) => {
          const created = await crm.createCustomer(input);
          onToast(lang === 'ta' ? 'வாடிக்கையாளர் சேர்க்கப்பட்டார்' : `Created ${created.name}`);
          return created;
        }}
        onUpdate={async (key, input) => {
          const updated = await crm.updateCustomer(key, input);
          onToast(lang === 'ta' ? 'சுயவிவரம் சேமிக்கப்பட்டது' : `Updated ${updated.name}`);
          return updated;
        }}
        onOpenExisting={(phoneDigits) => crm.setSelectedPhone(phoneDigits)}
      />

      <CustomerDeleteDialog
        open={deleteOpen}
        lang={lang}
        customer={crm.selectedCustomer}
        onClose={() => setDeleteOpen(false)}
        onConfirmDelete={async (key) => {
          await crm.deleteCustomer(key);
          onToast(lang === 'ta' ? 'வாடிக்கையாளர் நீக்கப்பட்டார்' : 'Customer profile removed');
        }}
      />

      <AppointmentDetailDrawer
        open={Boolean(selectedBookingId)}
        lang={lang}
        booking={selectedBooking}
        todayStr={todayStr}
        nowMs={nowMs}
        busyBookingId={busyBookingId}
        onClose={() => setSelectedBookingId(null)}
        onConfirm={onConfirmBooking}
        onReject={onRequestRejectBooking}
        onComplete={onCompleteBooking}
        onCancel={onRequestCancelBooking}
        onReschedule={() => {}}
        onRebook={(b) => onBookCustomer(b.customerName, b.customerPhone, b.chairId)}
      />
    </div>
  );
};
