import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/phase-1d');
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

async function mockPhase1DApis(page: Page) {
  let failCalendar = false;
  let holidayMode = false;
  const todayStr = getTodayIst();
  const currentHour = getCurrentIstHour();
  const spanStart = Math.min(18, Math.max(10, currentHour + 1));

  const bookings = [
    {
      id: 'bk_d_span',
      reference_code: 'BB-401',
      pass_key: 'BB-401_9000011111',
      chair: 'salon',
      date: todayStr,
      time: spanStart,
      slot_count: 3,
      slot_key: `${todayStr}_salon_${spanStart}`,
      slot_keys: [
        `${todayStr}_salon_${spanStart}`,
        `${todayStr}_salon_${spanStart + 1}`,
        `${todayStr}_salon_${spanStart + 2}`,
      ],
      estimated_minutes: 180,
      start_epoch_ms: Date.now() + 3600_000,
      service_id: 'svc_keratin',
      service_name: 'Keratin Smooth Therapy',
      price_label: '₹4,500',
      customer_name: 'Ananya Multi-Hour',
      customer_phone: '9000011111',
      notes: '3-hour continuous block demo',
      status: 'confirmed',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date().toISOString(),
      expires_at: null,
    },
    {
      id: 'bk_d_bridal',
      reference_code: 'BB-402',
      pass_key: 'BB-402_9000022222',
      chair: 'bridal',
      date: todayStr,
      time: 10,
      slot_count: 2,
      slot_key: `${todayStr}_bridal_10`,
      slot_keys: [`${todayStr}_bridal_10`, `${todayStr}_bridal_11`],
      estimated_minutes: 120,
      start_epoch_ms: Date.now() + 7200_000,
      service_id: 'svc_bridal',
      service_name: 'HD Bridal Makeup',
      price_label: '₹15,000',
      customer_name: 'Kavya Bridal',
      customer_phone: '9000022222',
      notes: '',
      status: 'held',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 45 * 60_000).toISOString(),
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

  await page.route('**/rest/v1/bookings*', async (route) => {
    if (failCalendar) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Calendar bookings sync failed' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(bookings),
    });
  });

  await page.route('**/rest/v1/booking_slots*', async (route) => {
    if (failCalendar) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Slot locks sync failed' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/rest/v1/blocked_slots*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/rest/v1/site_settings*', async (route) => {
    const accept = route.request().headers()['accept'] || '';
    const row = { id: 'default', published: true, studio_name: 'BE BLUSH' };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(accept.includes('vnd.pgrst.object') ? row : [row]),
    });
  });

  await page.route('**/rest/v1/holidays*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        holidayMode
          ? [{ date: todayStr, chair_scope: 'all', label: 'Festival Closure', published: true }]
          : []
      ),
    });
  });

  for (const tbl of ['waitlist', 'customers', 'services', 'categories', 'offers', 'gallery']) {
    await page.route(`**/rest/v1/${tbl}*`, async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
  }

  return {
    setFailCalendar: (v: boolean) => {
      failCalendar = v;
    },
    setHolidayMode: (v: boolean) => {
      holidayMode = v;
    },
  };
}

async function signInAndOpenCalendar(page: Page) {
  await page.goto('/#admin');
  await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
  await page.getByLabel(/Password/i).fill('DemoPass123!');
  await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
  await expect(page.getByText(/Estimated Booking Value/i)).toBeVisible();
  await page.getByRole('button', { name: /View Calendar/i }).first().click();
  await expect(page.getByRole('heading', { name: /Live Studio Calendar/i })).toBeVisible();
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow).toBe(false);
}

