import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Crown,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  BookingRecord,
  ChairId,
  fetchAdminBookingsByDateRange,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
} from '../../lib/bookingService';
import { getMonthRange } from '../../lib/calendarHelpers';
import {
  aggregateCustomersFromBookings,
  buildCustomerFollowUpWhatsAppUrl,
  CUSTOMER_SUGGESTED_TAGS,
  CustomerDirectoryEntry,
  CustomerProfileRecord,
  deleteAdminCustomerProfile,
  fetchAdminCustomerProfiles,
  saveAdminCustomerProfile,
  shiftLocalDateStr,
} from '../../lib/customerService';
import { toTelHref } from '../../lib/studioSettingsRules';
import { ConfirmActionModal } from './ConfirmActionModal';
import { getAdminCopy } from './adminI18n';

interface AdminCustomersTabProps {
  lang: PortalLanguage;
  todayStr: string;
  reloadSignal: number;
  studioName?: string;
  onToast: (msg: string) => void;
  onBookCustomer: (customerName: string, customerPhone: string, chairId: ChairId) => void;
}

type RangePreset = '30d' | 'month' | '90d' | 'custom';
type CustomerFilter = 'all' | 'vip' | 'repeat' | 'bridal' | 'notes';

function getPresetBounds(
  preset: Exclude<RangePreset, 'custom'>,
  todayStr: string
): { startDate: string; endDate: string } {
  if (preset === 'month') {
    const [y, m] = todayStr.split('-').map(Number);
    if (y && m) {
      const mr = getMonthRange(y, m - 1);
      return { startDate: mr.startDate, endDate: mr.endDate };
    }
  }
  if (preset === '90d') {
    return {
      startDate: shiftLocalDateStr(todayStr, -90),
      endDate: shiftLocalDateStr(todayStr, 90),
    };
  }
  return {
    startDate: shiftLocalDateStr(todayStr, -30),
    endDate: shiftLocalDateStr(todayStr, 60),
  };
}

