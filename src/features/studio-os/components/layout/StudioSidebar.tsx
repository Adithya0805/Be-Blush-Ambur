import React from 'react';
import {
  BarChart3,
  Bell,
  BellPlus,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BeBlushOfficialLogo } from '../../../../components/BeBlushOfficialLogo';
import type { PortalLanguage } from '../../../../onboarding/types';
import { STUDIO_NAV_GROUPS, STUDIO_NAV_ITEMS } from '../../config/navigation';
import { getStudioOsCopy } from '../../i18n/studioOsI18n';
import type { StudioModuleId } from '../../types';
import { AdminTooltip } from '../ui';

export const MODULE_ICONS: Record<StudioModuleId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  appointments: Clock,
  calendar: CalendarDays,
  visits: ReceiptText,
  waitlist: BellPlus,
  customers: Users,
  services: Sparkles,
  bridal: Crown,
  finance: BarChart3,
  content: Globe,
  notifications: Bell,
  settings: Settings,
  security: ShieldCheck,
};

interface StudioSidebarProps {
  lang: PortalLanguage;
  studioName: string;
  activeModule: StudioModuleId;
  collapsed: boolean;
  pendingCount: number;
  notificationCount: number;
  userEmail: string;
  onSelectModule: (id: StudioModuleId) => void;
  onToggleCollapse: () => void;
  onOpenWebsite: () => void;
  onSignOut: () => void;
}

export const StudioSidebar: React.FC<StudioSidebarProps> = ({
  lang,
  studioName,
  activeModule,
  collapsed,
  pendingCount,
  notificationCount,
  userEmail,
  onSelectModule,
  onToggleCollapse,
  onOpenWebsite,
  onSignOut,
}) => {
  const copy = getStudioOsCopy(lang);

  return (
    <aside
      aria-label="Studio OS Sidebar"
      className={`hidden lg:flex flex-col shrink-0 bg-[#062619] text-white border-r border-white/10 studio-os-transition select-none ${
        collapsed ? 'w-[72px]' : 'w-[248px]'
      }`}
    >
      {/* Brand Header */}
      <div className="h-[64px] px-3.5 border-b border-white/10 flex items-center justify-between gap-2">
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-white/95 rounded-lg px-1.5 py-1 shrink-0">
              <BeBlushOfficialLogo className="h-6 w-auto" />
            </div>
            <div className="min-w-0 leading-tight">
              <p
                title={studioName}
                className="text-[11px] font-bold tracking-[0.04em] uppercase text-[#C9A96E] break-words line-clamp-1"
              >
                {studioName}
              </p>
              <p className="text-[11px] text-white/75 truncate">{copy.studioOs}</p>
            </div>
          </div>
        )}

        <AdminTooltip
          label={collapsed ? copy.expandSidebar : copy.collapseSidebar}
          enabled={collapsed}
        >
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? copy.expandSidebar : copy.collapseSidebar}
            className="min-w-[40px] min-h-[40px] rounded-lg text-white/80 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer mx-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </AdminTooltip>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Studio Modules" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {STUDIO_NAV_GROUPS.map((group) => {
          const items = STUDIO_NAV_ITEMS.filter((item) => item.group === group.id);
          return (
            <div key={group.id} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[10px] font-bold tracking-[0.14em] uppercase text-white/45">
                  {lang === 'ta' ? group.ta : group.en}
                </p>
              )}
              {items.map((item) => {
                const Icon = MODULE_ICONS[item.id];
                const isActive = activeModule === item.id;
                const badgeCount =
                  item.id === 'appointments' && pendingCount > 0
                    ? pendingCount
                    : item.id === 'notifications' && notificationCount > 0
                    ? notificationCount
                    : 0;
                const label = lang === 'ta' ? item.ta : item.en;

                return (
                  <AdminTooltip key={item.id} label={label} enabled={collapsed}>
                    <button
                      type="button"
                      onClick={() => onSelectModule(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`studio-os-transition w-full min-h-[44px] px-2.5 py-2 rounded-lg flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E] ${
                        isActive
                          ? 'bg-[#0B3D2E] text-white border border-[#C9A96E]/50'
                          : 'text-white/75 hover:text-white hover:bg-white/10 border border-transparent'
                      } ${collapsed ? 'justify-center' : ''}`}
                    >
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isActive ? 'text-[#C9A96E]' : 'text-white/75'
                        }`}
                      />
                      {!collapsed && (
                        <>
                          <span className="text-[13px] font-medium flex-1 truncate">{label}</span>
                          {badgeCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#C9A96E] text-[#062619] text-[11px] font-bold tabular-nums">
                              {badgeCount}
                            </span>
                          )}
                          {item.status === 'planned' && (
                            <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/65 text-[10px] font-semibold">
                              {copy.plannedBadge}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </AdminTooltip>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Account & Website Footer */}
      <div className="p-2.5 border-t border-white/10 space-y-1.5">
        <AdminTooltip label={copy.viewWebsite} enabled={collapsed}>
          <button
            type="button"
            onClick={onOpenWebsite}
            className={`w-full min-h-[44px] px-2.5 py-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 flex items-center gap-2.5 text-xs font-medium cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">{copy.viewWebsite}</span>}
          </button>
        </AdminTooltip>

        {!collapsed && userEmail && (
          <p className="px-2.5 pt-1 text-[11px] text-white/55 truncate" title={userEmail}>
            {userEmail}
          </p>
        )}

        <AdminTooltip label={copy.signOut} enabled={collapsed}>
          <button
            type="button"
            onClick={onSignOut}
            className={`w-full min-h-[44px] px-2.5 py-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 flex items-center gap-2.5 text-xs font-medium cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">{copy.signOut}</span>}
          </button>
        </AdminTooltip>
      </div>
    </aside>
  );
};
