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

interface MockServiceRow {
  id: string;
  category_id: string;
  category_label: string;
  subgroup_title: string;
  name: string;
  name_ta: string | null;
  price: number;
  price_display: string;
  is_onwards: boolean;
  qualifier: string | null;
  waxing_variant: string | null;
  booking_service_id: string;
  estimated_minutes: number;
  is_regular_essential: boolean;
  is_effective_pick: boolean;
  benefit_hint: string | null;
  benefit_hint_ta: string | null;
  published: boolean;
  sort_order: number;
  updated_at: string;
}

const INITIAL_SERVICES: MockServiceRow[] = [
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
];

type RpcBehavior = 'success' | 'conflict' | 'timeout-once' | 'unauthorized' | 'refresh-fail-once';

async function mockLivePublishApi(page: Page) {
  let rows: MockServiceRow[] = INITIAL_SERVICES.map((r) => ({ ...r }));
  let rpcBehavior: RpcBehavior = 'success';
  let refreshFailOnce = false;
  let adminReadCount = 0;
  const rpcCalls: Array<{ p_request_id: string; p_changes: Array<{ id: string; kind: string; after: Record<string, unknown> }> }> = [];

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
    adminReadCount += 1;
    if (refreshFailOnce) {
      refreshFailOnce = false;
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Simulated refresh failure' }),
      });
      return;
    }
    const url = route.request().url();
    const publishedOnly = url.includes('published=eq.true');
    const payload = publishedOnly ? rows.filter((r) => r.published) : rows;
    const total = payload.length;
    const range = total === 0 ? '*/0' : `0-${total - 1}/${total}`;
    await route.fulfill({
      status: 200,
      headers: { 'content-range': range, 'access-control-expose-headers': 'content-range' },
      contentType: 'application/json',
      body: JSON.stringify(payload),
    });
  });

  await page.route('**/rest/v1/rpc/admin_publish_catalogue_changes*', async (route) => {
    const body = JSON.parse(route.request().postData() ?? '{}') as {
      p_request_id: string;
      p_changes: Array<{ id: string; kind: string; after: Record<string, unknown> }>;
    };
    rpcCalls.push(body);

    if (rpcBehavior === 'unauthorized') {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ code: '42501', message: 'Administrator access required.' }),
      });
      return;
    }

    if (rpcBehavior === 'conflict') {
      rows = rows.map((r) =>
        r.id === 'sk-hydrafacial'
          ? { ...r, price: 1650, price_display: '₹1,650', updated_at: '2026-12-20T10:00:00.000Z' }
          : r
      );
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ code: '40001', message: 'CONFLICT: Concurrent modification' }),
      });
      return;
    }

    if (rpcBehavior === 'timeout-once') {
      rpcBehavior = 'success';
      await route.fulfill({
        status: 504,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Gateway timeout while waiting for response' }),
      });
      return;
    }

    if (rpcBehavior === 'refresh-fail-once') {
      rpcBehavior = 'success';
      refreshFailOnce = true;
    }

    // Apply approved changes atomically to mock store
    for (const ch of body.p_changes) {
      if (ch.kind === 'create') {
        rows.push({ ...(ch.after as unknown as MockServiceRow), updated_at: '2026-12-24T10:00:00.000Z' });
      } else {
        rows = rows.map((r) =>
          r.id === ch.id ? { ...r, ...(ch.after as unknown as Partial<MockServiceRow>), updated_at: '2026-12-24T10:00:00.000Z' } : r
        );
      }
    }

    // Delay briefly to let double-click test prove duplicate prevention
    await new Promise((r) => setTimeout(r, 150));

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        request_id: body.p_request_id,
        affected_ids: body.p_changes.map((c) => c.id),
        affected_count: body.p_changes.length,
        services: body.p_changes.map((c) => rows.find((r) => r.id === c.id)),
      }),
    });
  });

  for (const tbl of ['site_settings', 'bookings', 'waitlist', 'booking_slots', 'blocked_slots', 'holidays', 'categories', 'customers']) {
    await page.route(`**/rest/v1/${tbl}*`, async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });
  }

  return {
    rpcCalls,
    getAdminReadCount: () => adminReadCount,
    setBehavior: (b: RpcBehavior) => { rpcBehavior = b; },
  };
}

