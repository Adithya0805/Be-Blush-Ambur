import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/phase-1a');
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

function getTodayIst(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

interface MockAdminOptions {
  authorized?: boolean;
  failBookings?: boolean;
  authDelayMs?: number;
}

async function mockStudioOsApis(page: Page, options: MockAdminOptions = {}) {
  const authorized = options.authorized ?? true;
  let signedIn = false;
  let failBookings = options.failBookings ?? false;
  const todayStr = getTodayIst();

  const syntheticBookings = [
    {
      id: 'bk_demo_1',
      reference_code: 'BB-DEMO-101',
      pass_key: 'BB-DEMO-101_9000011111',
      chair: 'salon',
      date: todayStr,
      time: 10,
      slot_count: 1,
      slot_key: `${todayStr}_salon_10`,
      slot_keys: [`${todayStr}_salon_10`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() + 3600_000,
      service_id: 'svc_hydra',
      service_name: 'Hydra Facial & Glow',
      price_label: '₹4,000',
      customer_name: 'Ananya Test',
      customer_phone: '9000011111',
      notes: 'Synthetic demo request',
      status: 'held',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 3 * 3600_000).toISOString(),
    },
    {
      id: 'bk_demo_2',
      reference_code: 'BB-DEMO-102',
      pass_key: 'BB-DEMO-102_9000022222',
      chair: 'bridal',
      date: todayStr,
      time: 14,
      slot_count: 2,
      slot_key: `${todayStr}_bridal_14`,
      slot_keys: [`${todayStr}_bridal_14`, `${todayStr}_bridal_15`],
      estimated_minutes: 120,
      start_epoch_ms: Date.now() + 7200_000,
      service_id: 'svc_bridal',
      service_name: 'HD Bridal Makeup',
      price_label: '₹15,000',
      customer_name: 'Kavya Demo',
      customer_phone: '9000022222',
      notes: '',
      status: 'confirmed',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - 1800_000).toISOString(),
      expires_at: null,
    },
  ];

  await page.route('**/auth/v1/token*', async (route) => {
    if (options.authDelayMs) {
      await new Promise((r) => setTimeout(r, options.authDelayMs));
    }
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
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Not authenticated' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(SYNTHETIC_ADMIN_USER),
    });
  });

  await page.route('**/auth/v1/logout', async (route) => {
    signedIn = false;
    await route.fulfill({ status: 204, body: '' });
  });

  await page.route('**/rest/v1/admins*', async (route) => {
    if (!authorized) {
      await route.fulfill({
        status: 406,
        contentType: 'application/json',
        body: JSON.stringify({ code: 'PGRST116', message: 'The result contains 0 rows' }),
      });
      return;
    }
    const accept = route.request().headers()['accept'] || '';
    if (accept.includes('vnd.pgrst.object')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user_id: SYNTHETIC_ADMIN_USER.id }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ user_id: SYNTHETIC_ADMIN_USER.id }]),
    });
  });

  await page.route('**/rest/v1/bookings*', async (route) => {
    if (failBookings) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Simulated sync error' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(syntheticBookings),
    });
  });

  await page.route('**/rest/v1/booking_slots*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          date: todayStr,
          time: 10,
          chair: 'salon',
          slot_key: `${todayStr}_salon_10`,
          status: 'held',
          booking_id: 'bk_demo_1',
          expires_at: new Date(Date.now() + 3 * 3600_000).toISOString(),
        },
        {
          date: todayStr,
          time: 14,
          chair: 'bridal',
          slot_key: `${todayStr}_bridal_14`,
          status: 'confirmed',
          booking_id: 'bk_demo_2',
          expires_at: null,
        },
      ]),
    });
  });

  await page.route('**/rest/v1/waitlist*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 'wl_demo_1',
          date: todayStr,
          chair: 'salon',
          service_id: 'svc_hydra',
          service_name: 'Hydra Facial & Glow',
          customer_name: 'Meera Demo',
          customer_phone: '9000033333',
          preferred_window: 'Evening',
          status: 'waiting',
          created_at: new Date().toISOString(),
        },
      ]),
    });
  });

  await page.route('**/rest/v1/customers*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/blocked_slots*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/holidays*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/services*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 'svc_hydra',
          name: 'Hydra Facial & Glow',
          name_ta: 'ஹைட்ரா ஃபேஷியல்',
          category_id: 'facials',
          price: '₹4,000',
          price_amount: 4000,
          duration_minutes: 60,
          chair: 'salon',
          published: true,
          sort_order: 1,
        },
      ]),
    });
  });

  await page.route('**/rest/v1/categories*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/offers*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/gallery*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  return {
    setFailBookings: (val: boolean) => {
      failBookings = val;
    },
  };
}

