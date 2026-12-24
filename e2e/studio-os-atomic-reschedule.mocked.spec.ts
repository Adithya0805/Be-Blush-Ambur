import { test, expect, Page } from '@playwright/test';

const SYNTHETIC_ADMIN_USER = {
  id: '00000000-0000-0000-0000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'owner.demo@beblush.test',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { name: 'Studio Owner Demo' },
  created_at: '2026-01-01T00:00:00.000Z',
};

function futureDateKolkata(daysAhead: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + daysAhead * 86_400_000));
}

async function setupRescheduleMock(page: Page) {
  const d1 = futureDateKolkata(2);
  const dHoliday = futureDateKolkata(3);

  let bookingRow = {
    id: 'bk_resch_001',
    reference_code: 'BB-RESCH-01',
    pass_key: 'BB-RESCH-01_9000012345',
    chair: 'salon',
    date: d1,
    time: 11,
    slot_count: 2,
    slot_key: `${d1}_salon_11-00`,
    slot_keys: [`${d1}_salon_11-00`, `${d1}_salon_12-00`],
    estimated_minutes: 120,
    start_epoch_ms: Date.parse(`${d1}T11:00:00+05:30`),
    service_id: 'sk-hydrafacial',
    service_name: 'Korean Hydra Facial',
    price_inr: 1800,
    price_label: '₹1,800',
    customer_name: 'Ananya Demo',
    customer_phone: '9000012345',
    notes: '',
    status: 'confirmed',
    source: 'online',
    payment_terms: 'pay_at_studio',
    created_at: new Date().toISOString(),
    expires_at: null,
  };

  let locks: Array<{
    date: string;
    time: number;
    chair: string;
    slot_key: string;
    status: string;
    booking_id: string | null;
    expires_at: string | null;
  }> = [
    { date: d1, time: 11, chair: 'salon', slot_key: `${d1}_salon_11-00`, status: 'confirmed', booking_id: bookingRow.id, expires_at: null },
    { date: d1, time: 12, chair: 'salon', slot_key: `${d1}_salon_12-00`, status: 'confirmed', booking_id: bookingRow.id, expires_at: null },
    { date: d1, time: 15, chair: 'salon', slot_key: `${d1}_salon_15-00`, status: 'confirmed', booking_id: 'bk_other_002', expires_at: null },
  ];

  let failAvailabilityOnce = false;
  let rpcMode: 'success' | 'occupied' | 'timeout-committed' = 'success';
  const rpcCalls: Array<{ p_booking_id: string; p_new_date: string; p_new_time: number; p_new_chair: string }> = [];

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
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(SYNTHETIC_ADMIN_USER) });
  });

  await page.route('**/rest/v1/admins*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user_id: SYNTHETIC_ADMIN_USER.id }) });
  });

  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 'site',
          salon_open_hour: 9,
          salon_close_hour: 21,
          bridal_open_hour: 4,
          bridal_close_hour: 21,
          published: true,
        },
      ]),
    });
  });

  await page.route('**/rest/v1/holidays*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { id: 'hol_1', date: dHoliday, label: 'Studio Holiday', chair_scope: 'all', published: true },
      ]),
    });
  });

  await page.route('**/rest/v1/bookings*', async (route) => {
    const url = route.request().url();
    if (url.includes(`id=eq.${bookingRow.id}`)) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(bookingRow) });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: { 'content-range': '0-0/1', 'access-control-expose-headers': 'content-range' },
      contentType: 'application/json',
      body: JSON.stringify([bookingRow]),
    });
  });

  await page.route('**/rest/v1/booking_slots*', async (route) => {
    if (failAvailabilityOnce) {
      failAvailabilityOnce = false;
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Slot read failed' }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(locks) });
  });

  await page.route('**/rest/v1/rpc/admin_reschedule_booking*', async (route) => {
    const body = JSON.parse(route.request().postData() ?? '{}') as {
      p_booking_id: string;
      p_new_date: string;
      p_new_time: number;
      p_new_chair: string;
    };
    rpcCalls.push(body);

    if (rpcMode === 'occupied') {
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ code: 'P0001', message: 'Selected target slot is already reserved by another appointment.' }),
      });
      return;
    }

    const applyMove = () => {
      bookingRow = {
        ...bookingRow,
        date: body.p_new_date,
        time: body.p_new_time,
        chair: body.p_new_chair,
        slot_key: `${body.p_new_date}_${body.p_new_chair}_${String(body.p_new_time).padStart(2, '0')}-00`,
        slot_keys: [
          `${body.p_new_date}_${body.p_new_chair}_${String(body.p_new_time).padStart(2, '0')}-00`,
          `${body.p_new_date}_${body.p_new_chair}_${String(body.p_new_time + 1).padStart(2, '0')}-00`,
        ],
        start_epoch_ms: Date.parse(`${body.p_new_date}T${String(body.p_new_time).padStart(2, '0')}:00:00+05:30`),
      };
      locks = [
        ...locks.filter((l) => l.booking_id !== bookingRow.id),
        { date: body.p_new_date, time: body.p_new_time, chair: body.p_new_chair, slot_key: bookingRow.slot_keys[0], status: 'confirmed', booking_id: bookingRow.id, expires_at: null },
        { date: body.p_new_date, time: body.p_new_time + 1, chair: body.p_new_chair, slot_key: bookingRow.slot_keys[1], status: 'confirmed', booking_id: bookingRow.id, expires_at: null },
      ];
    };

    if (rpcMode === 'timeout-committed') {
      rpcMode = 'success';
      applyMove();
      await route.fulfill({ status: 504, contentType: 'application/json', body: JSON.stringify({ message: 'Gateway timeout' }) });
      return;
    }

    await new Promise((r) => setTimeout(r, 120));
    applyMove();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: bookingRow.id,
        date: bookingRow.date,
        time: bookingRow.time,
        chair: bookingRow.chair,
        slot_count: bookingRow.slot_count,
        slot_keys: bookingRow.slot_keys,
        estimated_minutes: bookingRow.estimated_minutes,
        price_inr: bookingRow.price_inr,
        service_name: bookingRow.service_name,
        status: bookingRow.status,
      }),
    });
  });

  for (const tbl of ['blocked_slots', 'waitlist', 'services', 'categories', 'customers', 'offers', 'gallery']) {
    await page.route(`**/rest/v1/${tbl}*`, async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
  }

  return {
    d1,
    dHoliday,
    rpcCalls,
    getBooking: () => bookingRow,
    getLocks: () => locks,
    failNextAvailability: () => { failAvailabilityOnce = true; },
    setRpcMode: (m: 'success' | 'occupied' | 'timeout-committed') => { rpcMode = m; },
  };
}