test.describe('Studio OS Phase 1D — Live Studio Calendar', () => {
  test('Desktop Day/Week/Month views, multi-hour span, details drawer, quick booking, block dialog, holiday & error states', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop Phase 1D suite');
    const api = await mockPhase1DApis(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAndOpenCalendar(page);

    // Ensure Day view
    await page.getByRole('button', { name: 'Day', exact: true }).click();
    await expect(page.getByText('Ananya Multi-Hour')).toBeVisible();
    await expect(page.getByText(/3 hrs/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 01: Desktop Day View
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-desktop-day-view.png') });

    // 04: Multi-hour appointment block screenshot
    const multiBlock = page.getByRole('button', { name: /Ananya Multi-Hour/i });
    await multiBlock.screenshot({ path: path.join(SCREENSHOT_DIR, '04-multi-hour-appointment.png') });

    // 05: Calendar Appointment Details Drawer (with Reschedule disabled)
    await multiBlock.click();
    const drawer = page.getByRole('dialog', { name: /Appointment Details/i });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('button', { name: /Reschedule/i })).toBeDisabled();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-calendar-appointment-details.png') });
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // 06: Quick Booking Modal from available slot
    const bookSlotBtn = page.getByRole('button', { name: /Book slot/i }).first();
    if (await bookSlotBtn.isVisible()) {
      await bookSlotBtn.click();
    } else {
      await page.getByRole('button', { name: /New Booking/i }).first().click();
    }
    await expect(page.getByText(/Quick Walk-In \/ Phone Booking/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-quick-booking-modal.png') });
    await page.getByRole('button', { name: /Close walk-in desk/i }).click();

    // 07: Block / Unblock Time Dialog
    await page.getByRole('button', { name: /Block \/ Unblock/i }).click();
    const blockDialog = page.getByRole('dialog', { name: /Manage Blocked Hours/i });
    await expect(blockDialog).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-block-time-dialog.png') });
    await page.keyboard.press('Escape');

    // 02: Desktop Week View
    await page.getByRole('button', { name: 'Week', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Day', exact: true }).last()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-desktop-week-view.png') });

    // 03: Desktop Month View
    await page.getByRole('button', { name: 'Month', exact: true }).click();
    await expect(page.getByText(/Sun|Mon/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-desktop-month-view.png') });

    await page.setViewportSize({ width: 1024, height: 768 });
    await assertNoHorizontalOverflow(page);
  });

  test('Desktop Holiday State & Calendar Sync Error State', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop Phase 1D holiday/error suite');
    const api = await mockPhase1DApis(page);
    api.setHolidayMode(true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAndOpenCalendar(page);

    // 11: Holiday State
    await page.getByRole('button', { name: 'Day', exact: true }).click();
    await expect(page.getByText(/Holiday Closure/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-holiday-state.png') });

    // 12: Calendar Sync Error State
    api.setFailCalendar(true);
    await page.getByRole('button', { name: 'Refresh', exact: true }).last().click();
    await expect(page.getByText(/Calendar synchronization failed/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12-calendar-sync-error.png') });
  });

  test('Mobile Agenda view, date picker, Tamil calendar & viewport matrix', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile Phase 1D suite');
    await mockPhase1DApis(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#admin');
    await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
    await page.getByLabel(/Password/i).fill('DemoPass123!');
    await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
    await expect(page.getByRole('navigation', { name: /Mobile Studio Navigation/i })).toBeVisible();

    await page
      .getByRole('navigation', { name: /Mobile Studio Navigation/i })
      .getByRole('button', { name: /Calendar/i })
      .click();
    await expect(page.getByText('Ananya Multi-Hour')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 08: Mobile Agenda View
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-mobile-agenda.png') });

    // 09: Mobile Date Picker focused
    const dateInput = page.locator('input[type="date"]').first();
    await dateInput.focus();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-mobile-date-picker.png') });

    // 10: Tamil Calendar
    await page.getByRole('button', { name: 'தமிழ்' }).click();
    await expect(page.getByRole('heading', { name: /நேரடி ஸ்டுடியோ நாட்காட்டி/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-tamil-calendar.png') });

    await page.setViewportSize({ width: 320, height: 720 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
  });
});
