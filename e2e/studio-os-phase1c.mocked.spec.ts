import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/phase-1c');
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

async function mockPhase1CApis(page: Page) {
  let emptyMode = false;
  let failDirectory = false;
  let rejectConfirm = false;
  const todayStr = getTodayIst();
  const currentHour = getCurrentIstHour();
  const nextHour = Math.min(20, Math.max(10, currentHour + 1));

  // Build 220 synthetic bookings so >200 pagination is tested cleanly
  const allRows = [
    {
      id: 'bk_c_1',
      reference_code: 'BB-301',
      pass_key: 'BB-301_9000011111',
      chair: 'salon',
      date: todayStr,
      time: nextHour,
      slot_count: 1,
      slot_key: `${todayStr}_salon_${nextHour}`,
      slot_keys: [`${todayStr}_salon_${nextHour}`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() + 3600_000,
      service_id: 'svc_hydra',
      service_name: 'Hydra Facial & Glow',
      price_label: '₹4,000',
      customer_name: 'Ananya Test',
      customer_phone: '9000011111',
      notes: 'Synthetic expiring hold note',
      status: 'held',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 20 * 60_000).toISOString(),
    },
    {
      id: 'bk_c_2',
      reference_code: 'BB-302',
      pass_key: 'BB-302_9000022222',
      chair: 'bridal',
      date: todayStr,
      time: Math.min(20, nextHour + 1),
      slot_count: 1,
      slot_key: `${todayStr}_bridal_${Math.min(20, nextHour + 1)}`,
      slot_keys: [`${todayStr}_bridal_${Math.min(20, nextHour + 1)}`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() + 7200_000,
      service_id: 'svc_bridal',
      service_name: 'HD Bridal Makeup',
      price_label: '₹15,000',
      customer_name: 'Kavya Demo',
      customer_phone: '9000022222',
      notes: '',
      status: 'confirmed',
      source: 'walkin',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - 3600_000).toISOString(),
      expires_at: null,
    },
    ...Array.from({ length: 218 }, (_, i) => ({
      id: `bk_bulk_${i + 3}`,
      reference_code: `BB-${303 + i}`,
      pass_key: `BB-${303 + i}_9000033333`,
      chair: i % 2 === 0 ? 'salon' : 'bridal',
      date: todayStr,
      time: 10 + (i % 8),
      slot_count: 1,
      slot_key: `${todayStr}_${i % 2 === 0 ? 'salon' : 'bridal'}_${10 + (i % 8)}`,
      slot_keys: [`${todayStr}_${i % 2 === 0 ? 'salon' : 'bridal'}_${10 + (i % 8)}`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() + 10_800_000,
      service_id: 'svc_hair',
      service_name: 'Hair Spa & Trim',
      price_label: '₹1,500',
      customer_name: `Guest Sample ${i + 3}`,
      customer_phone: '9000033333',
      notes: '',
      status: i % 3 === 0 ? 'completed' : 'confirmed',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - (i + 2) * 60_000).toISOString(),
      expires_at: null,
    })),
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
    const method = route.request().method();
    if (method === 'PATCH') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ id: 'bk_c_2' }]),
      });
      return;
    }
    if (failDirectory) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Directory sync error' }),
      });
      return;
    }
    if (emptyMode) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'Content-Range': '*/0' },
        body: JSON.stringify([]),
      });
      return;
    }

    const url = new URL(route.request().url());
    const statusEq = url.searchParams.get('status')?.replace('eq.', '');
    const chairEq = url.searchParams.get('chair')?.replace('eq.', '');
    const orRaw = url.searchParams.get('or') || '';
    let filtered = allRows;
    if (statusEq) filtered = filtered.filter((r) => r.status === statusEq);
    if (chairEq) filtered = filtered.filter((r) => r.chair === chairEq);
    if (orRaw && !orRaw.includes('status.eq.held')) {
      const m = orRaw.match(/ilike\.%([^%]+)%/i);
      const q = (m?.[1] || '').toLowerCase();
      if (q) {
        filtered = filtered.filter(
          (r) =>
            r.customer_name.toLowerCase().includes(q) ||
            r.reference_code.toLowerCase().includes(q) ||
            r.service_name.toLowerCase().includes(q) ||
            r.customer_phone.includes(q)
        );
      }
    }
    const offsetParam = url.searchParams.get('offset');
    const limitParam = url.searchParams.get('limit');
    const from = offsetParam ? Number.parseInt(offsetParam, 10) : 0;
    const limit = limitParam ? Number.parseInt(limitParam, 10) : 25;
    const slice = filtered.slice(from, from + limit);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: {
        'Content-Range': `${from}-${from + Math.max(0, slice.length - 1)}/${filtered.length}`,
        'Access-Control-Expose-Headers': 'Content-Range',
      },
      body: JSON.stringify(slice),
    });
  });

  await page.route('**/rest/v1/booking_slots*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/rpc/admin_confirm_booking*', async (route) => {
    if (rejectConfirm) {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Server rejected: slot conflict detected.' }),
      });
      return;
    }
    allRows[0] = { ...allRows[0], status: 'confirmed', expires_at: null };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(allRows[0]),
    });
  });

  for (const tbl of ['waitlist', 'customers', 'blocked_slots', 'holidays', 'services', 'categories', 'site_settings', 'offers', 'gallery']) {
    await page.route(`**/rest/v1/${tbl}*`, async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
  }

  return {
    setEmpty: (v: boolean) => {
      emptyMode = v;
    },
    setFailDirectory: (v: boolean) => {
      failDirectory = v;
    },
    setRejectConfirm: (v: boolean) => {
      rejectConfirm = v;
    },
  };
}

