import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/phase-1b');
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

function getIstDateOffset(deltaDays: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + deltaDays * 86_400_000));
}

function getCurrentIstHour(): number {
  const h = Number.parseInt(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hour12: false,
    }).format(new Date()),
    10
  );
  return h === 24 ? 0 : h;
}

interface MockPhase1BOptions {
  empty?: boolean;
  failWaitlist?: boolean;
}

async function mockPhase1BApis(page: Page, options: MockPhase1BOptions = {}) {
  let empty = options.empty ?? false;
  let failWaitlist = options.failWaitlist ?? false;
  const todayStr = getTodayIst();
  const yesterdayStr = getIstDateOffset(-1);
  const currentHour = getCurrentIstHour();
  const upcomingHour = Math.min(20, Math.max(10, currentHour + 2));

  const bookings = [
    {
      id: 'bk_expiring_1',
      reference_code: 'BB-DEMO-201',
      pass_key: 'BB-DEMO-201_9000011111',
      chair: 'salon',
      date: todayStr,
      time: Math.min(20, Math.max(10, currentHour + 1)),
      slot_count: 1,
      slot_key: `${todayStr}_salon_${Math.min(20, Math.max(10, currentHour + 1))}`,
      slot_keys: [`${todayStr}_salon_${Math.min(20, Math.max(10, currentHour + 1))}`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() + 3600_000,
      service_id: 'svc_hydra',
      service_name: 'Hydra Facial & Glow',
      price_label: '₹4,000',
      customer_name: 'Ananya Test',
      customer_phone: '9000011111',
      notes: 'Synthetic expiring hold',
      status: 'held',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 20 * 60_000).toISOString(),
    },
    {
      id: 'bk_confirmed_next',
      reference_code: 'BB-DEMO-202',
      pass_key: 'BB-DEMO-202_9000022222',
      chair: 'bridal',
      date: todayStr,
      time: upcomingHour,
      slot_count: 2,
      slot_key: `${todayStr}_bridal_${upcomingHour}`,
      slot_keys: [`${todayStr}_bridal_${upcomingHour}`, `${todayStr}_bridal_${upcomingHour + 1}`],
      estimated_minutes: 120,
      start_epoch_ms: Date.now() + 7200_000,
      service_id: 'svc_bridal',
      service_name: 'HD Bridal Makeup',
      price_label: '₹15,000',
      customer_name: 'Kavya Demo',
      customer_phone: '9000022222',
      notes: 'Prefers soft neutral finish',
      status: 'confirmed',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - 3600_000).toISOString(),
      expires_at: null,
    },
    {
      id: 'bk_completed_today',
      reference_code: 'BB-DEMO-203',
      pass_key: 'BB-DEMO-203_9000033333',
      chair: 'salon',
      date: todayStr,
      time: 9,
      slot_count: 1,
      slot_key: `${todayStr}_salon_9`,
      slot_keys: [`${todayStr}_salon_9`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() - 7200_000,
      service_id: 'svc_hair',
      service_name: 'Hair Spa & Trim',
      price_label: '₹1,500',
      customer_name: 'Divya Sample',
      customer_phone: '9000033333',
      notes: '',
      status: 'completed',
      source: 'walkin',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - 10_800_000).toISOString(),
      expires_at: null,
    },
    {
      id: 'bk_yesterday',
      reference_code: 'BB-DEMO-199',
      pass_key: 'BB-DEMO-199_9000044444',
      chair: 'salon',
      date: yesterdayStr,
      time: 11,
      slot_count: 1,
      slot_key: `${yesterdayStr}_salon_11`,
      slot_keys: [`${yesterdayStr}_salon_11`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() - 86_400_000,
      service_id: 'svc_hair',
      service_name: 'Hair Spa & Trim',
      price_label: '₹1,500',
      customer_name: 'Meera Sample',
      customer_phone: '9000044444',
      notes: '',
      status: 'completed',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - 90_000_000).toISOString(),
      expires_at: null,
    },
  ];

  await page.route('**/auth/v1/token*', async (route) => {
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
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(SYNTHETIC_ADMIN_USER),
    });
  });

  await page.route('**/auth/v1/logout', async (route) => {
    await route.fulfill({ status: 204, body: '' });
  });

  await page.route('**/rest/v1/admins*', async (route) => {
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
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(empty ? [] : bookings),
    });
  });

  await page.route('**/rest/v1/booking_slots*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        empty
          ? []
          : [
              {
                date: todayStr,
                time: upcomingHour,
                chair: 'bridal',
                slot_key: `${todayStr}_bridal_${upcomingHour}`,
                status: 'confirmed',
                booking_id: 'bk_confirmed_next',
                expires_at: null,
              },
            ]
      ),
    });
  });

  await page.route('**/rest/v1/waitlist*', async (route) => {
    if (failWaitlist) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Waitlist channel temporarily unreachable' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        empty
          ? []
          : [
              {
                id: 'wl_demo_1',
                date: todayStr,
                chair: 'salon',
                service_id: 'svc_hydra',
                service_name: 'Hydra Facial & Glow',
                price_label: '₹4,000',
                estimated_minutes: 60,
                slot_count: 1,
                customer_name: 'Priya Waitlist',
                customer_phone: '9000055555',
                preferred_window: 'evening',
                notes: '',
                status: 'waiting',
                created_at: new Date().toISOString(),
              },
            ]
      ),
    });
  });

  await page.route('**/rest/v1/rpc/admin_confirm_booking*', async (route) => {
    bookings[0] = { ...bookings[0], status: 'confirmed', expires_at: null };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(bookings[0]),
    });
  });

  for (const tbl of ['customers', 'blocked_slots', 'holidays', 'categories', 'site_settings', 'offers', 'gallery']) {
    await page.route(`**/rest/v1/${tbl}*`, async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
  }

  await page.route('**/rest/v1/services*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  return {
    setEmpty: (val: boolean) => {
      empty = val;
    },
    setFailWaitlist: (val: boolean) => {
      failWaitlist = val;
    },
  };
}

