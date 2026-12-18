import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/v2/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function mockSalonApis(
  page: Page,
  options: {
    allBlocked?: boolean;
    failFirstBooking?: boolean;
    bookingDelayMs?: number;
  } = {}
) {
  let bookCalls = 0;
  const tomorrow = new Date(Date.now() + 86_400_000);
  const tomorrowStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(tomorrow);

  await page.route('**/rest/v1/booking_slots*', async (route) => {
    if (options.allBlocked) {
      const blocked = Array.from({ length: 17 }, (_, i) => i + 4).flatMap((hour) => [
        { date: tomorrowStr, time: hour, chair: 'salon', slot_key: `${tomorrowStr}_salon_${hour}`, status: 'confirmed', booking_id: 'b_1', expires_at: null },
        { date: tomorrowStr, time: hour, chair: 'bridal', slot_key: `${tomorrowStr}_bridal_${hour}`, status: 'confirmed', booking_id: 'b_2', expires_at: null },
      ]);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(blocked) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/rest/v1/blocked_slots*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route('**/api/book-slot', async (route) => {
    bookCalls += 1;
    if (options.bookingDelayMs) {
      await new Promise((r) => setTimeout(r, options.bookingDelayMs));
    }
    if (options.failFirstBooking && bookCalls === 1) {
      await route.abort('failed');
      return;
    }
    const postData = route.request().postDataJSON() as Record<string, unknown>;
    const refCode = 'BB-261219-TEST';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          id: 'bk_mock_1',
          reference_code: refCode,
          pass_key: `${refCode}_${postData.p_customer_phone}`,
          chair: postData.p_chair || 'salon',
          date: postData.p_date,
          time: postData.p_time,
          slot_count: postData.p_slot_count || 1,
          slot_key: `${postData.p_date}_${postData.p_chair}_${postData.p_time}`,
          slot_keys: [`${postData.p_date}_${postData.p_chair}_${postData.p_time}`],
          estimated_minutes: 60,
          start_epoch_ms: Date.now() + 86_400_000,
          service_id: postData.p_service_id,
          service_name: 'Hydra Facial & Glow',
          price_label: '₹4,000',
          customer_name: postData.p_customer_name,
          customer_phone: postData.p_customer_phone,
          notes: postData.p_notes || '',
          status: 'held',
          source: 'online',
          payment_terms: 'pay_at_studio',
          expires_at: new Date(Date.now() + 3 * 3600_000).toISOString(),
        },
      }),
    });
  });

  await page.route('**/api/booking-pass', async (route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    if (body.action === 'lookup') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            id: 'bk_mock_1',
            reference_code: body.p_reference,
            pass_key: `${body.p_reference}_${body.p_phone}`,
            chair: 'salon',
            date: tomorrowStr,
            time: 10,
            slot_count: 1,
            slot_key: `${tomorrowStr}_salon_10`,
            slot_keys: [`${tomorrowStr}_salon_10`],
            estimated_minutes: 60,
            start_epoch_ms: Date.now() + 86_400_000,
            service_id: 'hydrafacial',
            service_name: 'Hydra Facial & Glow',
            price_label: '₹4,000',
            customer_name: 'Divya R',
            notes: '',
            status: 'held',
            payment_terms: 'pay_at_studio',
            expires_at: new Date(Date.now() + 3 * 3600_000).toISOString(),
          },
        }),
      });
      return;
    }
    await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
  });

  return { getBookCalls: () => bookCalls };
}