function bookingStatusPillClass(status: BookingRecord['status']): string {
  if (status === 'completed') return 'bg-primary-fixed/60 text-primary';
  if (status === 'confirmed') return 'bg-secondary-container text-secondary';
  if (status === 'held') return 'bg-[#f7eccd] text-[#7d5f1c]';
  return 'bg-error-container/70 text-error';
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  lang,
  todayStr,
  reloadSignal,
  studioName,
  onToast,
  onBookCustomer,
}) => {
  const t = getAdminCopy(lang);
  const initialBounds = getPresetBounds('30d', todayStr);

  const [preset, setPreset] = useState<RangePreset>('30d');
  const [appliedStart, setAppliedStart] = useState(initialBounds.startDate);
  const [appliedEnd, setAppliedEnd] = useState(initialBounds.endDate);
  const [customStart, setCustomStart] = useState(initialBounds.startDate);
  const [customEnd, setCustomEnd] = useState(initialBounds.endDate);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [savedProfiles, setSavedProfiles] = useState<CustomerProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<CustomerFilter>('all');
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  // Add / Edit CRM profile modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExistingId, setEditingExistingId] = useState<string | null>(null);
  const [formPhone, setFormPhone] = useState('');
  const [formName, setFormName] = useState('');
  const [formChair, setFormChair] = useState<ChairId>('salon');
  const [formVip, setFormVip] = useState(false);
  const [formTags, setFormTags] = useState<string[]>([]);
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Delete CRM note confirmation
  const [pendingDeleteProfile, setPendingDeleteProfile] =
    useState<CustomerProfileRecord | null>(null);
  const [deletingProfile, setDeletingProfile] = useState(false);

  const loadData = useCallback(
    async (startDate: string, endDate: string, forceRefresh = false) => {
      setLoading(true);
      setError('');
      try {
        const [bookingsRes, profilesRes] = await Promise.all([
          fetchAdminBookingsByDateRange(startDate, endDate, { forceRefresh }),
          fetchAdminCustomerProfiles({ forceRefresh }),
        ]);
        setBookings(bookingsRes.bookings);
        setSavedProfiles(profilesRes.profiles);
        setFromCache(bookingsRes.fromCache && profilesRes.fromCache);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load customer data.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadData(appliedStart, appliedEnd, false);
  }, [appliedStart, appliedEnd, loadData, reloadSignal]);

  const handleSelectPreset = (nextPreset: Exclude<RangePreset, 'custom'>) => {
    const bounds = getPresetBounds(nextPreset, todayStr);
    setPreset(nextPreset);
    setCustomStart(bounds.startDate);
    setCustomEnd(bounds.endDate);
    setAppliedStart(bounds.startDate);
    setAppliedEnd(bounds.endDate);
  };

  const handleApplyCustomRange = () => {
    if (!customStart || !customEnd) return;
    const start = customStart <= customEnd ? customStart : customEnd;
    const end = customStart <= customEnd ? customEnd : customStart;
    setPreset('custom');
    setCustomStart(start);
    setCustomEnd(end);
    setAppliedStart(start);
    setAppliedEnd(end);
  };

  const directory = useMemo(
    () => aggregateCustomersFromBookings(bookings, savedProfiles),
    [bookings, savedProfiles]
  );

  const stats = useMemo(() => {
    let vipOrRepeat = 0;
    let bridalClients = 0;
    for (const c of directory) {
      if (c.vip || c.isRepeat) vipOrRepeat += 1;
      if (c.hasBridalHistory) bridalClients += 1;
    }
    return {
      total: directory.length,
      vipOrRepeat,
      bridalClients,
    };
  }, [directory]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directory.filter((c) => {
      if (filterMode === 'vip' && !c.vip) return false;
      if (filterMode === 'repeat' && !c.isRepeat) return false;
      if (filterMode === 'bridal' && !c.hasBridalHistory) return false;
      if (filterMode === 'notes' && !c.notes && c.tags.length === 0) return false;

      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phoneKey.includes(q) ||
        c.phoneDisplay.toLowerCase().includes(q) ||
        c.lastServiceName.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q) ||
        c.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [directory, filterMode, searchQuery]);

  const openCreateModal = () => {
    setEditingExistingId(null);
    setFormPhone('');
    setFormName('');
    setFormChair('salon');
    setFormVip(false);
    setFormTags([]);
    setFormNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (entry: CustomerDirectoryEntry) => {
    setEditingExistingId(entry.hasSavedProfile ? entry.phoneKey : null);
    setFormPhone(entry.phoneDisplay);
    setFormName(entry.name);
    setFormChair(entry.preferredChair);
    setFormVip(entry.vip);
    setFormTags([...entry.tags]);
    setFormNotes(entry.notes);
    setFormError('');
    setModalOpen(true);
  };

  const toggleFormTag = (tag: string) => {
    setFormTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag].slice(0, 10)
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavingProfile(true);
    try {
      const saved = await saveAdminCustomerProfile({
        id: editingExistingId ?? undefined,
        phoneDigits: editingExistingId ?? formPhone,
        phoneDisplay: formPhone,
        name: formName,
        vip: formVip,
        preferredChair: formChair,
        tags: formTags,
        notes: formNotes,
      });
      setSavedProfiles((prev) => [...prev.filter((p) => p.id !== saved.id), saved]);
      setModalOpen(false);
      onToast(t.custSavedToast);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save customer profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmDeleteProfile = async () => {
    if (!pendingDeleteProfile) return;
    setDeletingProfile(true);
    try {
      await deleteAdminCustomerProfile(pendingDeleteProfile.id);
      setSavedProfiles((prev) => prev.filter((p) => p.id !== pendingDeleteProfile.id));
      onToast(`${t.custDeletedToast} (${pendingDeleteProfile.name})`);
      setPendingDeleteProfile(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete customer note.');
    } finally {
      setDeletingProfile(false);
    }
  };

  const statusLabelText = (status: BookingRecord['status']): string => {
    if (status === 'held') return t.heldTag;
    if (status === 'confirmed') return t.confirmedTag;
    if (status === 'completed') return t.completedTag;
    if (status === 'rejected') return t.rejectedTag;
    return t.cancelledTag;
  };

  return (
    <div className="space-y-6">
      {/* Header & Range Controls */}
      <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
              {t.customersTitle}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">{t.customersHint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-on-surface-variant">
              {fromCache ? t.cacheHitBadge : t.monthSyncedBadge}
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadData(appliedStart, appliedEnd, true)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-primary ${loading ? 'animate-spin' : ''}`} />
              <span>{t.refreshData}</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t.custAddBtn}</span>
            </button>
          </div>
        </div>

        {/* Date Range Presets to Keep Reads Low */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {(
            [
              { id: '30d', label: t.custRange30d },
              { id: 'month', label: t.custRangeMonth },
              { id: '90d', label: t.custRange90d },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPreset(item.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                preset === item.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPreset('custom')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              preset === 'custom'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
            }`}
          >
            {t.custRangeCustom}
          </button>

          <span className="text-[11px] text-on-surface-variant ml-auto tabular-nums">
            {formatPrettyDate(appliedStart, lang)} – {formatPrettyDate(appliedEnd, lang)}
          </span>
        </div>

        {preset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-outline-variant/25">
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {t.custFromDate}
              </label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {t.custToDate}
              </label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold tabular-nums"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleApplyCustomRange}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#002823] text-[#e6c770] text-xs font-semibold cursor-pointer"
              >
                {t.custLoadRangeBtn}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <p className="text-[11px] text-on-surface-variant">{t.custTotalStat}</p>
          <p className="text-2xl font-bold text-on-surface tabular-nums mt-1">{stats.total}</p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <p className="text-[11px] text-on-surface-variant">{t.custVipRepeatStat}</p>
          <p className="text-2xl font-bold text-[#003b35] tabular-nums mt-1">
            {stats.vipOrRepeat}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <p className="text-[11px] text-on-surface-variant">{t.custBridalStat}</p>
          <p className="text-2xl font-bold text-[#7d5f1c] tabular-nums mt-1">
            {stats.bridalClients}
          </p>
        </div>
      </div>

      {/* Search & Filter Pills */}
      <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.custSearchPlaceholder}
            className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: t.custFilterAll },
              { id: 'vip', label: t.custFilterVip },
              { id: 'repeat', label: t.custFilterRepeat },
              { id: 'bridal', label: t.custFilterBridal },
              { id: 'notes', label: t.custFilterNotes },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilterMode(chip.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                filterMode === chip.id
                  ? 'bg-[#002823] text-[#e6c770]'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl text-xs text-error bg-error-container border border-error/30"
        >
          {error}
        </div>
      )}

      {/* Customer Directory List */}
      {loading && directory.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 rounded-2xl bg-surface-container-lowest border border-outline-variant/25 animate-pulse"
            />
          ))}
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-8 text-center space-y-2">
          <Users className="w-8 h-8 text-on-surface-variant/60 mx-auto" />
          <p className="text-sm font-semibold text-on-surface">{t.custNoMatch}</p>
          <p className="text-xs text-on-surface-variant">{t.custNoMatchHint}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCustomers.map((client) => {
            const expanded = Boolean(expandedKeys[client.phoneKey]);
            const waUrl = buildCustomerFollowUpWhatsAppUrl({
              customerName: client.name,
              phoneKey: client.phoneKey,
              lang,
              studioName,
            });
            return (
              <div
                key={client.phoneKey}
                className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-3.5"
              >
                {/* Top Identity + Badges */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-on-surface truncate">
                        {client.name}
                      </h3>
                      {client.vip && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f7eccd] text-[#7d5f1c] text-[11px] font-bold">
                          <Crown className="w-3 h-3" />
                          <span>{t.custVipBadge}</span>
                        </span>
                      )}
                      {client.isRepeat && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-secondary text-[11px] font-semibold">
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {t.custRepeatBadge} · {client.totalVisits}
                          </span>
                        </span>
                      )}
                      {client.hasSavedProfile && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-medium">
                          <StickyNote className="w-3 h-3 text-primary" />
                          <span>{t.custSavedNoteBadge}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-on-surface-variant tabular-nums">
                      {client.phoneDisplay} · {getChairLabel(client.preferredChair, lang)}
                    </p>
                  </div>

                  {/* Quick Metrics */}
                  <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                    <div className="px-3 py-1.5 rounded-xl bg-surface-container-low">
                      <span className="text-on-surface-variant">{t.custVisitsLabel}: </span>
                      <span className="font-bold text-on-surface">{client.totalVisits}</span>
                    </div>
                    {client.completedSpendInr > 0 && (
                      <div className="px-3 py-1.5 rounded-xl bg-secondary-container/40">
                        <span className="text-on-surface-variant">
                          {lang === 'ta' ? 'முடிந்த செலவு' : 'Completed Spend'}:{' '}
                        </span>
                        <span className="font-bold text-secondary">
                          ₹{client.completedSpendInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                    {client.estimatedValueInr > 0 && (
                      <div className="px-3 py-1.5 rounded-xl bg-surface-container-low">
                        <span className="text-on-surface-variant">{t.custValueLabel}: </span>
                        <span className="font-bold text-[#003b35]">
                          ₹{client.estimatedValueInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Last Activity / Empty Note */}
                {client.lastBookingDate ? (
                  <p className="text-xs text-on-surface-variant">
                    <span className="font-semibold text-on-surface">{t.custLastVisitLabel}: </span>
                    <span className="tabular-nums">
                      {formatPrettyDate(client.lastBookingDate, lang)}
                    </span>
                    {client.lastServiceName ? ` · ${client.lastServiceName}` : ''}
                  </p>
                ) : (
                  <p className="text-xs text-on-surface-variant">{t.custNoBookingsInRange}</p>
                )}

                {/* Saved Tags & Notes */}
                {(client.tags.length > 0 || client.notes) && (
                  <div className="rounded-xl bg-surface-container-low/75 border border-outline-variant/25 p-3 space-y-1.5">
                    {client.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {client.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-md bg-white border border-outline-variant/35 text-[11px] font-semibold text-on-surface"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    {client.notes && (
                      <p className="text-xs text-on-surface leading-relaxed">{client.notes}</p>
                    )}
                  </div>
                )}

                {/* Phone-First Touch Action Row */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-0.5">
                  <a
                    href={toTelHref(client.phoneDisplay)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-4 h-4 text-primary shrink-0" />
                    <span>{t.callBtn}</span>
                  </a>

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#167A4B] hover:bg-[#1A8E58] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>{t.whatsappBtn}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      onBookCustomer(client.name, client.phoneDisplay, client.preferredChair)
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4 shrink-0" />
                    <span>{t.custBookAgainBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(client)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4 text-primary shrink-0" />
                    <span>{t.custEditNoteBtn}</span>
                  </button>

                  {client.recentBookings.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedKeys((prev) => ({
                          ...prev,
                          [client.phoneKey]: !prev[client.phoneKey],
                        }))
                      }
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-outline-variant/45 text-xs font-semibold text-on-surface inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {expanded ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {expanded ? t.custHistoryHide : `${t.custHistoryShow} (${client.recentBookings.length})`}
                      </span>
                    </button>
                  )}

                  {client.hasSavedProfile && client.savedProfile && (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteProfile(client.savedProfile)}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-error-container text-error text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                      <span>{t.custDeleteNoteBtn}</span>
                    </button>
                  )}
                </div>

                {/* Expanded Visit History List */}
                {expanded && client.recentBookings.length > 0 && (
                  <div className="pt-2 border-t border-outline-variant/25 space-y-2">
                    {client.recentBookings.map((bk) => (
                      <div
                        key={bk.id}
                        className="rounded-xl bg-surface-container-low/60 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-on-surface truncate">
                            {bk.serviceName}{' '}
                            <span className="font-normal text-on-surface-variant">
                              · {bk.priceLabel}
                            </span>
                          </p>
                          <p className="text-[11px] text-on-surface-variant tabular-nums">
                            {formatPrettyDate(bk.date, lang)} ·{' '}
                            {formatSlotRange(
                              bk.hour,
                              getBookingSlotCount({ slotCount: bk.slotCount })
                            )}{' '}
                            · {getChairLabel(bk.chairId, lang)} · {bk.referenceCode}
                          </p>
                        </div>
                        <span
                          className={`self-start sm:self-center px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${bookingStatusPillClass(
                            bk.status
                          )}`}
                        >
                          {statusLabelText(bk.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Client Note Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg bg-surface-container-lowest border border-outline-variant/40 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-serif-display text-xl font-semibold text-on-surface">
                {editingExistingId ? t.custModalEditTitle : t.custModalCreateTitle}
              </h3>
              <button
                type="button"
                onClick={() => !savingProfile && setModalOpen(false)}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-low inline-flex items-center justify-center text-on-surface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-error-container text-error text-xs font-medium"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  {t.custPhoneLabel}
                </label>
                <input
                  type="tel"
                  required
                  disabled={Boolean(editingExistingId)}
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold tabular-nums disabled:opacity-70"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  {t.custNameLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder={lang === 'ta' ? 'உதா: பிரியா எஸ்' : 'e.g., Priya S'}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.custPrefChairLabel}
                  </label>
                  <select
                    value={formChair}
                    onChange={(e) => setFormChair(e.target.value as ChairId)}
                    className="w-full min-h-[46px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold"
                  >
                    <option value="salon">{getChairLabel('salon', lang)}</option>
                    <option value="bridal">{getChairLabel('bridal', lang)}</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setFormVip((v) => !v)}
                    className={`w-full min-h-[46px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer border ${
                      formVip
                        ? 'bg-[#f7eccd] border-[#c59a38] text-[#7d5f1c]'
                        : 'bg-surface-container-low border-outline-variant/45 text-on-surface'
                    }`}
                  >
                    <Crown className="w-4 h-4" />
                    <span>{t.custVipToggle}</span>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-on-surface mb-1.5">{t.custTagsLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {CUSTOMER_SUGGESTED_TAGS.map((tag) => {
                    const active = formTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleFormTag(tag)}
                        className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-low text-on-surface'
                        }`}
                      >
                        <Plus className={`w-3.5 h-3.5 ${active ? 'rotate-45' : ''}`} />
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  {t.custNotesLabel}
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder={
                    lang === 'ta'
                      ? 'ஒவ்வாமை, சரும வகை, ஹேர் கலர், முகூர்த்த குறிப்பு...'
                      : 'Skin sensitivity, keratin history, bridal saree drape notes...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={() => setModalOpen(false)}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-surface-container-low text-xs font-semibold text-on-surface cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#002823] text-[#e6c770] text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {savingProfile ? t.savingLabel : t.custSaveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Before Deleting Saved CRM Profile Note */}
      <ConfirmActionModal
        open={Boolean(pendingDeleteProfile)}
        title={t.deleteCustomerConfirmTitle}
        description={t.deleteCustomerConfirmBody}
        subjectSummary={
          pendingDeleteProfile
            ? `${pendingDeleteProfile.name} · ${pendingDeleteProfile.phoneDisplay}`
            : undefined
        }
        confirmLabel={t.deleteCustomerConfirmCta}
        cancelLabel={t.cancel}
        tone="danger"
        busy={deletingProfile}
        onConfirm={() => void handleConfirmDeleteProfile()}
        onCancel={() => {
          if (!deletingProfile) setPendingDeleteProfile(null);
        }}
      />
    </div>
  );
};
