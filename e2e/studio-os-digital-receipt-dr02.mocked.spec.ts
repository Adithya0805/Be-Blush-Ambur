import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v3/screenshots/dr-02');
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

const VIEWPORT_MATRIX = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
] as const;

async function mockStudioApis(page: Page) {
  const mutatingRequests: string[] = [];
  let signedIn = false;

  page.on('request', (req) => {
    const url = req.url();
    const method = req.method().toUpperCase();
    if (
      (url.includes('/rest/v1/') || url.includes('/rpc/')) &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
    ) {
      mutatingRequests.push(`${method} ${url}`);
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
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });
  }

  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ id: 'default', studio_name: 'BE BLUSH' }]),
    });
  });

  return { mutatingRequests };
}

async function signInAdmin(page: Page) {
  await page.goto('/#admin');
  await page.getByLabel(/Email/i).fill('owner.demo@beblush.test');
  await page.getByLabel(/Password/i).fill('DemoPass123!');
  await page.getByRole('button', { name: /Sign In to Studio OS/i }).click();
  await expect(page.getByRole('button', { name: /New Visit|புதிய வருகை/i }).first()).toBeVisible();
}

async function getVisibleNewVisitButton(page: Page) {
  const width = page.viewportSize()?.width ?? 1440;
  if (width >= 1024) {
    return page.locator('header.lg\\:flex').getByRole('button', { name: /New Visit|புதிய வருகை/i });
  }
  return page.locator('header.lg\\:hidden').getByRole('button', { name: /New Visit|புதிய வருகை/i });
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth - metrics.innerWidth,
    `${contextLabel}: scrollWidth=${metrics.scrollWidth} innerWidth=${metrics.innerWidth}`
  ).toBeLessThanOrEqual(1);
}

