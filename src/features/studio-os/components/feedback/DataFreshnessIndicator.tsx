import React from 'react';
import { AlertTriangle, CheckCircle2, Database, Loader2, WifiOff } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { getStudioOsCopy } from '../../i18n/studioOsI18n';
import type { DataFreshnessState } from '../../types';

interface DataFreshnessIndicatorProps {
  state: DataFreshnessState;
  lastSyncedAtMs: number | null;
  lang: PortalLanguage;
  onRefresh?: () => void;
}

const STATE_STYLE: Record<DataFreshnessState, string> = {
  connected: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  refreshing: 'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]',
  cached: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  disconnected: 'bg-[#F6F7F5] text-[#64748B] border-[#E2E8E5]',
  error: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]',
};

export const DataFreshnessIndicator: React.FC<DataFreshnessIndicatorProps> = ({
  state,
  lastSyncedAtMs,
  lang,
  onRefresh,
}) => {
  const copy = getStudioOsCopy(lang);
  const label = copy.freshness[state];

  const timeLabel =
    typeof lastSyncedAtMs === 'number'
      ? new Date(lastSyncedAtMs).toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: 'numeric',
          minute: '2-digit',
        })
      : '';

  const icon =
    state === 'connected' ? (
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
    ) : state === 'refreshing' ? (
      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
    ) : state === 'cached' ? (
      <Database className="w-3.5 h-3.5 shrink-0" />
    ) : state === 'disconnected' ? (
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
    ) : (
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
    );

  return (
    <button
      type="button"
      onClick={onRefresh}
      title={timeLabel ? `${copy.lastUpdatedPrefix}: ${timeLabel} IST` : label}
      aria-label={`${label}${timeLabel ? ` (${copy.lastUpdatedPrefix} ${timeLabel})` : ''}`}
      className={`studio-os-transition min-h-[36px] px-2.5 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${STATE_STYLE[state]}`}
    >
      {icon}
      <span>{label}</span>
      {timeLabel && state === 'connected' && (
        <span className="hidden xl:inline text-[11px] opacity-80 tabular-nums">· {timeLabel}</span>
      )}
    </button>
  );
};