async function signIn(page: Page) {
  await page.goto('/#admin');
  await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
  await page.getByLabel(/Password/i).fill('DemoPass123!');
  await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
  await expect(page.getByText(/Estimated Booking Value/i)).toBeVisible();
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow).toBe(false);
}

test.describe('Studio OS Phase 1B — Live Business Command Centre', () => {
  test('1-4 & 8-10. Desktop overview, Action Centre, Availability, Weekly chart, Details dialog focus trap & error states', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop-only Phase 1B test');
    const api = await mockPhase1BApis(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);

    await expect(page.getByText(/Ananya Test/i).first()).toBeVisible();
    await expect(page.getByText(/Kavya Demo/i).first()).toBeVisible();
    await expect(page.getByText(/₹16,500/)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 01: Full desktop Business Overview
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-desktop-business-overview.png') });

    // 02: Action Centre section
    const actionCentre = page.locator('div.studio-os-card', { hasText: 'Action Centre' }).first();
    await actionCentre.scrollIntoViewIfNeeded();
    await actionCentre.screenshot({ path: path.join(SCREENSHOT_DIR, '02-desktop-action-centre.png') });

    // 03: Live Studio Availability section
    const availabilityCard = page
      .locator('div.studio-os-card', { hasText: 'Live Studio Availability' })
      .first();
    await availabilityCard.scrollIntoViewIfNeeded();
    await availabilityCard.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-desktop-studio-availability.png'),
    });

    // 04: 7-Day Appointment Summary section
    const weeklyCard = page
      .locator('div.studio-os-card', { hasText: '7-Day Appointment Summary' })
      .first();
    await weeklyCard.scrollIntoViewIfNeeded();
    await weeklyCard.screenshot({ path: path.join(SCREENSHOT_DIR, '04-weekly-performance.png') });

    // 10: Appointment Details dialog + keyboard focus trap & inert background verification
    const detailsTrigger = actionCentre.getByRole('button', { name: /Details/i }).first();
    await detailsTrigger.click();
    const dialog = page.getByRole('dialog', { name: /Appointment Details/i });
    await expect(dialog).toBeVisible();
    const shellInert = await page.evaluate(() =>
      document.getElementById('studio-os-shell-root')?.hasAttribute('inert')
    );
    expect(shellInert).toBe(true);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-appointment-details.png') });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Confirm pending booking from Action Centre
    await actionCentre.getByRole('button', { name: /Confirm/i }).first().click();
    await expect(page.getByText(/Confirmed/i).first()).toBeVisible();

    // 09: Partial synchronization failure (waitlist fails while bookings succeeds)
    api.setFailWaitlist(true);
    await page.getByRole('button', { name: /Refresh|Connected/i }).first().click();
    await expect(page.getByText(/Unable to synchronize|Waitlist channel/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-partial-sync-error.png') });

    // 08: Empty dashboard state
    api.setFailWaitlist(false);
    api.setEmpty(true);
    await page.getByRole('button', { name: /Refresh|Unable to synchronize/i }).first().click();
    await expect(page.getByText(/All caught up/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-empty-dashboard.png') });

    // Check 1024px desktop boundary
    await page.setViewportSize({ width: 1024, height: 768 });
    await assertNoHorizontalOverflow(page);
  });

  test('5-7. Mobile overview, Action Centre, Tamil overview & viewport matrix', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile-only Phase 1B test');
    await mockPhase1BApis(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page);

    await expect(page.getByRole('navigation', { name: /Mobile Studio Navigation/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 05: Mobile viewport overview with sticky bottom nav visible
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-mobile-overview.png') });

    // 06: Mobile Action Centre scrolled into view
    await page.getByRole('heading', { name: 'Action Centre' }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-mobile-action-centre.png') });

    // 07: Mobile Tamil overview
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('button', { name: 'தமிழ்' }).click();
    await expect(page.getByText('நடவடிக்கை மையம்')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-mobile-tamil-overview.png') });

    // 320px & 768px zero horizontal overflow check
    await page.setViewportSize({ width: 320, height: 720 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
  });
});
