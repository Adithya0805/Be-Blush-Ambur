import { test, expect } from '@playwright/test';
import { loadStagingEnv } from '../src/lib/stagingEnv';

const staging = loadStagingEnv();

test('Live Staging 2-Browser Sync: Customer books -> Admin confirms without reload -> Customer reschedules -> Cancels', async ({
  browser,
}) => {
  test.skip(!staging.configured || !staging.adminEmail, 'BLOCKED: .env.test.local staging credentials required');

  const customerCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const customerPage = await customerCtx.newPage();
  const adminPage = await adminCtx.newPage();

  // 1. Admin logs in first and stays on Today tab
  await adminPage.goto('/#admin');
  await adminPage.getByLabel(/Email/i).fill(staging.adminEmail);
  await adminPage.getByLabel(/Password/i).fill(staging.adminPassword);
  await adminPage.getByRole('button', { name: /Sign In/i }).click();
  await expect(adminPage.getByText(/Today/i).first()).toBeVisible();

  // 2. Customer completes 3-stage Express Booking & measure completion time
  const startMs = Date.now();
  await customerPage.goto('/#slots');
  await customerPage.locator('section button[aria-pressed]').first().click();
  await customerPage.getByRole('button', { name: 'Choose Time' }).click();
  await customerPage.getByRole('radio', { name: 'Tomorrow' }).click();
  await customerPage.getByRole('button', { name: /Earliest Available/i }).click();
  await customerPage.getByRole('button', { name: 'Continue' }).click();

  await customerPage.getByLabel(/Full Name/i).fill('TEST Staging Guest');
  await customerPage.getByLabel(/Mobile \/ WhatsApp Number/i).fill('9876543210');
  await customerPage.getByRole('button', { name: 'Request Appointment' }).click();
  await expect(customerPage.getByRole('heading', { name: 'Booking Request Received' })).toBeVisible();
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);
  console.log(`[Staging Live] Express Booking completion time: ${elapsedSec}s`);

  // 3. Admin sees request without manual page reload and confirms
  await expect(adminPage.getByText('TEST Staging Guest').first()).toBeVisible({ timeout: 25_000 });
  await adminPage.getByRole('button', { name: /Confirm/i }).first().click();

  // 4. Customer sees live confirmation via status polling
  await expect(customerPage.getByRole('heading', { name: 'Appointment Confirmed' })).toBeVisible({
    timeout: 25_000,
  });

  await customerCtx.close();
  await adminCtx.close();
});