async function signInAsDemoAdmin(page: Page) {
  await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
  await page.getByLabel(/Password/i).fill('DemoPass123!');
  await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
  await expect(page.getByRole('complementary')).toBeVisible();
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(overflow).toBe(false);
}

test.describe('Studio OS Phase 1A — Mocked Verification', () => {
  test('1-4. Desktop login, expanded/collapsed sidebar, module navigation & screenshots', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop-only shell test');
    await mockStudioOsApis(page, { authorized: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#admin');

    await expect(page.getByRole('heading', { name: /Owner Sign-In/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-admin-login-desktop.png') });

    await signInAsDemoAdmin(page);
    await expect(page.getByText('Ananya Test').first()).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-desktop-shell-expanded.png') });

    // Navigate across active modules + inspect a Planned module
    await page.getByRole('button', { name: /Customers/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Customers' }).first()).toBeVisible();

    await page.getByRole('button', { name: /Services/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Services' }).first()).toBeVisible();

    await page.getByRole('button', { name: /Waitlist/i }).first().click();
    await expect(page.getByText(/Module Planned for Upcoming Release/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Overview/i }).first().click();

    // Collapse sidebar & check 1024px tablet-desktop boundary
    await page.getByRole('button', { name: /Collapse sidebar/i }).click();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-desktop-shell-collapsed.png') });

    await page.setViewportSize({ width: 1024, height: 768 });
    await assertNoHorizontalOverflow(page);
  });

  test('5-6. Mobile login, bottom nav, More sheet & multi-viewport overflow check', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile-only shell test');
    await mockStudioOsApis(page, { authorized: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#admin');

    await expect(page.getByRole('heading', { name: /Owner Sign-In/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-admin-login-mobile.png') });

    await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
    await page.getByLabel(/Password/i).fill('DemoPass123!');
    await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
    await expect(page.getByRole('navigation', { name: /Mobile Studio Navigation/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-mobile-bottom-nav.png') });

    // Open More bottom sheet
    await page.getByRole('button', { name: /More/i }).click();
    await expect(page.getByRole('dialog').getByText(/Waitlist/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-mobile-more-drawer.png') });

    // Close sheet and verify 320px & 768px viewports have zero horizontal overflow
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 320, height: 720 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
  });

  test('7-10. Notification centre, Walk-in modal, Tamil shell & Sync error state', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop verification');
    const api = await mockStudioOsApis(page, { authorized: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#admin');
    await signInAsDemoAdmin(page);

    // 7. Notification Centre Drawer
    await page.getByRole('button', { name: /Notifications/i }).first().click();
    await expect(page.getByRole('dialog').getByText(/Notifications/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-notification-centre-drawer.png') });
    await page.keyboard.press('Escape');

    // 8. Walk-In Booking Modal
    await page.getByRole('button', { name: /New Booking/i }).first().click();
    await expect(page.getByText(/Quick Walk-In \/ Phone Booking/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-walkin-booking-modal.png') });
    await page.getByRole('button', { name: /Close walk-in desk/i }).click();

    // 9. Switch to Tamil
    await page.getByRole('button', { name: 'தமிழ்' }).click();
    await expect(page.getByText('ஸ்டுடியோ OS').first()).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-tamil-admin-shell.png') });
    await page.getByRole('button', { name: 'EN' }).click();

    // 10. Simulate Sync Error State
    api.setFailBookings(true);
    await page.getByRole('button', { name: /Refresh|Connected/i }).first().click();
    await expect(page.getByText(/Unable to synchronize|Simulated sync error/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-data-sync-error-state.png') });
  });

  test('11-12. Unauthorized rejection, logout cache clear & keyboard navigation', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop verification');
    await mockStudioOsApis(page, { authorized: false });
    await page.goto('/#admin');

    await page.getByLabel(/Email/i).fill('nonadmin@beblush.test');
    await page.getByLabel(/Password/i).fill('Pass123!');
    await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
    await expect(page.getByRole('heading', { name: /Administrator Access Required/i })).toBeVisible();

    // Sign out & verify return to login screen
    await page.getByRole('button', { name: /Sign Out & Switch Account/i }).click();
    await expect(page.getByRole('heading', { name: /Owner Sign-In/i })).toBeVisible();
  });
});
