import React from 'react';
import { AlertCircle, CheckCircle2, Inbox, RefreshCw, X } from 'lucide-react';
import { AdminButton } from '../ui/AdminButton';

interface AdminEmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const AdminEmptyState: React.FC<AdminEmptyStateProps> = ({
  title,
  description,
  icon,
  action,
}) => (
  <div className="studio-os-card p-6 sm:p-8 text-center flex flex-col items-center gap-2.5">
    <div className="w-11 h-11 rounded-full bg-[#F6F7F5] text-[#64748B] flex items-center justify-center">
      {icon || <Inbox className="w-5 h-5" />}
    </div>
    <p className="text-sm font-semibold text-[#172421]">{title}</p>
    {description && (
      <p className="text-xs sm:text-sm text-[#64748B] max-w-md leading-relaxed">{description}</p>
    )}
    {action && <div className="pt-1">{action}</div>}
  </div>
);

interface AdminErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export const AdminErrorState: React.FC<AdminErrorStateProps> = ({
  title,
  message,
  onRetry,
  retryLabel = 'Retry',
}) => (
  <div
    role="alert"
    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[#991B1B]"
  >
    <div className="flex items-start gap-2.5 min-w-0">
      <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-[#991B1B]/90 mt-0.5 break-words">{message}</p>
      </div>
    </div>
    {onRetry && (
      <AdminButton
        variant="outline"
        onClick={onRetry}
        icon={<RefreshCw className="w-3.5 h-3.5" />}
        className="shrink-0 border-[#FECACA] text-[#991B1B]"
      >
        {retryLabel}
      </AdminButton>
    )}
  </div>
);

export const AdminSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="studio-os-card p-4 animate-pulse flex items-center justify-between gap-4"
      >
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-[#E2E8E5] rounded w-1/3" />
          <div className="h-3 bg-[#F6F7F5] rounded w-2/3" />
        </div>
        <div className="h-8 w-20 bg-[#E2E8E5] rounded-lg shrink-0" />
      </div>
    ))}
  </div>
);

interface AdminToastProps {
  message: string;
  onDismiss?: () => void;
}

export const AdminToast: React.FC<AdminToastProps> = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm rounded-xl bg-[#062619] text-white px-4 py-3 shadow-lg border border-[#C9A96E]/40 flex items-center gap-2.5 text-xs sm:text-sm font-medium"
    >
      <CheckCircle2 className="w-4 h-4 text-[#C9A96E] shrink-0" />
      <span className="flex-1 break-words">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="min-w-[32px] min-h-[32px] flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
