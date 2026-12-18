import fs from 'node:fs';
import path from 'node:path';

export interface StagingEnvConfig {
  configured: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  serviceRoleKey: string;
  stagingRef: string;
  adminEmail: string;
  adminPassword: string;
  nonAdminEmail: string;
  nonAdminPassword: string;
  has008Live: boolean;
}

export function parseEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const out: Record<string, string> = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

export function extractSupabaseProjectRef(url: string): string {
  const match = url.trim().match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/i);
  return match ? match[1].toLowerCase() : '';
}

export function assertSafeStagingEnv(
  testEnv: Record<string, string>,
  prodEnv: Record<string, string>
): StagingEnvConfig {
  const supabaseUrl = (testEnv.VITE_SUPABASE_URL || '').trim();
  const supabaseAnonKey = (testEnv.VITE_SUPABASE_ANON_KEY || '').trim();
  const serviceRoleKey = (testEnv.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const expectedRef = (testEnv.STAGING_SUPABASE_REF || '').trim().toLowerCase();
  const adminEmail = (testEnv.TEST_ADMIN_EMAIL || '').trim();
  const adminPassword = (testEnv.TEST_ADMIN_PASSWORD || '').trim();
  const nonAdminEmail = (testEnv.TEST_NON_ADMIN_EMAIL || '').trim();
  const nonAdminPassword = (testEnv.TEST_NON_ADMIN_PASSWORD || '').trim();
  const has008Live = testEnv.TEST_008_LIVE === 'true';

  if (!supabaseUrl && !supabaseAnonKey) {
    return {
      configured: false,
      supabaseUrl: '',
      supabaseAnonKey: '',
      serviceRoleKey: '',
      stagingRef: '',
      adminEmail: '',
      adminPassword: '',
      nonAdminEmail: '',
      nonAdminPassword: '',
      has008Live: false,
    };
  }

  const stagingRef = extractSupabaseProjectRef(supabaseUrl);
  if (!stagingRef) {
    throw new Error('BLOCKED: Staging VITE_SUPABASE_URL must be a valid https://<ref>.supabase.co URL.');
  }

  const prodUrl = (prodEnv.VITE_SUPABASE_URL || '').trim();
  const prodRef = extractSupabaseProjectRef(prodUrl);
  if (prodRef && stagingRef === prodRef) {
    throw new Error(
      `SAFETY ABORT: Staging project ref (${stagingRef}) matches production (.env.local). Live tests refused.`
    );
  }
  if (prodUrl && supabaseUrl.replace(/\/+$/, '') === prodUrl.replace(/\/+$/, '')) {
    throw new Error('SAFETY ABORT: Staging URL matches production URL in .env.local. Live tests refused.');
  }

  if (!expectedRef || expectedRef !== stagingRef) {
    throw new Error(
      `SAFETY ABORT: STAGING_SUPABASE_REF (${expectedRef || 'unset'}) must explicitly match staging URL ref (${stagingRef}).`
    );
  }

  return {
    configured: true,
    supabaseUrl,
    supabaseAnonKey,
    serviceRoleKey,
    stagingRef,
    adminEmail,
    adminPassword,
    nonAdminEmail,
    nonAdminPassword,
    has008Live,
  };
}

export function loadStagingEnv(rootDir: string = process.cwd()): StagingEnvConfig {
  const testEnvPath = path.resolve(rootDir, '.env.test.local');
  const prodEnvPath = path.resolve(rootDir, '.env.local');
  const testEnv = parseEnvFile(testEnvPath);
  const prodEnv = parseEnvFile(prodEnvPath);
  return assertSafeStagingEnv(testEnv, prodEnv);
}