test.describe('Studio OS DR-02 — Mobile-First Visit & Digital Receipt Prototype', () => {
  test('1. Desktop full 4-step workflow, paise validation, confirmation reset, and zero DB writes', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop workflow test');
    const { mutatingRequests } = await mockStudioApis(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAdmin(page);

    // Reset mutation log right before opening DR-02 so we prove zero mutations from the New Visit flow
    mutatingRequests.length = 0;

    // Existing New Booking action remains intact alongside New Visit
    await expect(
      page.locator('header.lg\\:flex').getByRole('button', { name: /New Booking/i })
    ).toBeVisible();
    await (await getVisibleNewVisitButton(page)).click();

    const dialog = page.getByRole('dialog', { name: /New Customer Visit/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/DESIGN PROTOTYPE/i)).toBeVisible();

    // Step 1: Scheduled timing date validation + returning customer lookup
    await dialog.getByRole('button', { name: '9000000001' }).click();
    await expect(dialog.getByText(/Sample returning customer found \(4 demo visits\)/i)).toBeVisible();
    await expect(dialog.locator('#dr02-name')).toHaveValue('Sample Customer');

    // Verify all 4 visit sources are available
    const sourceOptions = await dialog.locator('#dr02-source option').evaluateAll((els) =>
      els.map((el) => (el as HTMLOptionElement).value)
    );
    expect(sourceOptions).toEqual(['walkin', 'phone', 'whatsapp', 'online']);
    await dialog.locator('#dr02-source').selectOption('whatsapp');

    await dialog.locator('#dr02-timing').selectOption('scheduled');
    await dialog.getByRole('button', { name: 'Continue' }).click();
    await expect(dialog.getByRole('alert')).toContainText(/preferred date/i);
    await dialog.locator('#dr02-date').fill('2026-12-30');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-step1-customer.png') });
    await dialog.getByRole('button', { name: 'Continue' }).click();

    // Step 2: Bilingual search + multi-service selection
    await expect(dialog.getByRole('heading', { name: /Choose services/i })).toBeVisible();
    await dialog.getByRole('searchbox').fill('புருவம்');
    await expect(dialog.getByRole('button', { name: /Eyebrow Threading/i })).toBeVisible();
    await dialog.getByRole('button', { name: /Eyebrow Threading/i }).click();

    await dialog.getByRole('searchbox').fill('');
    await dialog.getByRole('button', { name: /Hydra Facial/i }).click();
    await dialog.getByRole('button', { name: /Hair Wash/i }).click();
    await expect(dialog.getByTestId('dr02-live-total')).toHaveText('₹2,200');
    await expect(dialog.getByText(/3 selected · 165 min total/i)).toBeVisible();

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-step2-services.png') });
    await dialog.getByRole('button', { name: 'Continue' }).click();

    // Step 3: Integer paise discount validation & payment confirmation safeguard
    await expect(dialog.getByRole('heading', { name: /Review payment/i })).toBeVisible();
    await dialog.locator('#dr02-discount').fill('5000');
    await dialog.getByRole('button', { name: /Preview receipt/i }).click();
    await expect(dialog.getByRole('alert')).toContainText(/between ₹0 and the subtotal/i);

    await dialog.locator('#dr02-discount').fill('125.50');
    await expect(dialog.getByTestId('dr02-live-total')).toHaveText('₹2,074.50');

    // Cannot preview without explicit payment confirmation
    await dialog.getByRole('button', { name: /Preview receipt/i }).click();
    await expect(dialog.getByRole('alert')).toContainText(/Confirm that full payment/i);

    // Check confirmation, then mutate discount -> confirmation MUST reset
    const confirmBox = dialog.locator('#dr02-confirm-paid');
    await confirmBox.check();
    await expect(confirmBox).toBeChecked();
    await dialog.locator('#dr02-discount').fill('100.50');
    await expect(confirmBox).not.toBeChecked();
    await expect(dialog.getByTestId('dr02-live-total')).toHaveText('₹2,099.50');

    // Re-confirm, go back, toggle a service -> confirmation MUST reset
    await confirmBox.check();
    await dialog.getByRole('button', { name: 'Back' }).click();
    await dialog.getByRole('button', { name: /Hair Wash/i }).click();
    await dialog.getByRole('button', { name: 'Continue' }).click();
    await expect(dialog.locator('#dr02-confirm-paid')).not.toBeChecked();

    await dialog.locator('#dr02-discount').fill('125.50');
    await dialog.getByRole('button', { name: 'UPI' }).click();
    await dialog.locator('#dr02-confirm-paid').check();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-step3-payment.png') });
    await dialog.getByRole('button', { name: /Preview receipt/i }).click();

    // Step 4: Non-official preview receipt
    await expect(dialog.getByText(/DIGITAL RECEIPT · DEMO PREVIEW/i)).toBeVisible();
    await expect(dialog.getByText(/PREVIEW-DEMO-001/i)).toBeVisible();
    await expect(dialog.getByText(/NOT an officially issued/i)).toBeVisible();
    await expect(dialog.getByText('₹1,774.50')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-step4-receipt.png') });

    // Restart resets cleanly to Step 1
    await dialog.getByRole('button', { name: /Start another preview/i }).click();
    await expect(dialog.locator('#dr02-mobile')).toHaveValue('');
    await expect(dialog.locator('#dr02-name')).toHaveValue('');

    // Zero production database mutations throughout entire workflow
    expect(mutatingRequests).toEqual([]);
  });

  test('2. Tamil language end-to-end readability and keyboard focus trap / Escape close', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Keyboard & Tamil screenshot test');
    await mockStudioApis(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAdmin(page);

    await (await getVisibleNewVisitButton(page)).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Switch to Tamil inside drawer header
    await dialog.getByRole('button', { name: 'Switch to Tamil' }).click();
    await expect(dialog.getByRole('heading', { name: 'புதிய வாடிக்கையாளர் வருகை' })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Tamil 390px Step 1');

    // Keyboard Escape closes the drawer cleanly
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Reopen, check Tab stays inside dialog, then run Tamil flow to receipt preview
    await (await getVisibleNewVisitButton(page)).click();
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
    }
    const focusInsideDialog = await page.evaluate(() => {
      const dlg = document.querySelector('[role="dialog"]');
      return Boolean(dlg && dlg.contains(document.activeElement));
    });
    expect(focusInsideDialog).toBe(true);

    await dialog.getByRole('button', { name: '9000000002' }).click();
    await dialog.getByRole('button', { name: 'தொடரவும்' }).click();
    await assertNoHorizontalOverflow(page, 'Tamil 390px Step 2');

    await dialog.getByRole('button', { name: /ஹைட்ரா ஃபேஷியல்/i }).click();
    await dialog.getByRole('button', { name: /புருவம் திருத்துதல்/i }).click();
    await dialog.getByRole('button', { name: 'தொடரவும்' }).click();
    await assertNoHorizontalOverflow(page, 'Tamil 390px Step 3');

    await dialog.locator('#dr02-discount').fill('50.50');
    await dialog.locator('#dr02-confirm-paid').check();
    await dialog.getByRole('button', { name: 'ரசீதைப் பார்க்கவும்' }).click();

    await expect(dialog.getByText(/டிஜிட்டல் ரசீது · மாதிரி முன்னோட்டம்/i)).toBeVisible();
    await expect(dialog.getByText(/அதிகாரப்பூர்வமாக வழங்கப்பட்ட ரசீது அல்ல/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Tamil 390px Step 4 Receipt');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-ta-receipt.png') });
  });

  test('3. Responsive overflow matrix (320/360/390/430/768/1440px) & >=44px touch targets', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Full viewport matrix test');
    await mockStudioApis(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAdmin(page);

    for (const vp of VIEWPORT_MATRIX) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await assertNoHorizontalOverflow(page, `Shell ${vp.width}px`);

      const btn = await getVisibleNewVisitButton(page);
      await expect(btn).toBeVisible();
      const box = await btn.boundingBox();
      expect(box, `New Visit button box at ${vp.width}px`).not.toBeNull();
      expect(box!.height, `New Visit touch target height at ${vp.width}px`).toBeGreaterThanOrEqual(44);

      await btn.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await assertNoHorizontalOverflow(page, `Drawer Step 1 ${vp.width}px`);

      if (vp.width === 320) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-320-step1.png') });
      }
      if (vp.width === 390) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-step1.png') });
      }
      if (vp.width === 768) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'tablet-768-step1.png') });
      }

      // Advance quickly through Step 2, Step 3, and Step 4 on 320px and 390px to verify zero overflow
      if (vp.width === 320 || vp.width === 390) {
        await dialog.getByRole('button', { name: '9000000001' }).click();
        await dialog.getByRole('button', { name: /Continue/i }).click();
        await assertNoHorizontalOverflow(page, `Drawer Step 2 ${vp.width}px`);
        if (vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-step2-services.png') });
        }

        await dialog.getByRole('button', { name: /Hydra Facial/i }).click();
        await dialog.getByRole('button', { name: /Eyebrow Threading/i }).click();
        await dialog.getByRole('button', { name: /Continue/i }).click();
        await assertNoHorizontalOverflow(page, `Drawer Step 3 ${vp.width}px`);
        if (vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-step3-payment.png') });
        }

        await dialog.locator('#dr02-confirm-paid').check();
        await dialog.getByRole('button', { name: /Preview receipt/i }).click();
        await assertNoHorizontalOverflow(page, `Drawer Step 4 ${vp.width}px`);
        if (vp.width === 390) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-step4-receipt.png') });
        }

        // Check all buttons inside the drawer footer meet >=44px touch height
        const footerHeights = await dialog
          .locator('footer button')
          .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
        for (const h of footerHeights) {
          expect(h, `Footer button height at ${vp.width}px`).toBeGreaterThanOrEqual(44);
        }
      }

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
  });
});
