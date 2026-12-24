import React from 'react';
import { Bell, ExternalLink, LogOut, Plus, ReceiptText } from 'lucide-react';
import { LanguageSwitcher } from '../../../../components/LanguageSwitcher';
import type { PortalLanguage } from '../../../../onboarding/types';
import { getStudioOsCopy } from '../../i18n/studioOsI18n';
import { getVisitReceiptCopy } from '../../modules/visits/visitReceiptI18n';
import type { DataFreshnessState } from '../../types';
import { AdminButton, DataFreshnessIndicator } from '../ui';

interface StudioCommandBarProps {
  lang: PortalLanguage;
  moduleTitle: string;
  groupTitle: string;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  notificationCount: number;
  onChangeLang: (lang: PortalLanguage) => void;
  onRefresh: () => void;
  onOpenNotifications: () => void;
  onNewBooking: () => void;
  onNewVisit?: () => void;
  onOpenWebsite: () => void;
  onSignOut: () => void;
}

export const StudioCommandBar: React.FC<StudioCommandBarProps> = ({
  lang,
  moduleTitle,
  groupTitle,
  freshnessState,
  lastSyncedAtMs,
  notificationCount,
  onChangeLang,
  onRefresh,
  onOpenNotifications,
  onNewBooking,
  onNewVisit,
  onOpenWebsite,
  onSignOut,
}) => {
  const copy = getStudioOsCopy(lang);
  const visitCopy = getVisitReceiptCopy(lang);
  const istDateLabel = new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return (
    <header className="hidden lg:flex h-[64px] sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8E5] px-6 items-center justify-between gap-4">
      {/* Left: Breadcrumb + Title + IST Date */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
            <span>{copy.studioOs}</span>
            <span aria-hidden="true">/</span>
            <span>{groupTitle}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-[#172421] truncate">{moduleTitle}</h2>
            <span className="text-xs text-[#64748B] tabular-nums">· {istDateLabel} IST</span>
          </div>
        </div>
      </div>

      {/* Right: Freshness, Language, Notifications, New Booking, Website, Account */}
      <div className="flex items-center gap-2.5 shrink-0">
        <DataFreshnessIndicator
          state={freshnessState}
          lastSyncedAtMs={lastSyncedAtMs}
          lang={lang}
          onRefresh={onRefresh}
        />

        <LanguageSwitcher lang={lang} onChange={onChangeLang} />

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={`${copy.notifications} (${notificationCount})`}
          className="relative min-w-[44px] min-h-[44px] rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-[#172421] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E]"
        >
          <Bell className="w-4 h-4" />
          {notificationCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D97706] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {notificationCount}
            </span>
          )}
        </button>

        {onNewVisit && (
          <AdminButton
            variant="gold"
            onClick={onNewVisit}
            icon={<ReceiptText className="w-4 h-4" />}
          >
            {visitCopy.quickAction}
          </AdminButton>
        )}

        <AdminButton
          variant="primary"
          onClick={onNewBooking}
          icon={<Plus className="w-4 h-4" />}
        >
          {copy.newBooking}
        </AdminButton>

        <button
          type="button"
          onClick={onOpenWebsite}
          aria-label={copy.viewWebsite}
          title={copy.viewWebsite}
          className="min-w-[44px] min-h-[44px] rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-[#64748B] hover:text-[#172421] flex items-center justify-center cursor-pointer"
        >
          <ExternalLink className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onSignOut}
          aria-label={copy.signOut}
          title={copy.signOut}
          className="min-w-[44px] min-h-[44px] rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
