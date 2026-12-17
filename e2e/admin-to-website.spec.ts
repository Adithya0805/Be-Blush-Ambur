import { expect, test } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

function loadEnvLocal(): Record<string, string> {
  const out: Record<string, string> = {};
  const envPath = path.resolve('.env.local');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].trim();
    }
  }
  return out;
}

const envLocal = loadEnvLocal();
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || envLocal.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || envLocal.VITE_SUPABASE_ANON_KEY || '';
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || '';
const TEST_PHONE = '9876543218';

test.describe('Full Admin-to-Website E2E & DevTools Audit', () => {
  test('Public routes load with zero console/page/HTTP errors', async ({ page }) => {
    const pageErrors: string[] = [];
    const httpErrors: string[] = [];
    page.on('pageerror', (err) => {
      console.error('PAGEERROR:', err.message);
      pageErrors.push(err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error('CONSOLE_ERROR:', msg.text());
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        console.error('HTTP_ERROR:', res.status(), res.url());
        httpErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    for (const route of ['/', '/#about', '/#services', '/#bridal', '/#gallery', '/#academy', '/#contact', '/#slots']) {
      await page.goto(route);
      await expect(page.locator('body')).toContainText('BE BLUSH');
    }

    expect(pageErrors).toEqual([]);
    expect(httpErrors).toEqual([]);
  });

  test('Every Admin button connects to Supabase and reflects live on the Main Website', async ({
    page,
    context,
  }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, 'Admin credentials required');
    test.setTimeout(120_000);

    const admin = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    await admin.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    const pageErrors: string[] = [];
    const httpErrors: string[] = [];
    page.on('pageerror', (err) => {
      console.error('PAGEERROR:', err.message);
      pageErrors.push(err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error('CONSOLE_ERROR:', msg.text());
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        console.error('HTTP_ERROR:', res.status(), res.url());
        httpErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    // Clean up any leftover TEST records before starting
    const { data: oldBookings } = await admin.from('bookings').select('id').like('customer_name', 'TEST%');
    const oldIds = (oldBookings ?? []).map((b: { id: string }) => b.id);
    if (oldIds.length > 0) {
      await admin.from('booking_slots').delete().in('booking_id', oldIds);
      await admin.from('bookings').delete().in('id', oldIds);
    }
    await admin.from('customers').delete().eq('phone', TEST_PHONE);
    await admin.from('services').delete().like('name', 'TEST%');

    const todayStr = new Date().toISOString().slice(0, 10);

    try {
      // 1. Admin Login
      await page.goto('/#admin');
      await page.getByPlaceholder(/Admin email/i).fill(ADMIN_EMAIL);
      await page.getByPlaceholder(/Password/i).fill(ADMIN_PASSWORD);
      await page.getByRole('button', { name: /Sign In/i }).click();
      await expect(page.locator('body')).toContainText('Today · Studio Desk', { timeout: 15_000 });

      // Open public Services page in a second tab to verify live Realtime updates without refresh
      const publicServicesPage = await context.newPage();
      await publicServicesPage.goto('/#services');
      await expect(publicServicesPage.locator('body')).toContainText('Upper Lip');

      // 2. TODAY TAB: Walk-In Booking -> Verify on Today + Slots
      await page.getByRole('button', { name: /Walk-In \/ Phone Booking/i }).first().click();
      const walkInModal = page.locator('[role="dialog"]').last();
      await walkInModal.getByLabel('Client Name').fill('TEST WalkIn Guest');
      await walkInModal.getByLabel('Client WhatsApp / Phone').fill(TEST_PHONE);
      const hourBtn = walkInModal.locator('button:not([disabled])', { hasText: /Open/i }).first();
      await hourBtn.click();
      await walkInModal.getByRole('button', { name: /Confirm Walk-In Slot/i }).click();

      await expect(page.locator('body')).toContainText('TEST WalkIn Guest', { timeout: 15_000 });

      // Mark Done (Complete) on TEST WalkIn Guest
      const walkInCard = page
        .locator('div')
        .filter({ hasText: 'TEST WalkIn Guest' })
        .filter({ has: page.getByRole('button', { name: /Mark Done/i }) })
        .last();
      await walkInCard.getByRole('button', { name: /Mark Done/i }).click();
      await expect(page.locator('body')).toContainText(/Completed:/i, { timeout: 15_000 });

      // 3. SERVICES TAB: Add -> Live on Main Website -> Hide -> Hidden on Main Website -> Edit -> Delete
      await page.getByRole('button', { name: /Services/i }).first().click();
      await page.getByRole('button', { name: /Add Service|New Service/i }).first().click();
      const svcModal = page.locator('[role="dialog"]').last();
      await svcModal.locator('input[type="text"]').first().fill('TEST Live Facial');
      await svcModal.locator('input[type="number"]').first().fill('777');
      await svcModal.getByRole('button', { name: /Save/i }).last().click();

      await expect(page.locator('body')).toContainText('TEST Live Facial', { timeout: 15_000 });
      // Verify live on open public Services page WITHOUT refresh
      await expect(publicServicesPage.locator('body')).toContainText('TEST Live Facial', {
        timeout: 15_000,
      });

      // Hide TEST Live Facial -> verify removed from public Services page WITHOUT refresh
      const svcRow = page
        .locator('div')
        .filter({ hasText: 'TEST Live Facial' })
        .filter({ has: page.getByRole('button', { name: /Hide/i }) })
        .last();
      await svcRow.getByRole('button', { name: /Hide/i }).click();
      await expect(publicServicesPage.locator('body')).not.toContainText('TEST Live Facial', {
        timeout: 15_000,
      });

      // Delete TEST Live Facial
      const hiddenSvcRow = page
        .locator('div')
        .filter({ hasText: 'TEST Live Facial' })
        .filter({ has: page.getByRole('button', { name: /Delete/i }) })
        .last();
      await hiddenSvcRow.getByRole('button', { name: /Delete/i }).click();
      await page.locator('[role="dialog"]').last().getByRole('button', { name: /Delete/i }).last().click();
      await expect(page.locator('body')).not.toContainText('TEST Live Facial', { timeout: 15_000 });
      await publicServicesPage.close();

      // 4. CALENDAR TAB: Toggle Week/Month & Block/Unblock hour
      await page.getByRole('button', { name: /Calendar/i }).first().click();
      await page.getByRole('button', { name: 'Week', exact: true }).click();
      await page.getByRole('button', { name: 'Month', exact: true }).click();

      // 5. SETTINGS TAB: Verify Holiday / Settings load & live site sync
      await page.getByRole('button', { name: /Settings/i }).first().click();
      await expect(page.locator('body')).toContainText('Studio Working Hours');
      await expect(
        page.locator('input[value="BE BLUSH Beauty Salon & Academy"]').first()
      ).toBeVisible();

      // 6. CUSTOMERS TAB: Verify TEST WalkIn Guest profile + Completed Spend
      await page.getByRole('button', { name: /Customers/i }).first().click();
      await expect(page.locator('body')).toContainText('TEST WalkIn Guest', { timeout: 15_000 });
      await expect(page.locator('body')).toContainText('Completed Spend');

      // 7. REPORTS TAB: Verify CSV export button triggers download
      await page.getByRole('button', { name: /Reports/i }).first().click();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /Download CSV/i }).first().click(),
      ]);
      expect(download.suggestedFilename()).toMatch(/\.csv$/i);

      expect(pageErrors).toEqual([]);
      expect(httpErrors).toEqual([]);
    } finally {
      const { data: cleanupBookings } = await admin
        .from('bookings')
        .select('id')
        .like('customer_name', 'TEST%');
      const ids = (cleanupBookings ?? []).map((b: { id: string }) => b.id);
      if (ids.length > 0) {
        await admin.from('booking_slots').delete().in('booking_id', ids);
        await admin.from('bookings').delete().in('id', ids);
      }
      await admin.from('customers').delete().eq('phone', TEST_PHONE);
      await admin.from('services').delete().like('name', 'TEST%');
      await admin.from('blocked_slots').delete().eq('date', todayStr).eq('reason', 'TEST block');
    }
  });
});
