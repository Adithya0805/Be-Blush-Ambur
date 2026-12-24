import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/phase-2a');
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

function getIstDateOffset(deltaDays: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + deltaDays * 86_400_000));
}

async function mockPhase2AApis(page: Page) {
  let emptyMode = false;
  let failCustomers = false;
  const oldVisitDate = getIstDateOffset(-45);
  const olderVisitDate = getIstDateOffset(-75);

  const allCustomers = [
    {
      phone: '9000011111',
      name: 'Ananya CRM Demo',
      vip: true,
      preferred_chair: 'salon',
      tags: ['Hydra', 'Regular'],
      notes: 'Prefers evening appointments',
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-12-10T00:00:00.000Z',
    },
    {
      phone: '9000022222',
      name: 'Kavya Bridal Demo',
      vip: false,
      preferred_chair: 'bridal',
      tags: ['Bridal'],
      notes: '',
      created_at: '2026-02-01T00:00:00.000Z',
      updated_at: '2026-12-09T00:00:00.000Z',
    },
    ...Array.from({ length: 518 }, (_, i) => ({
      phone: String(9000030000 + i),
      name: `Guest Profile ${i + 3}`,
      vip: false,
      preferred_chair: i % 2 === 0 ? 'salon' : 'bridal',
      tags: [],
      notes: '',
      created_at: '2026-03-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    })),
  ];

  const bookings = [
    {
      id: 'bk_crm_1',
      reference_code: 'BB-501',
      pass_key: 'BB-501_9000011111',
      chair: 'salon',
      date: oldVisitDate,
      time: 11,
      slot_count: 1,
      slot_key: `${oldVisitDate}_salon_11`,
      slot_keys: [`${oldVisitDate}_salon_11`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() - 45 * 86_400_000,
      service_id: 'svc_hydra',
      service_name: 'Hydra Facial & Glow',
      price_label: '₹4,000',
      customer_name: 'Ananya CRM Demo',
      customer_phone: '9000011111',
      notes: '',
      status: 'completed',
      source: 'online',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - 45 * 86_400_000).toISOString(),
      expires_at: null,
    },
    {
      id: 'bk_crm_2',
      reference_code: 'BB-502',
      pass_key: 'BB-502_9000011111',
      chair: 'salon',
      date: olderVisitDate,
      time: 14,
      slot_count: 1,
      slot_key: `${olderVisitDate}_salon_14`,
      slot_keys: [`${olderVisitDate}_salon_14`],
      estimated_minutes: 60,
      start_epoch_ms: Date.now() - 75 * 86_400_000,
      service_id: 'svc_hair',
      service_name: 'Hair Spa & Trim',
      price_label: '₹1,500',
      customer_name: 'Ananya CRM Demo',
      customer_phone: '9000011111',
      notes: '',
      status: 'completed',
      source: 'walkin',
      payment_terms: 'pay_at_studio',
      created_at: new Date(Date.now() - 75 * 86_400_000).toISOString(),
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

  await page.route('**/rest/v1/customers*', async (route) => {
    const method = route.request().method();
    const url = new URL(route.request().url());

    if (method === 'POST') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      const row = {
        ...body,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      allCustomers.unshift(row as any);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify([row]),
      });
      return;
    }

    if (method === 'PATCH') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      const phoneEq = url.searchParams.get('phone')?.replace('eq.', '');
      const idx = allCustomers.findIndex((c) => c.phone === phoneEq);
      if (idx >= 0) {
        allCustomers[idx] = { ...allCustomers[idx], ...body } as any;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([allCustomers[idx]]),
        });
        return;
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
      return;
    }

    if (failCustomers) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Customer directory unreachable' }),
      });
      return;
    }

    if (emptyMode) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'Content-Range': '*/0', 'Access-Control-Expose-Headers': 'Content-Range' },
        body: JSON.stringify([]),
      });
      return;
    }

    const accept = route.request().headers()['accept'] || '';
    const phoneEq = url.searchParams.get('phone')?.replace('eq.', '');
    if (phoneEq) {
      const found = allCustomers.find((c) => c.phone === phoneEq);
      if (accept.includes('vnd.pgrst.object')) {
        if (!found) {
          await route.fulfill({
            status: 406,
            contentType: 'application/json',
            body: JSON.stringify({ code: 'PGRST116', message: '0 rows' }),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(found),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(found ? [found] : []),
      });
      return;
    }

    const offset = Number.parseInt(url.searchParams.get('offset') || '0', 10) || 0;
    const limit = Number.parseInt(url.searchParams.get('limit') || '25', 10) || 25;
    const slice = allCustomers.slice(offset, offset + limit);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: {
        'Content-Range': `${offset}-${offset + Math.max(0, slice.length - 1)}/${allCustomers.length}`,
        'Access-Control-Expose-Headers': 'Content-Range',
      },
      body: JSON.stringify(slice),
    });
  });

  await page.route('**/rest/v1/bookings*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(bookings),
    });
  });

  for (const tbl of ['booking_slots', 'waitlist', 'blocked_slots', 'holidays', 'services', 'categories', 'site_settings', 'offers', 'gallery']) {
    await page.route(`**/rest/v1/${tbl}*`, async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
  }

  return {
    setEmpty: (v: boolean) => {
      emptyMode = v;
    },
    setFailCustomers: (v: boolean) => {
      failCustomers = v;
    },
  };
}