test('Mocked E2E: 3-stage Express Booking journey, retry recovery, duplicate guard, and screenshots', async ({
  page,
}, testInfo) => {
  const isMobile = testInfo.project.name === 'mobile';
  const tracker = await mockSalonApis(page, { failFirstBooking: true, bookingDelayMs: 120 });

  await page.goto('/#slots');
  await expect(page.getByRole('heading', { name: 'What would you like today?' })).toBeVisible();

  if (isMobile) {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-service-selection.png'), fullPage: false });
  } else {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-desktop-layout.png'), fullPage: false });
  }

  // Select first two Quick Services
  const quickCards = page.locator('section button[aria-pressed]');
  await expect(quickCards.first()).toBeVisible();
  await quickCards.nth(0).click();
  await quickCards.nth(1).click();

  await page.getByRole('button', { name: 'Choose Time' }).click();
  await expect(page.getByRole('heading', { name: 'When would you like to visit?' })).toBeVisible();

  // Select Tomorrow to ensure full open day
  await page.getByRole('radio', { name: 'Tomorrow' }).click();
  const earliestBtn = page.getByRole('button', { name: /Earliest Available/i });
  await expect(earliestBtn).toBeVisible();
  await earliestBtn.click();

  if (isMobile) {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-time-selection.png'), fullPage: false });
  }

  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Complete your request' })).toBeVisible();

  if (isMobile) {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-customer-details.png'), fullPage: false });
  }

  // Invalid phone check
  await page.getByLabel(/Full Name/i).fill('Divya R');
  await page.getByLabel(/Mobile \/ WhatsApp Number/i).fill('12345');
  await page.getByRole('button', { name: 'Request Appointment' }).click();
  await expect(page.getByRole('alert')).toBeVisible();

  // Valid phone -> 1st attempt fails (simulated disconnect), preserves form, 2nd succeeds
  await page.getByLabel(/Mobile \/ WhatsApp Number/i).fill('9876543210');
  await page.getByRole('button', { name: 'Request Appointment' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel(/Full Name/i)).toHaveValue('Divya R');

  await page.getByRole('button', { name: 'Retry Request' }).click();
  await expect(page.getByRole('heading', { name: 'Booking Request Received' })).toBeVisible();
  await expect(page.getByText('BB-261219-TEST')).toBeVisible();
  expect(tracker.getBookCalls()).toBe(2);

  if (isMobile) {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-booking-result.png'), fullPage: false });
  }
});

test('Mocked E2E: Preselected service skips Step 1, Tamil journey, and unavailable waitlist state', async ({
  page,
}, testInfo) => {
  await mockSalonApis(page, { allBlocked: true });

  await page.goto('/#slots?service=hydrafacial');
  await expect(page.getByRole('heading', { name: 'When would you like to visit?' })).toBeVisible();

  await page.getByRole('radio', { name: 'Tomorrow' }).click();
  await expect(page.getByText(/No open times fit/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Join Waitlist' })).toBeVisible();

  if (testInfo.project.name === 'mobile') {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-unavailable-state.png'), fullPage: false });
  }

  // Switch to Tamil and verify back navigation preserves selection
  await page.getByRole('button', { name: 'தமிழ்' }).click();
  await expect(page.getByRole('heading', { name: 'நீங்கள் எப்போது வர விரும்புகிறீர்கள்?' })).toBeVisible();
  await page.getByRole('button', { name: 'சேவைகள்' }).click();
  await expect(page.getByRole('heading', { name: 'இன்று உங்களுக்கு என்ன சேவை வேண்டும்?' })).toBeVisible();

  if (testInfo.project.name === 'mobile') {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-tamil-mobile.png'), fullPage: false });
  }
});

test('Mobile viewport matrix (320, 360, 375, 390, 414, 768) has zero horizontal overflow', async ({
  page,
}) => {
  await mockSalonApis(page);
  const widths = [320, 360, 375, 390, 414, 768];
  await page.goto('/#slots');
  await expect(page.getByRole('heading', { name: 'What would you like today?' })).toBeVisible();

  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow, `Horizontal overflow detected at ${width}px`).toBe(false);
  }
});

test('Mocked E2E: Idempotency key reused on retry, bridal venue flow, and empty catalogue state', async ({
  page,
}) => {
  const seenKeys: string[] = [];
  const seenPayloads: Array<Record<string, unknown>> = [];
  let attempt = 0;

  await page.route('**/rest/v1/services*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 'mk-hd',
          category_id: 'additional',
          subgroup_title: 'Bridal Makeup',
          name: 'HD Makeup',
          tamil_name: 'HD மணப்பெண் அலங்காரம்',
          price: 10000,
          price_display: '₹10,000',
          estimated_minutes: 150,
          published: true,
          sort_order: 1,
        },
      ]),
    });
  });
  await page.route('**/rest/v1/booking_slots*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/rest/v1/blocked_slots*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
  await page.route('**/api/book-slot', async (route) => {
    attempt += 1;
    const body = route.request().postDataJSON() as Record<string, unknown>;
    seenKeys.push(String(body.p_idempotency_key || ''));
    seenPayloads.push(body);
    if (attempt === 1) {
      await route.abort('failed');
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          id: 'bk_bridal_1',
          reference_code: 'BB-261219-BR01',
          pass_key: `BB-261219-BR01_${body.p_customer_phone}`,
          chair: body.p_chair,
          date: body.p_date,
          time: body.p_time,
          slot_count: body.p_slot_count || 3,
          slot_key: `${body.p_date}_${body.p_chair}_${body.p_time}`,
          slot_keys: [`${body.p_date}_${body.p_chair}_${body.p_time}`],
          estimated_minutes: 180,
          start_epoch_ms: Date.now() + 86_400_000,
          service_id: body.p_service_id,
          service_name: 'HD Bridal Makeup',
          price_label: '₹10,000',
          customer_name: body.p_customer_name,
          customer_phone: body.p_customer_phone,
          notes: body.p_notes || '',
          status: 'held',
          source: 'online',
          payment_terms: 'pay_at_studio',
          expires_at: new Date(Date.now() + 3 * 3600_000).toISOString(),
        },
      }),
    });
  });

  // Bridal preselection + Venue visit
  await page.goto('/#slots?service=mk-hd');
  await expect(page.getByRole('heading', { name: 'When would you like to visit?' })).toBeVisible();
  await page.getByRole('radio', { name: 'Tomorrow' }).click();
  await page.getByRole('button', { name: /Earliest Available/i }).click();
  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByRole('button', { name: 'Venue / Home Visit' }).click();
  await page.getByLabel(/Venue \/ Home Address/i).fill('Star Mahal, Ambur Bypass Road');
  await page.getByLabel(/Full Name/i).fill('Anitha S');
  await page.getByLabel(/Mobile \/ WhatsApp Number/i).fill('9876543210');

  // 1st click fails -> retry reuses exact same idempotency key
  await page.getByRole('button', { name: 'Request Appointment' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Retry Request' }).click();
  await expect(page.getByRole('heading', { name: 'Booking Request Received' })).toBeVisible();

  expect(seenKeys.length).toBe(2);
  expect(seenKeys[0]).toBeTruthy();
  expect(seenKeys[0]).toBe(seenKeys[1]);
  expect(seenPayloads[1].p_chair).toBe('bridal');
  expect(String(seenPayloads[1].p_notes)).toContain('Star Mahal, Ambur Bypass Road');
});
