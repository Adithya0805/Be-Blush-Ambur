import React, { useState } from 'react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { STUDIO_NAV_GROUPS, STUDIO_NAV_ITEMS } from '../../config/navigation';
import type { DataFreshnessState, StudioModuleId } from '../../types';
import { MobileBottomNav, MobileHeader } from './MobileNavigation';
import { MobileMoreSheet } from './MobileMoreSheet';
import { StudioCommandBar } from './StudioCommandBar';
import { StudioSidebar } from './StudioSidebar';

const SIDEBAR_COLLAPSE_KEY = 'beblush_studio_os_sidebar_collapsed';

interface StudioOsShellProps {
  lang: PortalLanguage;
  studioName: string;
  activeModule: StudioModuleId;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  pendingCount: number;
  notificationCount: number;
  userEmail: string;
  onSelectModule: (id: StudioModuleId) => void;
  onChangeLang: (lang: PortalLanguage) => void;
  onRefresh: () => void;
  onOpenNotifications: () => void;
  onNewBooking: () => void;
  onNewVisit?: () => void;
  onOpenWebsite: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const StudioOsShell: React.FC<StudioOsShellProps> = ({
  lang,
  studioName,
  activeModule,
  freshnessState,
  lastSyncedAtMs,
  pendingCount,
  notificationCount,
  userEmail,
  onSelectModule,
  onChangeLang,
  onRefresh,
  onOpenNotifications,
  onNewBooking,
  onNewVisit,
  onOpenWebsite,
  onSignOut,
  children,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [moreOpen, setMoreOpen] = useState<boolean>(false);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const activeNav = STUDIO_NAV_ITEMS.find((i) => i.id === activeModule) ?? STUDIO_NAV_ITEMS[0];
  const activeGroup =
    STUDIO_NAV_GROUPS.find((g) => g.id === activeNav.group) ?? STUDIO_NAV_GROUPS[0];
  const moduleTitle = lang === 'ta' ? activeNav.ta : activeNav.en;
  const groupTitle = lang === 'ta' ? activeGroup.ta : activeGroup.en;

  return (
    <div id="studio-os-shell-root" className="studio-os-root min-h-screen flex bg-[#F6F7F5]">
      <StudioSidebar
        lang={lang}
        studioName={studioName}
        activeModule={activeModule}
        collapsed={collapsed}
        pendingCount={pendingCount}
        notificationCount={notificationCount}
        userEmail={userEmail}
        onSelectModule={onSelectModule}
        onToggleCollapse={toggleCollapse}
        onOpenWebsite={onOpenWebsite}
        onSignOut={onSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <StudioCommandBar
          lang={lang}
          moduleTitle={moduleTitle}
          groupTitle={groupTitle}
          freshnessState={freshnessState}
          lastSyncedAtMs={lastSyncedAtMs}
          notificationCount={notificationCount}
          onChangeLang={onChangeLang}
          onRefresh={onRefresh}
          onOpenNotifications={onOpenNotifications}
          onNewBooking={onNewBooking}
          onNewVisit={onNewVisit}
          onOpenWebsite={onOpenWebsite}
          onSignOut={onSignOut}
        />

        <MobileHeader
          lang={lang}
          moduleTitle={moduleTitle}
          freshnessState={freshnessState}
          lastSyncedAtMs={lastSyncedAtMs}
          notificationCount={notificationCount}
          onChangeLang={onChangeLang}
          onRefresh={onRefresh}
          onOpenNotifications={onOpenNotifications}
          onNewBooking={onNewBooking}
          onNewVisit={onNewVisit}
          onSignOut={onSignOut}
        />

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto space-y-5">
          {children}
        </main>
      </div>

      <MobileBottomNav
        lang={lang}
        activeModule={activeModule}
        pendingCount={pendingCount}
        moreOpen={moreOpen}
        onSelectModule={(id) => {
          setMoreOpen(false);
          onSelectModule(id);
        }}
        onOpenMore={() => setMoreOpen(true)}
      />

      <MobileMoreSheet
        open={moreOpen}
        lang={lang}
        activeModule={activeModule}
        userEmail={userEmail}
        onClose={() => setMoreOpen(false)}
        onSelectModule={onSelectModule}
        onOpenWebsite={onOpenWebsite}
        onSignOut={onSignOut}
      />
    </div>
  );
};