async function login(page: Page) {
  await page.goto('/#admin');
  await page.locator('input[type="email"]').fill('owner.demo@beblush.test');
  await page.locator('input[type="password"]').fill('DemoPass123!');
  await page.locator('button[type="submit"]').click();
}

test.describe('Studio OS Atomic Admin Rescheduling Integration', () => {
  test('Desktop Appointments & Calendar entry points, availability guard, conflict, double-click, timeout reconciliation, and Tamil UI', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop workflow test');
    test.skip(
      process.env.VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE !== 'true',
      'Requires VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE=true on Vite server'
    );

    const api = await setupRescheduleMock(page);
    await login(page);

    await page.getByRole('button', { name: /^Appointments/i }).first().click();
    await expect(page.getByText('Ananya Demo').first()).toBeVisible({ timeout: 10_000 });

    // 1. Availability load failure blocks confirmation
    api.failNextAvailability();
    await page.getByRole('table').getByRole('button', { name: 'Reschedule' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/Could not verify live chair availability/i)).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Confirm Reschedule/i })).toBeDisabled();
    await dialog.getByRole('button', { name: /Retry availability/i }).click();
    await expect(dialog.getByText(/Preserved: ₹1,800 · 120 min \(2 hr\) · Salon Chair/i)).toBeVisible();

    // 2. Holiday date shows closure notice and blocks confirm
    await dialog.locator('input[type="date"]').fill(api.dHoliday);
    await expect(dialog.getByText(/Studio holiday closure/i)).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Confirm Reschedule/i })).toBeDisabled();
    await dialog.locator('input[type="date"]').fill(api.d1);

    // 3. Occupied RPC rejection preserves original booking & slot allocation
    api.setRpcMode('occupied');
    await dialog.getByRole('button', { name: /1:00 PM/i }).click();
    await dialog.getByRole('button', { name: /Confirm Reschedule/i }).click();
    await expect(dialog.getByText(/already reserved by another appointment/i)).toBeVisible();
    expect(api.getBooking().time).toBe(11);
    expect(api.getLocks().filter((l) => l.booking_id === 'bk_resch_001').map((l) => l.time)).toEqual([11, 12]);

    // 4. Successful reschedule with rapid double-click fires ONLY 1 RPC and preserves historical price/duration
    api.setRpcMode('success');
    const callsBefore = api.rpcCalls.length;
    await dialog.getByRole('button', { name: /1:00 PM/i }).click();
    await dialog.getByRole('button', { name: /Confirm Reschedule/i }).dblclick();
    await expect(dialog).toHaveCount(0);
    expect(api.rpcCalls.length).toBe(callsBefore + 1);
    expect(api.getBooking().time).toBe(13);
    expect(api.getBooking().price_inr).toBe(1800);
    expect(api.getBooking().slot_count).toBe(2);

    // 5. Calendar entry point wires actual dialog + 504 timeout state persists across close & module navigation
    api.setRpcMode('timeout-committed');
    await page.getByRole('button', { name: /^Calendar/i }).first().click();
    await expect(page.getByRole('button', { name: /Next/i }).first()).toBeVisible();
    await page.locator('input[type="date"]').first().fill(api.d1);
    await expect(page.getByText('Ananya Demo').first()).toBeVisible({ timeout: 10_000 });
    await page.getByText('Ananya Demo').first().click();
    const drawer = page.getByRole('dialog');
    await drawer.getByRole('button', { name: 'Reschedule' }).click();
    const calDialog = page.getByRole('dialog');
    await expect(calDialog.getByText(/Preserved: ₹1,800/i)).toBeVisible();
    await calDialog.getByRole('button', { name: /5:00 PM/i }).click();
    await calDialog.getByRole('button', { name: /Confirm Reschedule/i }).click();
    await expect(calDialog.getByText(/Confirm reschedule outcome before retrying/i)).toBeVisible();

    // Close dialog, navigate across modules (Calendar -> Appointments -> Overview -> Calendar), reopen:
    // unresolved state MUST still lock another reschedule attempt until reconciliation succeeds!
    const rpcCountAfterTimeout = api.rpcCalls.length;
    await calDialog.getByRole('button', { name: /Keep Current Slot/i }).click();
    await page.getByRole('button', { name: /^Appointments/i }).first().click();
    await page.getByRole('button', { name: /^Overview/i }).first().click();
    await page.getByRole('button', { name: /^Calendar/i }).first().click();
    await page.locator('input[type="date"]').first().fill(api.d1);
    await expect(page.getByText('Ananya Demo').first()).toBeVisible({ timeout: 10_000 });
    await page.getByText('Ananya Demo').first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Reschedule' }).click();
    const reopenedDialog = page.getByRole('dialog');
    await expect(reopenedDialog.getByText(/Confirm reschedule outcome before retrying/i)).toBeVisible();
    await expect(reopenedDialog.locator('input[type="date"]')).toBeDisabled();
    await expect(reopenedDialog.getByRole('button', { name: /Confirm Reschedule/i })).toHaveCount(0);
    await reopenedDialog.getByRole('button', { name: /Check booking status/i }).click();
    await expect(reopenedDialog).toHaveCount(0);
    expect(api.rpcCalls.length).toBe(rpcCountAfterTimeout);
    expect(api.getBooking().time).toBe(17);

    // 6. Tamil UI displays localized reschedule copy
    await page.getByRole('button', { name: /தமிழ்/i }).first().click();
    await expect(page.getByRole('button', { name: /முன்பதிவுகள்/i }).first()).toBeVisible();
  });

  test('Mobile detail drawer enables atomic reschedule with zero horizontal overflow', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile workflow test');
    test.skip(
      process.env.VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE !== 'true',
      'Requires VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE=true on Vite server'
    );

    const api = await setupRescheduleMock(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    await page.getByRole('button', { name: /Appointments/i }).first().click();
    const mobileList = page.locator('.md\\:hidden');
    await expect(mobileList.getByText('Ananya Demo').first()).toBeVisible({ timeout: 10_000 });
    await mobileList.getByRole('button', { name: 'Details' }).first().click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByRole('button', { name: 'Reschedule' })).toBeEnabled();
    await drawer.getByRole('button', { name: 'Reschedule' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/Preserved: ₹1,800/i)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await dialog.getByRole('button', { name: /1:00 PM/i }).click();
    await dialog.getByRole('button', { name: /Confirm Reschedule/i }).click();
    await expect(dialog).toHaveCount(0);
    expect(api.getBooking().time).toBe(13);
  });
});
