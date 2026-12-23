import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/phase-2b');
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

const INITIAL_SERVICES = [
  {
    id: 'sk-hydrafacial',
    category_id: 'skincare',
    category_label: 'Skincare',
    subgroup_title: 'Facials',
    name: 'Korean Hydra Facial',
    name_ta: 'கொரியன் ஹைட்ரா ஃபேஷியல்',
    price: 1500,
    price_display: '₹1,500',
    is_onwards: false,
    qualifier: null,
    waxing_variant: null,
    booking_service_id: 'hydrafacial',
    estimated_minutes: 60,
    is_regular_essential: true,
    is_effective_pick: true,
    benefit_hint: 'Deep hydration glow',
    benefit_hint_ta: 'ஆழமான ஈரப்பதம்',
    published: true,
    sort_order: 10,
    updated_at: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'mk-hd',
    category_id: 'makeup',
    category_label: 'Makeup',
    subgroup_title: 'Bridal',
    name: 'HD Bridal Makeover',
    name_ta: 'HD மணப்பெண் மேக்கப்',
    price: 12000,
    price_display: '₹12,000 onwards',
    is_onwards: true,
    qualifier: null,
    waxing_variant: null,
    booking_service_id: 'hd-bridal',
    estimated_minutes: 180,
    is_regular_essential: false,
    is_effective_pick: true,
    benefit_hint: null,
    benefit_hint_ta: null,
    published: true,
    sort_order: 20,
    updated_at: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'th-eyebrow',
    category_id: 'threading',
    category_label: 'Threading',
    subgroup_title: 'Essentials',
    name: 'Eyebrow Threading',
    name_ta: null,
    price: 100,
    price_display: '₹100',
    is_onwards: false,
    qualifier: null,
    waxing_variant: null,
    booking_service_id: 'hydrafacial',
    estimated_minutes: 15,
    is_regular_essential: true,
    is_effective_pick: false,
    benefit_hint: 'Clean shape',
    benefit_hint_ta: null,
    published: true,
    sort_order: 30,
    updated_at: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'sp-royal-long',
    category_id: 'spa',
    category_label: 'Spa',
    subgroup_title: 'Rituals',
    name: 'Royal Bridal Pre-Care Package',
    name_ta: 'ராயல் மணப்பெண் பராமரிப்பு',
    price: 18000,
    price_display: '₹18,000',
    is_onwards: false,
    qualifier: null,
    waxing_variant: null,
    booking_service_id: 'hydrafacial',
    estimated_minutes: 420,
    is_regular_essential: false,
    is_effective_pick: false,
    benefit_hint: 'Full day ritual',
    benefit_hint_ta: null,
    published: false,
    sort_order: 40,
    updated_at: '2026-12-01T10:00:00.000Z',
  },
];

async function mockPhase2BApi(page: Page) {
  let rows = INITIAL_SERVICES.map((r) => ({ ...r }));
  let emptyMode = false;
  let errorMode = false;

  await page.route('**/auth/v1/token*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'mock-access-token',
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: 'mock-refresh-token',
        user: SYNTHETIC_ADMIN_USER,
      }),
    });
  });

  await page.route('**/auth/v1/user*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(SYNTHETIC_ADMIN_USER),
    });
  });

  await page.route('**/rest/v1/admins*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user_id: SYNTHETIC_ADMIN_USER.id }),
    });
  });

  await page.route('**/rest/v1/services*', async (route) => {
    if (errorMode) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Simulated catalogue read failure' }),
      });
      return;
    }
    const payload = emptyMode ? [] : rows;
    const total = payload.length;
    const range = total === 0 ? '*/0' : `0-${total - 1}/${total}`;
    await route.fulfill({
      status: 200,
      headers: { 'content-range': range, 'access-control-expose-headers': 'content-range' },
      contentType: 'application/json',
      body: JSON.stringify(payload),
    });
  });

  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/bookings*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/waitlist*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/booking_slots*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/blocked_slots*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/holidays*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/categories*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/customers*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  return {
    mutateServerPrice: (id: string, price: number) => {
      rows = rows.map((r) =>
        r.id === id
          ? { ...r, price, price_display: `₹${price.toLocaleString('en-IN')}`, updated_at: '2026-12-10T10:00:00.000Z' }
          : r
      );
    },
    setEmpty: (v: boolean) => { emptyMode = v; },
    setError: (v: boolean) => { errorMode = v; },
  };
}

