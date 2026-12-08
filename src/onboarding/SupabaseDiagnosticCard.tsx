import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Database,
  Clock,
} from 'lucide-react';
import {
  runSupabaseConnectionDiagnostic,
  type SupabaseDiagnosticResult,
} from '../lib/supabaseClient';

export const SupabaseDiagnosticCard: React.FC = () => {
  const [result, setResult] = useState<SupabaseDiagnosticResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const runCheck = useCallback(async () => {
    setLoading(true);
    try {
      const res = await runSupabaseConnectionDiagnostic();
      setResult(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runCheck();
  }, [runCheck]);

  const isConnected = result?.status === 'connected';

  return (
    <section
      aria-label="Supabase Integration Diagnostic"
      className="bg-surface-container-lowest rounded-2xl border border-outline-variant/45 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              loading
                ? 'bg-surface-container-low text-on-surface-variant'
                : isConnected
                ? 'bg-secondary-container/50 text-secondary'
                : 'bg-error/10 text-error'
            }`}
          >
            {loading ? (
              <Database className="w-5 h-5" />
            ) : isConnected ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif-display text-lg font-semibold text-on-surface">
                Supabase Connection Diagnostic
              </h2>
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${
                  loading
                    ? 'text-on-surface-variant'
                    : isConnected
                    ? 'text-secondary'
                    : 'text-error'
                }`}
              >
                · {loading ? 'Testing...' : isConnected ? 'Connected' : 'Error'}
              </span>
            </div>

            <p className="text-xs sm:text-sm font-medium text-on-surface mt-1">
              {loading
                ? 'Attempting to fetch a test record from public.tenants...'
                : result?.headline}
            </p>
            {!loading && result?.detail && (
              <p className="text-xs text-on-surface-variant mt-1 max-w-3xl leading-relaxed">
                {result.detail}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void runCheck()}
          className="min-h-[40px] px-4 py-2 rounded-full border border-outline-variant/60 bg-surface-container-lowest hover:border-primary text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-primary ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Testing...' : 'Re-run Test'}</span>
        </button>
      </div>

      {/* Structured Diagnostic Details Row */}
      {result && !loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-outline-variant/30 text-xs">
          <div className="p-3 rounded-xl bg-surface-container-low/80">
            <p className="text-[11px] text-on-surface-variant">VITE_SUPABASE_URL</p>
            <p className="font-semibold text-on-surface mt-0.5 truncate">
              {result.urlConfigured ? result.host : 'Missing / Invalid'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-container-low/80">
            <p className="text-[11px] text-on-surface-variant">VITE_SUPABASE_ANON_KEY</p>
            <p
              className={`font-semibold mt-0.5 ${
                result.keyConfigured ? 'text-secondary' : 'text-error'
              }`}
            >
              {result.keyConfigured ? 'Configured (Public Key)' : 'Missing'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-container-low/80">
            <p className="text-[11px] text-on-surface-variant">Test Query (public.tenants)</p>
            <p className="font-semibold text-on-surface mt-0.5 tabular-nums">
              {result.testRecord
                ? result.testRecord.sampleSlug
                  ? `Record: ${result.testRecord.sampleSlug}`
                  : `${result.testRecord.rowCount} rows (RLS active)`
                : result.errorCode || 'Failed'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-container-low/80">
            <p className="text-[11px] text-on-surface-variant inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Last Checked
            </p>
            <p className="font-semibold text-on-surface mt-0.5 tabular-nums">
              {new Date(result.checkedAt).toLocaleTimeString('en-IN')}
              {result.latencyMs !== null ? ` · ${result.latencyMs} ms` : ''}
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
