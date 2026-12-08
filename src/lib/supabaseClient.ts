import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseConfigStatus() {
  const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

  let host: string | null = null;
  let validUrl = false;
  if (url) {
    try {
      const parsed = new URL(url);
      validUrl = parsed.protocol === 'https:';
      host = parsed.host;
    } catch {
      validUrl = false;
    }
  }

  const hasAnonKey = anonKey.length > 20;

  return {
    hasUrl: Boolean(url),
    validUrl,
    host,
    hasAnonKey,
    configured: validUrl && hasAnonKey,
  };
}

export function getSupabaseClient(): SupabaseClient | null {
  const status = getSupabaseConfigStatus();
  if (!status.configured) return null;

  if (!cachedClient) {
    const url = String(import.meta.env.VITE_SUPABASE_URL).trim();
    const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY).trim();
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }

  return cachedClient;
}

export interface SupabaseDiagnosticResult {
  status: 'connected' | 'error';
  headline: string;
  detail: string;
  latencyMs: number | null;
  checkedAt: string;
  host: string | null;
  urlConfigured: boolean;
  keyConfigured: boolean;
  testRecord: {
    table: string;
    rowCount: number;
    sampleSlug?: string;
    sampleName?: string;
    rlsFilteredNote?: boolean;
  } | null;
  errorCode?: string;
}

export async function runSupabaseConnectionDiagnostic(): Promise<SupabaseDiagnosticResult> {
  const cfg = getSupabaseConfigStatus();
  const checkedAt = new Date().toISOString();

  if (!cfg.configured) {
    const missing: string[] = [];
    if (!cfg.validUrl) missing.push('VITE_SUPABASE_URL');
    if (!cfg.hasAnonKey) missing.push('VITE_SUPABASE_ANON_KEY');

    return {
      status: 'error',
      headline: 'Not Connected — Missing Supabase Environment Keys',
      detail: `Add ${missing.join(' and ')} in your environment settings (using only the public anon key, never the service_role key), then restart the dev server.`,
      latencyMs: null,
      checkedAt,
      host: cfg.host,
      urlConfigured: cfg.validUrl,
      keyConfigured: cfg.hasAnonKey,
      testRecord: null,
      errorCode: 'ENV_MISSING',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      status: 'error',
      headline: 'Error — Could Not Initialize Supabase Client',
      detail: 'Verify that VITE_SUPABASE_URL is a valid https:// project URL.',
      latencyMs: null,
      checkedAt,
      host: cfg.host,
      urlConfigured: cfg.validUrl,
      keyConfigured: cfg.hasAnonKey,
      testRecord: null,
      errorCode: 'CLIENT_INIT_FAILED',
    };
  }

  const startedAt = performance.now();

  try {
    const { data, error } = await client
      .from('tenants')
      .select('id, slug, name')
      .limit(1);

    const latencyMs = Math.round(performance.now() - startedAt);

    if (error) {
      const code = error.code || 'SUPABASE_ERROR';
      const isMissingTable =
        code === '42P01' ||
        code === 'PGRST205' ||
        /Could not find the table/i.test(error.message);

      return {
        status: 'error',
        headline: isMissingTable
          ? 'Error — Connected to Project, but Phase 1 Schema Not Found'
          : 'Error — Supabase Test Query Failed',
        detail: isMissingTable
          ? 'Supabase responded, but the "tenants" table does not exist yet. Run supabase/migrations/001_phase1_requirements.sql in your Supabase SQL Editor and re-test.'
          : error.message || 'Unable to query Supabase test record.',
        latencyMs,
        checkedAt,
        host: cfg.host,
        urlConfigured: cfg.validUrl,
        keyConfigured: cfg.hasAnonKey,
        testRecord: null,
        errorCode: code,
      };
    }

    const firstRow = Array.isArray(data) && data.length > 0 ? data[0] : null;
    const rlsFilteredNote = !firstRow;

    return {
      status: 'connected',
      headline: firstRow
        ? 'Connected — Test Record Fetched Successfully'
        : 'Connected — Supabase Reachable (RLS Active)',
      detail: firstRow
        ? `Fetched test tenant "${firstRow.name}" (${firstRow.slug}) from public.tenants.`
        : 'Supabase responded cleanly to the "tenants" table query with 0 visible rows, which is expected when Row Level Security is enabled and no Supabase Auth user is signed in yet.',
      latencyMs,
      checkedAt,
      host: cfg.host,
      urlConfigured: cfg.validUrl,
      keyConfigured: cfg.hasAnonKey,
      testRecord: {
        table: 'public.tenants',
        rowCount: Array.isArray(data) ? data.length : 0,
        sampleSlug: firstRow?.slug,
        sampleName: firstRow?.name,
        rlsFilteredNote,
      },
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    return {
      status: 'error',
      headline: 'Error — Network Request to Supabase Failed',
      detail:
        err instanceof Error
          ? err.message
          : 'Could not reach the Supabase host. Verify VITE_SUPABASE_URL and network access.',
      latencyMs,
      checkedAt,
      host: cfg.host,
      urlConfigured: cfg.validUrl,
      keyConfigured: cfg.hasAnonKey,
      testRecord: null,
      errorCode: 'NETWORK_ERROR',
    };
  }
}