async function loginAndOpenServices(page: Page) {
  await page.goto('/#admin');
  await page.locator('input[type="email"]').fill('owner.demo@beblush.test');
  await page.locator('input[type="password"]').fill('DemoPass123!');
  await page.locator('button[type="submit"]').click();
  await expect(page.getByText('Services & Catalogue').or(page.getByText('Services')).first()).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /^Services/i }).first().click();
  await expect(page.getByRole('heading', { name: 'Services & catalogue' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Korean Hydra Facial').first()).toBeVisible();
}

test.describe('Studio OS Phase 2B — Catalogue Hardening & Review', () => {
  test('Desktop catalogue, filters, editor, preview, review drawer, conflict, empty & error states', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop-only test');
    const api = await mockPhase2BApi(page);
    await loginAndOpenServices(page);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-desktop-service-catalogue.png') });

    // Filter by resource (Bridal suite)
    await page.getByLabel('Resource').selectOption('bridal');
    await expect(page.getByRole('table').getByText('HD Bridal Makeover')).toBeVisible();
    await expect(page.getByRole('table').getByText('Korean Hydra Facial')).toHaveCount(0);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-category-filtering.png') });
    await page.getByRole('button', { name: 'Reset filters' }).click();

    // Open preview drawer
    await page.getByRole('button', { name: 'Preview' }).first().click();
    await expect(page.getByRole('heading', { name: 'Service preview' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-bilingual-service-preview.png') });
    await page.getByRole('button', { name: 'Close' }).first().click();

    // Open editor drawer, edit price, test >360m warning
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await expect(page.getByLabel('English name')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-service-editor.png') });
    await page.getByLabel('Duration (min)').fill('390');
    await expect(page.getByText(/Over 360 minutes/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-duration-validation.png') });
    await page.getByLabel('Duration (min)').fill('90');
    await page.getByLabel('Price (INR)').fill('1850');
    await page.getByRole('button', { name: 'Save to draft' }).click();

    // Open review drawer, verify before/after and disabled live publishing
    await page.getByRole('button', { name: /Review changes/i }).click();
    await expect(page.getByText('Price: ₹1,850')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Publishing disabled' }).last()).toBeDisabled();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-draft-change-review.png') });

    // Trigger concurrent server conflict & refresh
    api.mutateServerPrice('sk-hydrafacial', 1650);
    await page.getByRole('button', { name: 'Close' }).first().click();
    await page.getByRole('button', { name: 'Refresh catalogue' }).click();
    await expect(page.getByText(/Conflicts require review/i)).toBeVisible();
    await page.getByRole('button', { name: /Review changes/i }).click();
    await expect(page.getByText('Latest live server')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-catalogue-conflict.png') });

    // Discard conflicting item individually
    await page.getByRole('button', { name: 'Discard this draft change' }).first().click();
    await expect(page.getByText('No pending changes.')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).first().click();

    // Empty catalogue state (must stay empty, never restore defaults)
    api.setEmpty(true);
    await page.getByRole('button', { name: 'Refresh catalogue' }).click();
    await expect(page.getByText('No service records in the verified catalogue.')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12-empty-catalogue.png') });

    // Catalogue load error state
    api.setEmpty(false);
    api.setError(true);
    await page.getByRole('button', { name: 'Refresh catalogue' }).click();
    await expect(page.getByText(/Catalogue could not be verified/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13-catalogue-load-error.png') });
  });

  test('Mobile catalogue, editor, Tamil view & overflow matrix (320, 390, 768, 1024, 1440)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile-only test');
    await mockPhase2BApi(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#admin');
    await page.locator('input[type="email"]').fill('owner.demo@beblush.test');
    await page.locator('input[type="password"]').fill('DemoPass123!');
    await page.locator('button[type="submit"]').click();
    await page.getByRole('button', { name: /More/i }).first().click();
    await page.getByRole('button', { name: /^Services/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Services & catalogue' })).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('article').getByText('Korean Hydra Facial').first()).toBeVisible();

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-mobile-service-catalogue.png') });

    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `Horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('article').getByRole('button', { name: 'Edit' }).first().click();
    await expect(page.getByLabel('English name')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-mobile-service-editor.png') });
    await page.getByRole('button', { name: 'Close' }).first().click();

    // Switch to Tamil
    await page.getByRole('button', { name: /தமிழ்/i }).first().click();
    await expect(page.getByRole('heading', { name: 'சேவைகள் மற்றும் பட்டியல்' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-mobile-tamil-catalogue.png') });
  });
});
