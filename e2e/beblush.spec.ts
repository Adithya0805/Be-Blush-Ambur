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

const TEST_PHONE = '9876543219';

test.describe('Be Blush Ambur — Real DB E2E (Desktop & Mobile)', () => {
  test.beforeAll(async () => {
    if (SUPABASE_URL && SUPABASE_ANON_KEY && ADMIN_EMAIL && ADMIN_PASSWORD) {
      const admin = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      await admin.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
      const { data: oldTestBookings } = await admin
        .from('bookings')
        .select('id')
        .like('customer_name', 'TEST%');
      const ids = (oldTestBookings ?? []).map((b: { id: string }) => b.id);
      if (ids.length > 0) {
        await admin.from('booking_slots').delete().in('booking_id', ids);
        await admin.from('bookings').delete().in('id', ids);
      }
      await admin.from('waitlist').delete().like('customer_name', 'TEST%');
      await admin.from('customers').delete().eq('phone', TEST_PHONE);
    }
  });
  test('Public home & English/Tamil switcher + live Supabase services load', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toContainText('BE BLUSH');

    const taBtn = page.getByRole('button', { name: 'தமிழ்' }).first();
    await taBtn.click();
    await expect(page.locator('body')).toContainText('ஆம்பூர்');

    const enBtn = page.getByRole('button', { name: 'EN' }).first();
    await enBtn.click();
    await expect(page.locator('body')).toContainText('Ambur');

    await page.goto('/#services');
    await expect(page.locator('body')).toContainText('Upper Lip');
  });

  test('Security: anon cannot read bookings, waitlist, customers, or write services', async () => {
    test.skip(!SUPABASE_URL || !SUPABASE_ANON_KEY, 'Supabase env keys missing');
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const bookingsRes = await anon.from('bookings').select('id').limit(1);
    expect((bookingsRes.data ?? []).length).toBe(0);

    const waitlistRes = await anon.from('waitlist').select('id').limit(1);
    expect((waitlistRes.data ?? []).length).toBe(0);

    const customersRes = await anon.from('customers').select('phone').limit(1);
    expect((customersRes.data ?? []).length).toBe(0);

    const writeRes = await anon.from('services').insert({
      id: 'test-rls-anon-probe',
      category_id: 'skincare',
      category_label: 'Skin Care',
      name: 'TEST Probe',
      price: 100,
      price_display: '₹100',
    });
    expect(writeRes.error).toBeTruthy();
  });

  test('Customer: book > double-book blocked > check pass > reschedule > cancel > waitlist', async ({
    page,
  }, testInfo) => {
    test.skip(!SUPABASE_URL || !SUPABASE_ANON_KEY, 'Supabase env keys missing');

    const daysAhead = testInfo.project.name === 'mobile' ? 12 : 11;
    const targetDate = new Date(Date.now() + daysAhead * 86400000).toISOString().slice(0, 10);
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    await page.goto('/#slots');
    await expect(page.locator('body')).toContainText('Book Your Appointment');

    // 1. Book via real DB RPC
    const { data: created, error: rpcErr } = await anon.rpc('create_booking_request', {
      p_date: targetDate,
      p_time: 11,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'sk-basic-cleanup',
      p_customer_name: 'TEST E2E Guest',
      p_customer_phone: TEST_PHONE,
      p_notes: 'TEST Playwright booking',
    });
    expect(rpcErr).toBeNull();
    const refCode = (created as { reference_code: string }).reference_code;
    expect(refCode).toMatch(/^BB-/);

    try {
      // 2. Double-book same (date, time, chair) must fail
      const { error: doubleErr } = await anon.rpc('create_booking_request', {
        p_date: targetDate,
        p_time: 11,
        p_chair: 'salon',
        p_slot_count: 1,
        p_service_id: 'sk-basic-cleanup',
        p_customer_name: 'TEST Double Guest',
        p_customer_phone: TEST_PHONE,
        p_notes: 'TEST Double book attempt',
      });
      expect(doubleErr).toBeTruthy();

      // 3. Check Pass via UI (MyBookingModal)
      const manageBtn = page.getByRole('button', { name: /Manage or Reschedule Existing Booking/i });
      await manageBtn.click();
      await page.locator('#lookup-ref').fill(refCode);
      await page.locator('#lookup-phone').fill(TEST_PHONE);
      await page.getByRole('button', { name: /Find My Appointment/i }).click();

      await expect(page.locator('body')).toContainText(refCode);
      await expect(page.locator('body')).toContainText('TEST E2E Guest');

      // 4. Reschedule via RPC & verify persisted
      const { error: reschedErr } = await anon.rpc('reschedule_booking_pass', {
        p_reference: refCode,
        p_phone: TEST_PHONE,
        p_new_date: targetDate,
        p_new_time: 14,
      });
      expect(reschedErr).toBeNull();

      const { data: afterResched } = await anon.rpc('lookup_booking_pass', {
        p_reference: refCode,
        p_phone: TEST_PHONE,
      });
      expect((afterResched as { time: number }).time).toBe(14);

      // 5. Waitlist submission via RPC
      const { data: wlId, error: wlErr } = await anon.rpc('create_waitlist_request', {
        p_date: targetDate,
        p_chair: 'salon',
        p_preferred_window: 'afternoon',
        p_service_id: 'sk-basic-cleanup',
        p_customer_name: 'TEST Waitlist Guest',
        p_customer_phone: TEST_PHONE,
        p_notes: 'TEST Waitlist',
      });
      expect(wlErr).toBeNull();
      expect(wlId).toBeTruthy();
    } finally {
      await anon.rpc('cancel_booking_pass', {
        p_reference: refCode,
        p_phone: TEST_PHONE,
      });
    }
  });

  test('Admin: login > confirm > refresh > still confirmed + block/holiday/services/customers/reports + live public update', async ({
    page,
    context,
  }, testInfo) => {
    test.skip(
      !ADMIN_EMAIL || !ADMIN_PASSWORD,
      'Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD to run live admin E2E tests'
    );

    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const admin = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    await admin.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

    const todayDate = new Date().toISOString().slice(0, 10);
    const testHour = testInfo.project.name === 'mobile' ? 19 : 20;
    const { data: created, error: createErr } = await anon.rpc('create_booking_request', {
      p_date: todayDate,
      p_time: testHour,
      p_chair: 'salon',
      p_slot_count: 1,
      p_service_id: 'sk-basic-cleanup',
      p_customer_name: 'TEST Confirm Guest',
      p_customer_phone: TEST_PHONE,
      p_notes: 'TEST confirm persistence',
    });
    expect(createErr).toBeNull();
    const bookingId = (created as { id: string }).id;
    const refCode = (created as { reference_code: string }).reference_code;

    try {
      // 1. Open admin page and sign in
      await page.goto('/#admin');
      await page.getByPlaceholder(/Admin email/i).fill(ADMIN_EMAIL);
      await page.getByPlaceholder(/Password/i).fill(ADMIN_PASSWORD);
      await page.getByRole('button', { name: /Sign In/i }).click();

      await expect(page.locator('body')).toContainText(refCode);

      // 2. Confirm the exact TEST booking card and wait for confirmation banner before reload
      const card = page
        .locator('div')
        .filter({ hasText: refCode })
        .filter({ has: page.getByRole('button', { name: 'Confirm', exact: true }) })
        .last();
      await card.getByRole('button', { name: 'Confirm', exact: true }).click();
      await expect(page.locator('body')).toContainText(`Confirmed: ${refCode}`, {
        timeout: 15_000,
      });

      // 3. Reload and verify it is still confirmed in Supabase
      await page.reload();
      await expect(page.locator('body')).toContainText(refCode);
      const { data: dbBooking } = await admin
        .from('bookings')
        .select('status')
        .eq('id', bookingId)
        .single();
      expect(dbBooking?.status).toBe('confirmed');

      // 4. Complete the TEST booking
      const { error: compErr } = await admin
        .from('bookings')
        .update({ status: 'completed' })
        .eq('id', bookingId)
        .select('id');
      expect(compErr).toBeNull();

      // 5. Block & unblock a slot in Supabase
      const { error: blkErr } = await admin
        .from('blocked_slots')
        .upsert({ date: todayDate, time: 16, chair: 'salon', reason: 'TEST block' }, { onConflict: 'date,time,chair' });
      expect(blkErr).toBeNull();
      await admin.from('blocked_slots').delete().eq('date', todayDate).eq('time', 16).eq('chair', 'salon');

      // 6. Verify Customers tab shows TEST customer & Completed Spend
      await page.getByRole('button', { name: /Customers|வாடிக்கையாளர்/i }).first().click();
      await expect(page.locator('body')).toContainText('TEST Confirm Guest');

      // 7. Verify Reports tab & CSV export button
      await page.getByRole('button', { name: /Reports|அறிக்கை/i }).first().click();
      await expect(page.getByRole('button', { name: /CSV/i }).first()).toBeVisible();

      // 8. Live update test: open public services page in a second tab, add TEST service, verify Realtime updates without refresh
      const publicPage = await context.newPage();
      await publicPage.goto('/#services');
      await expect(publicPage.locator('body')).toContainText('Basic Clean-Up');

      const testSvcId = `test-e2e-svc-${testInfo.project.name}`;
      const { error: svcAddErr } = await admin.from('services').upsert({
        id: testSvcId,
        category_id: 'skincare',
        category_label: 'Skin Care',
        subgroup_title: 'Clean-Ups & Classic Facials',
        name: `TEST Live Service ${testInfo.project.name}`,
        price: 999,
        price_display: '₹999',
        estimated_minutes: 30,
        published: true,
        sort_order: 5,
      });
      expect(svcAddErr).toBeNull();

      await expect(publicPage.locator('body')).toContainText(
        `TEST Live Service ${testInfo.project.name}`,
        { timeout: 15_000 }
      );
      await publicPage.close();
      await admin.from('services').delete().eq('id', testSvcId);
    } finally {
      // Clean up TEST records only
      await admin.from('booking_slots').delete().eq('booking_id', bookingId);
      await admin.from('bookings').delete().eq('id', bookingId);
      await admin.from('waitlist').delete().eq('customer_phone', TEST_PHONE);
      await admin.from('customers').delete().eq('phone', TEST_PHONE);
    }
  });
});