async function loginAndOpenServices(page: Page) {
  await page.goto('/#admin');
  await page.locator('input[type="email"]').fill('owner.demo@beblush.test');
  await page.locator('input[type="password"]').fill('DemoPass123!');
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole('button', { name: /^Services/i }).first()).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /^Services/i }).first().click();
  await expect(page.getByRole('heading', { name: 'Services & catalogue' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Korean Hydra Facial').first()).toBeVisible();
}

test.describe('Studio OS Live Atomic Catalogue Publishing Integration', () => {
  test('Full workflow: edit → draft → review → confirm → publish RPC → verify → clear draft → updated catalogue', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop workflow test');
    test.skip(
      process.env.VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH !== 'true',
      'Requires VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH=true on the Vite dev server'
    );
    const api = await mockLivePublishApi(page);
    await loginAndOpenServices(page);

    // Dynamic banner confirms live publishing flag is ON
    await expect(page.getByText('Atomic catalogue publishing enabled')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Publish changes$/ })).toBeDisabled();

    // 1. Edit service and save to draft
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await page.getByLabel('Price (INR)').fill('1850');
    await page.getByLabel('Duration (min)').fill('90');
    await page.getByRole('button', { name: 'Save to draft' }).click();

    // 2. Main publish button is enabled and routes through Review Drawer
    const mainPublishBtn = page.getByRole('button', { name: /Publish changes \(1\)/i });
    await expect(mainPublishBtn).toBeEnabled();
    await mainPublishBtn.click();

    // 3. Inside Review Drawer, Publish stays disabled until explicit confirmation checkbox is checked
    const drawerPublishBtn = page.getByRole('dialog').getByRole('button', { name: /^Publish changes$/ });
    await expect(drawerPublishBtn).toBeDisabled();
    await page.getByRole('dialog').getByRole('checkbox').check();
    await expect(drawerPublishBtn).toBeEnabled();

    // 4. Rapid double-click MUST trigger only one RPC call
    await drawerPublishBtn.dblclick();
    await expect(page.getByRole('dialog').getByText(/published, verified against the database/i)).toBeVisible({ timeout: 10_000 });
    expect(api.rpcCalls.length).toBe(1);
    expect(api.rpcCalls[0].p_changes.length).toBe(1);
    expect(api.rpcCalls[0].p_changes[0].id).toBe('sk-hydrafacial');
    expect(api.rpcCalls[0].p_changes[0].after.price).toBe(1850);
    expect(api.rpcCalls[0].p_changes[0].after.estimated_minutes).toBe(90);

    // 5. Draft cleared and updated catalogue reflected immediately
    await expect(page.getByRole('dialog').getByText('No pending changes.')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click();
    await expect(page.getByRole('table').getByText('₹1,850')).toBeVisible();
    await expect(page.getByRole('table').getByText('90 min')).toBeVisible();
    await expect(page.getByRole('button', { name: /Review changes \(0\)/i })).toBeVisible();

    // 6. Unauthorized failure preserves draft and displays friendly message
    api.setBehavior('unauthorized');
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await page.getByLabel('Price (INR)').fill('1950');
    await page.getByRole('button', { name: 'Save to draft' }).click();
    await page.getByRole('button', { name: /Publish changes \(1\)/i }).click();
    await page.getByRole('dialog').getByRole('checkbox').check();
    await page.getByRole('dialog').getByRole('button', { name: /^Publish changes$/ }).click();
    await expect(page.getByRole('dialog').getByText(/not authorized to publish/i)).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('checkbox')).not.toBeChecked();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click();
    await expect(page.getByRole('button', { name: /Review changes \(1\)/i })).toBeVisible();

    // 7. Server conflict (40001) preserves draft and shows conflict review
    api.setBehavior('conflict');
    await page.getByRole('button', { name: /Publish changes \(1\)/i }).click();
    await page.getByRole('dialog').getByRole('checkbox').check();
    await page.getByRole('dialog').getByRole('button', { name: /^Publish changes$/ }).click();
    await expect(page.getByRole('dialog').getByText(/Another administrator updated/i)).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Latest live server')).toBeVisible();
    // Rebase and resolve conflict explicitly
    await page.getByRole('dialog').getByRole('button', { name: /Keep my draft/i }).click();

    // 8. Uncertain outcome (504 timeout) locks edits & preserves exact requestId across module navigation
    api.setBehavior('timeout-once');
    const callsBeforeTimeout = api.rpcCalls.length;
    await page.getByRole('dialog').getByRole('checkbox').check();
    await page.getByRole('dialog').getByRole('button', { name: /^Publish changes$/ }).click();
    await expect(page.getByRole('dialog').getByText(/Reconciliation required before further edits/i)).toBeVisible();
    const firstReqId = api.rpcCalls[callsBeforeTimeout].p_request_id;
    const firstPayload = api.rpcCalls[callsBeforeTimeout].p_changes;
    await expect(page.getByRole('dialog').getByText(new RegExp(firstReqId))).toBeVisible();

    // Navigate away to another Studio OS module and back within same session
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click();
    await page.getByRole('button', { name: /^Overview/i }).first().click();
    await page.getByRole('button', { name: /^Services/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Services & catalogue' })).toBeVisible();
    await expect(page.getByText(/previous publish attempt has an unconfirmed outcome/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit' }).first()).toBeDisabled();

    // Reopen review drawer: exact same requestId preserved -> reconcile replays exact same payload & requestId
    await page.getByRole('button', { name: /Review changes/i }).click();
    await expect(page.getByRole('dialog').getByText(new RegExp(firstReqId))).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /Reconcile \/ retry same request/i }).click();
    await expect(page.getByRole('dialog').getByText(/published, verified against the database/i)).toBeVisible();
    expect(api.rpcCalls[callsBeforeTimeout + 1].p_request_id).toBe(firstReqId);
    expect(api.rpcCalls[callsBeforeTimeout + 1].p_changes).toEqual(firstPayload);
    await expect(page.getByRole('dialog').getByText('No pending changes.')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click();

    // 9. Tamil UI displays dynamic enabled copy
    await page.getByRole('button', { name: /தமிழ்/i }).first().click();
    await expect(page.getByText('பாதுகாப்பான பட்டியல் வெளியீடு இயக்கப்பட்டுள்ளது')).toBeVisible();
    await expect(page.getByRole('button', { name: /மாற்றங்களை வெளியிடு/i }).first()).toBeVisible();
  });
});
