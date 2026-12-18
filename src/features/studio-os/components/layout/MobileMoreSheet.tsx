import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, LogOut, X } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { STUDIO_NAV_ITEMS } from '../../config/navigation';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { getStudioOsCopy } from '../../i18n/studioOsI18n';
import type { StudioModuleId } from '../../types';
import { MODULE_ICONS } from './StudioSidebar';

interface MobileMoreSheetProps {
  open: boolean;
  lang: PortalLanguage;
  activeModule: StudioModuleId;
  userEmail: string;
  onClose: () => void;
  onSelectModule: (id: StudioModuleId) => void;
  onOpenWebsite: () => void;
  onSignOut: () => void;
}

export const MobileMoreSheet: React.FC<MobileMoreSheetProps> = ({
  open,
  lang,
  activeModule,
  userEmail,
  onClose,
  onSelectModule,
  onOpenWebsite,
  onSignOut,
}) => {
  const copy = getStudioOsCopy(lang);
  const secondaryItems = STUDIO_NAV_ITEMS.filter((i) => !i.mobilePrimary);
  const sheetRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, sheetRef, onClose);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="studio-os-root lg:hidden fixed inset-0 z-50 flex items-end bg-[#062619]/45"
      role="dialog"
      aria-modal="true"
      aria-label={copy.more}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheetRef}
        tabIndex={-1}
        className="relative z-10 w-full rounded-t-2xl bg-white border-t border-[#E2E8E5] max-h-[82vh] flex flex-col overflow-hidden focus:outline-none"
      >
        <div className="px-4 py-3.5 border-b border-[#E2E8E5] flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#172421]">{copy.more}</h3>
            {userEmail && <p className="text-xs text-[#64748B] truncate">{userEmail}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-[#64748B] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 gap-1.5">
          {secondaryItems.map((item) => {
            const Icon = MODULE_ICONS[item.id];
            const isActive = activeModule === item.id;
            const label = lang === 'ta' ? item.ta : item.en;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectModule(item.id);
                  onClose();
                }}
                className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                  isActive
                    ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                    : 'bg-white border-[#E2E8E5] text-[#172421]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C9A96E]' : 'text-[#0B3D2E]'}`} />
                <span className="text-sm font-medium flex-1">{label}</span>
                {item.status === 'planned' && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      isActive ? 'bg-white/15 text-white' : 'bg-[#F6F7F5] text-[#64748B]'
                    }`}
                  >
                    {copy.plannedBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#E2E8E5] bg-[#F6F7F5] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenWebsite();
              onClose();
            }}
            className="min-h-[44px] px-3 rounded-lg border border-[#E2E8E5] bg-white text-xs font-semibold text-[#172421] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{copy.viewWebsite}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSignOut();
              onClose();
            }}
            className="min-h-[44px] px-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{copy.signOut}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
