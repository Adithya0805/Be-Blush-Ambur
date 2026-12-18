import { defineConfig, devices } from '@playwright/test';
import { loadStagingEnv } from './src/lib/stagingEnv';

const staging = loadStagingEnv(process.cwd());
if (!staging.configured) {
  throw new Error(
    'BLOCKED: .env.test.local is missing or incomplete. Refusing to run live staging E2E against production.'
  );
}

export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.live\.spec\.ts/,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop-staging',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile-staging',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: 'npx.cmd vite --port 3100 --strictPort',
    url: 'http://localhost:3100',
    reuseExistingServer: false,
    timeout: 45_000,
    env: {
      ...process.env,
      VITE_SUPABASE_URL: staging.supabaseUrl,
      VITE_SUPABASE_ANON_KEY: staging.supabaseAnonKey,
      SUPABASE_URL: staging.supabaseUrl,
      SUPABASE_SERVICE_ROLE_KEY: staging.serviceRoleKey,
    },
  },
});
