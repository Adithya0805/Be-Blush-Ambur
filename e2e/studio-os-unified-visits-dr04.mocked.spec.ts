import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/dr-04');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const SYNTHETIC_ADMIN_USER = {
  id: '00000000-0000-0000-0000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'owner.demo@beblush.test',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { name: 'Studio Owner Demo' },
  created_at: '2026-01-01T00:00:00.000Z',
};

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
] as const;

async function mockStudioApis(page: Page) {
  const visitApiCalls: string[] = [];
  let signedIn = false;

  page.on('request', (req) => {
    const url = req.url();
    if (
      url.includes('/rest/v1/visits') ||
      url.includes('/rest/v1/visit_items') ||
      url.includes('/rpc/admin_register_visit_atomic') ||
      url.includes('/rpc/admin_confirm_visit_payment') ||
      url.includes('/rpc/admin_transition_visit_lifecycle')
    ) {
      visitApiCalls.push(`${req.method()} ${url}`);
    }
  });

  await page.route('**/auth/v1/token*', async (route) => {
    signedIn = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'mock-jwt-token',
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: 'mock-refresh-token',
        user: SYNTHETIC_ADMIN_USER,
      }),
    });
  });

  await page.route('**/auth/v1/user', async (route) => {
    if (!signedIn) {
      await route.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(SYNTHETIC_ADMIN_USER),
    });
  });

  await page.route('**/rest/v1/admins*', async (route) => {
    const accept = route.request().headers()['accept'] || '';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        accept.includes('vnd.pgrst.object')
          ? { user_id: SYNTHETIC_ADMIN_USER.id }
          : [{ user_id: SYNTHETIC_ADMIN_USER.id }]
      ),
    });
  });

  for (const table of [
    'bookings',
    'booking_slots',
    'waitlist',
    'customers',
    'blocked_slots',
    'holidays',
    'services',
    'categories',
    'offers',
    'gallery',
  ]) {
    await page.route(`**/rest/v1/${table}*`, async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
  }

  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ id: 'default', studio_name: 'BE BLUSH' }]),
    });
  });

  return { visitApiCalls };
}

async function signIn(page: Page) {
  await page.goto('/#admin');
  await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
  await page.getByLabel(/Password/i).fill('DemoPass123!');
  await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
  await expect(page.getByRole('button', { name: /New Visit|புதிய வருகை/i }).first()).toBeVisible();
}

test.describe('Studio OS DR-04 — Flag-Disabled Regression & Visits Module UI', () => {
  test('1. Default flag OFF blocks live visit calls, shows honest gate, and opens DR-02 preview', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop & full viewport check');
    const { visitApiCalls } = await mockStudioApis(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);

    // Navigate to Visits module via sidebar
    await page.getByRole('complementary').getByRole('button', { name: /^Visits$/i }).click();
    await expect(page.getByText(/Unified Visits Is Disabled/i)).toBeVisible();
    await expect(page.getByText(/VITE_ENABLE_UNIFIED_VISITS=true/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-visits-flag-off.png') });

    // Confirm zero live DR-04 visit RPCs/tables were touched
    expect(visitApiCalls).toEqual([]);

    // Button cleanly opens the DR-02 synthetic preview drawer
    await page.getByRole('button', { name: /Open DR-02 Visit Preview/i }).click();
    await expect(page.getByRole('dialog', { name: /New Customer Visit/i })).toBeVisible();
    await page.keyboard.press('Escape');

    // Tamil & responsive overflow matrix (320/360/390/430/768/1440)
    await page.getByRole('button', { name: /தமிழ்/i }).first().click();
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Visits flag-off overflow at ${vp.width}px`).toBeLessThanOrEqual(1);
      if (vp.width === 390) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-visits-ta.png') });
      }
    }
  });
});