async function signInAndOpenAppointments(page: Page) {
  await page.goto('/#admin');
  await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
  await page.getByLabel(/Password/i).fill('DemoPass123!');
  await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
  await expect(page.getByText(/Estimated Booking Value/i)).toBeVisible();
  await page.getByRole('button', { name: /View All Appointments/i }).click();
  await expect(page.getByRole('heading', { name: 'Appointments' }).first()).toBeVisible();
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow).toBe(false);
}

test.describe('Studio OS Phase 1C — Appointment Command Centre', () => {
  test('Desktop appointments, >200 pagination, search/filters, drawer, reschedule, server-reject & error states', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop Phase 1C suite');
    const api = await mockPhase1CApis(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAndOpenAppointments(page);

    await expect(page.getByText(/Showing 1–25 of 220/i)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 01: Desktop appointments table
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-desktop-appointments.png') });

    // 05: Pending expiry badge state
    const firstRowBadge = page.locator('tbody tr').first();
    await expect(firstRowBadge.getByText(/20m left|19m left/i)).toBeVisible();
    await firstRowBadge.screenshot({ path: path.join(SCREENSHOT_DIR, '05-pending-expiry-state.png') });

    // Pagination Next -> page 2
    await page.getByRole('button', { name: /Next/i }).click();
    await expect(page.getByText(/Showing 26–50 of 220/i)).toBeVisible();
    await page.getByRole('button', { name: /Previous/i }).click();
    await expect(page.getByText(/Showing 1–25 of 220/i)).toBeVisible();

    // 02: Search + status filter
    await page.getByLabel(/Search name, phone, ref/i).fill('Kavya');
    await page.getByLabel(/All Statuses/i).selectOption('confirmed');
    await expect(page.getByText(/BB-302/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-desktop-filtered-appointments.png') });

    // 04: Reschedule dialog
    await page.getByRole('button', { name: /Reschedule/i }).first().click();
    const rescheduleDialog = page.getByRole('dialog', { name: /Reschedule Appointment/i });
    await expect(rescheduleDialog).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-reschedule-dialog.png') });
    await page.keyboard.press('Escape');
    await expect(rescheduleDialog).toBeHidden();

    // Clear filters & open Details drawer (03)
    await page.getByRole('button', { name: /Clear filters/i }).click();
    await page.getByRole('button', { name: /Details/i }).first().click();
    const drawer = page.getByRole('dialog', { name: /Appointment Details/i });
    await expect(drawer).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-appointment-details-drawer.png') });
    await page.keyboard.press('Escape');

    // Server-rejected confirmation error handling
    api.setRejectConfirm(true);
    await page.locator('tbody tr').first().getByRole('button', { name: /Confirm/i }).click();
    await expect(page.getByText(/Server rejected/i)).toBeVisible();

    // 10: Empty state
    api.setEmpty(true);
    await page.getByRole('button', { name: 'Refresh', exact: true }).last().click();
    await expect(page.getByText(/No appointments match these filters/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-empty-appointments.png') });

    // 11: Sync error state
    api.setEmpty(false);
    api.setFailDirectory(true);
    await page.getByRole('button', { name: 'Refresh', exact: true }).last().click();
    await expect(page.getByText(/Unable to load appointments/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-sync-error-state.png') });

    // 1024px check
    await page.setViewportSize({ width: 1024, height: 768 });
    await assertNoHorizontalOverflow(page);
  });

  test('Mobile appointments, filter sheet, details drawer, Tamil wrapping & viewport matrix', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile Phase 1C suite');
    await mockPhase1CApis(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#admin');
    await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
    await page.getByLabel(/Password/i).fill('DemoPass123!');
    await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
    await expect(page.getByRole('navigation', { name: /Mobile Studio Navigation/i })).toBeVisible();

    await page.getByRole('navigation', { name: /Mobile Studio Navigation/i }).getByRole('button', { name: /Appointments/i }).click();
    await expect(page.getByRole('heading', { name: 'Ananya Test' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 06: Mobile appointments
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-mobile-appointments.png') });

    // 07: Mobile filter sheet
    await page.getByRole('button', { name: /Filters/i }).click();
    await expect(page.getByRole('dialog', { name: /Filters/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-mobile-filter-sheet.png') });
    await page.keyboard.press('Escape');

    // 08: Mobile details drawer
    await page.locator('div.md\\:hidden').getByRole('button', { name: /Details/i }).first().click();
    await expect(page.getByRole('dialog', { name: /Appointment Details/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-mobile-appointment-details.png') });
    await page.keyboard.press('Escape');

    // 09: Tamil appointments
    await page.getByRole('button', { name: 'தமிழ்' }).click();
    await expect(page.getByRole('heading', { name: 'முன்பதிவுகள்' }).last()).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-tamil-appointments.png') });

    // 320px & 768px overflow check
    await page.setViewportSize({ width: 320, height: 720 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
  });
});