async function signInAndOpenCustomers(page: Page) {
  await page.goto('/#admin');
  await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
  await page.getByLabel(/Password/i).fill('DemoPass123!');
  await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
  await expect(page.getByText(/Estimated Booking Value/i)).toBeVisible();
  await page.getByRole('button', { name: /^Customers$/i }).first().click();
  await expect(page.getByRole('heading', { name: 'Customers' }).first()).toBeVisible();
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow).toBe(false);
}

test.describe('Studio OS Phase 2A — Customer CRM & Retention Workspace', () => {
  test('Desktop CRM directory (>500 pagination), profile drawer, Beauty Passport, follow-up, create, duplicate check, empty & error states', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop Phase 2A suite');
    const api = await mockPhase2AApis(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAndOpenCustomers(page);

    await expect(page.getByText(/Showing 1–25 of 520 saved profiles/i)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 01: Desktop customer directory
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-desktop-customer-directory.png') });

    // Open Ananya CRM Demo profile drawer (02, 03, 04, 07)
    await page.getByRole('button', { name: /View Profile/i }).first().click();
    const drawer = page.getByRole('dialog', { name: /Ananya CRM Demo/i });
    await expect(drawer).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-desktop-customer-profile.png') });

    const followUpSection = drawer.locator('section', { hasText: /Retention Follow-Up/i });
    await expect(followUpSection).toBeVisible();
    await followUpSection.screenshot({ path: path.join(SCREENSHOT_DIR, '07-customer-follow-up.png') });

    const passportSection = drawer.locator('section', { hasText: /Beauty Passport/i });
    await passportSection.scrollIntoViewIfNeeded();
    await passportSection.screenshot({ path: path.join(SCREENSHOT_DIR, '04-beauty-passport.png') });

    const historySection = drawer.locator('section', { hasText: /Visit History/i }).last();
    await historySection.scrollIntoViewIfNeeded();
    await historySection.screenshot({ path: path.join(SCREENSHOT_DIR, '03-customer-visit-history.png') });

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // 05 & 06: Add Customer dialog + Duplicate phone protection
    await page.getByRole('button', { name: /Add Customer/i }).click();
    const createDialog = page.getByRole('dialog', { name: /Add Saved Customer/i });
    await expect(createDialog).toBeVisible();
    await createDialog.getByLabel(/Full Name/i).fill('Priya New Demo');
    await createDialog.getByLabel(/10-Digit Mobile/i).fill('9000011111');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-create-customer.png') });

    await createDialog.getByRole('button', { name: /Create Customer/i }).click();
    await expect(createDialog.getByText(/Customer Already Exists/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-duplicate-customer-protection.png') });
    await page.keyboard.press('Escape');

    // 11: Empty state
    api.setEmpty(true);
    await page.getByRole('button', { name: 'Refresh', exact: true }).last().click();
    await expect(page.getByText(/No customer profiles match/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-customer-empty-state.png') });

    // 12: Sync error state
    api.setEmpty(false);
    api.setFailCustomers(true);
    await page.getByRole('button', { name: 'Refresh', exact: true }).last().click();
    await expect(page.getByText(/Unable to load customer directory/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12-customer-sync-error.png') });

    await page.setViewportSize({ width: 1024, height: 768 });
    await assertNoHorizontalOverflow(page);
  });

  test('Mobile customer directory, profile drawer, Tamil CRM & viewport matrix', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile Phase 2A suite');
    await mockPhase2AApis(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#admin');
    await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
    await page.getByLabel(/Password/i).fill('DemoPass123!');
    await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
    await expect(page.getByRole('navigation', { name: /Mobile Studio Navigation/i })).toBeVisible();

    await page
      .getByRole('navigation', { name: /Mobile Studio Navigation/i })
      .getByRole('button', { name: /Customers/i })
      .click();
    await expect(page.getByRole('heading', { name: 'Ananya CRM Demo' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 08: Mobile customer directory
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-mobile-customer-directory.png') });

    // 09: Mobile customer profile
    await page.locator('div.md\\:hidden').getByRole('button', { name: /View Profile/i }).first().click();
    await expect(page.getByRole('dialog', { name: /Ananya CRM Demo/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-mobile-customer-profile.png') });
    await page.keyboard.press('Escape');

    // 10: Mobile Tamil CRM
    await page.getByRole('button', { name: 'தமிழ்' }).click();
    await expect(page.getByRole('heading', { name: 'வாடிக்கையாளர்கள்' }).last()).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-mobile-tamil-crm.png') });

    await page.setViewportSize({ width: 320, height: 720 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
  });
});
