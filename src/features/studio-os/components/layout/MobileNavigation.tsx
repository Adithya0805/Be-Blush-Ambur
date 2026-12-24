import React from 'react';
import { Bell, LogOut, Menu, Plus, ReceiptText } from 'lucide-react';
import { BeBlushOfficialLogo } from '../../../../components/BeBlushOfficialLogo';
import { LanguageSwitcher } from '../../../../components/LanguageSwitcher';
import type { PortalLanguage } from '../../../../onboarding/types';
import { STUDIO_NAV_ITEMS } from '../../config/navigation';
import { getStudioOsCopy } from '../../i18n/studioOsI18n';
import { getVisitReceiptCopy } from '../../modules/visits/visitReceiptI18n';
import type { DataFreshnessState, StudioModuleId } from '../../types';
import { DataFreshnessIndicator } from '../ui';
import { MODULE_ICONS } from './StudioSidebar';

interface MobileHeaderProps {
  lang: PortalLanguage;
  moduleTitle: string;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  notificationCount: number;
  onChangeLang: (lang: PortalLanguage) => void;
  onRefresh: () => void;
  onOpenNotifications: () => void;
  onNewBooking: () => void;
  onNewVisit?: () => void;
  onSignOut: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  lang,
  moduleTitle,
  freshnessState,
  lastSyncedAtMs,
  notificationCount,
  onChangeLang,
  onRefresh,
  onOpenNotifications,
  onNewBooking,
  onNewVisit,
  onSignOut,
}) => {
  const copy = getStudioOsCopy(lang);
  const visitCopy = getVisitReceiptCopy(lang);

  return (
    <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8E5] px-3 py-2 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BeBlushOfficialLogo className="h-7 w-auto shrink-0" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#0B3D2E] leading-none">
              {copy.studioOs}
            </p>
            <h2 className="text-sm font-semibold text-[#172421] truncate mt-0.5">{moduleTitle}</h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onNewBooking}
            aria-label={copy.newBooking}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#0B3D2E] text-white flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`${copy.notifications} (${notificationCount})`}
            className="relative min-w-[44px] min-h-[44px] rounded-lg border border-[#E2E8E5] bg-white text-[#172421] flex items-center justify-center cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D97706] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {notificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label={copy.signOut}
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#E2E8E5] bg-white text-[#64748B] flex items-center justify-center cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <DataFreshnessIndicator
          state={freshnessState}
          lastSyncedAtMs={lastSyncedAtMs}
          lang={lang}
          onRefresh={onRefresh}
        />
        <LanguageSwitcher lang={lang} onChange={onChangeLang} />
      </div>

      {onNewVisit && (
        <button
          type="button"
          onClick={onNewVisit}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#C9A96E] hover:bg-[#b8975b] text-[#062619] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E] focus-visible:ring-offset-1"
        >
          <ReceiptText className="w-4 h-4 shrink-0" />
          <span className="truncate">{visitCopy.quickAction}</span>
        </button>
      )}
    </header>
  );
};

interface MobileBottomNavProps {
  lang: PortalLanguage;
  activeModule: StudioModuleId;
  pendingCount: number;
  moreOpen: boolean;
  onSelectModule: (id: StudioModuleId) => void;
  onOpenMore: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  lang,
  activeModule,
  pendingCount,
  moreOpen,
  onSelectModule,
  onOpenMore,
}) => {
  const copy = getStudioOsCopy(lang);
  const primaryItems = STUDIO_NAV_ITEMS.filter((i) => i.mobilePrimary);
  const isSecondaryActive = !primaryItems.some((i) => i.id === activeModule);

  return (
    <nav
      aria-label="Mobile Studio Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8E5] pb-[max(0.25rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5">
        {primaryItems.map((item) => {
          const Icon = MODULE_ICONS[item.id];
          const isActive = activeModule === item.id && !moreOpen;
          const label = lang === 'ta' ? item.ta : item.en;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[54px] px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                isActive ? 'text-[#0B3D2E] font-semibold' : 'text-[#64748B]'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#0B3D2E]' : 'text-[#64748B]'}`} />
              <span className="text-[10px] leading-tight truncate max-w-full">{label}</span>
              {item.id === 'appointments' && pendingCount > 0 && (
                <span className="absolute top-1 right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C9A96E] text-[#062619] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenMore}
          aria-expanded={moreOpen}
          className={`min-h-[54px] px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            moreOpen || isSecondaryActive ? 'text-[#0B3D2E] font-semibold' : 'text-[#64748B]'
          }`}
        >
          <Menu className="w-4 h-4" />
          <span className="text-[10px] leading-tight truncate max-w-full">{copy.more}</span>
        </button>
      </div>
    </nav>
  );
};
