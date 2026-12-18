import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface AdminDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  closeLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const AdminDrawer: React.FC<AdminDrawerProps> = ({
  open,
  title,
  subtitle,
  closeLabel = 'Close panel',
  onClose,
  children,
  footer,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, panelRef, onClose);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="studio-os-root fixed inset-0 z-50 flex justify-end bg-[#062619]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 w-full sm:max-w-md h-full bg-white border-l border-[#E2E8E5] flex flex-col shadow-xl focus:outline-none"
      >
        <div className="px-4 sm:px-5 py-4 border-b border-[#E2E8E5] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[#172421] leading-snug">{title}</h2>
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-[#64748B] hover:text-[#172421] hover:bg-[#F6F7F5] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">{children}</div>

        {footer && (
          <div className="px-4 sm:px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#E2E8E5] bg-[#F6F7F5] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

interface AdminDialogProps {
  open: boolean;
  title: string;
  closeLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const AdminDialog: React.FC<AdminDialogProps> = ({
  open,
  title,
  closeLabel = 'Close dialog',
  onClose,
  children,
  footer,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, dialogRef, onClose);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="studio-os-root fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#062619]/45"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 w-full sm:max-w-lg max-h-[90vh] bg-white sm:rounded-xl rounded-t-2xl border border-[#E2E8E5] flex flex-col shadow-xl overflow-hidden focus:outline-none"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8E5] flex items-center justify-between gap-2 shrink-0">
          <h2 className="text-base sm:text-lg font-semibold text-[#172421]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-[#64748B] hover:text-[#172421] hover:bg-[#F6F7F5] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        {footer && (
          <div className="px-4 sm:px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#E2E8E5] bg-[#F6F7F5] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

interface AdminTooltipProps {
  label: string;
  enabled?: boolean;
  children: React.ReactNode;
}

export const AdminTooltip: React.FC<AdminTooltipProps> = ({
  label,
  enabled = true,
  children,
}) => {
  if (!enabled) return <>{children}</>;
  return (
    <div className="relative group/tooltip">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 transition-opacity duration-150 hidden lg:block absolute left-full top-1/2 -translate-y-1/2 ml-2.5 px-2.5 py-1.5 rounded-md bg-[#172421] text-white text-xs font-medium whitespace-nowrap shadow-md z-50"
      >
        {label}
      </span>
    </div>
  );
};
