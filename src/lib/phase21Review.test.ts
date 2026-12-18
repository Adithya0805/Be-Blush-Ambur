import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSlotStartEpochMs,
  formatLocalDate,
  getEligibleChairsForSelection,
  localizeBookingErrorMessage,
} from './bookingRules.js';
import bookSlotHandler from '../../api/book-slot';
import bookingPassHandler from '../../api/booking-pass';

test('IST Asia/Kolkata date and slot timestamp helpers are timezone-deterministic', () => {
  // 2026-12-18T18:30:00Z is 2026-12-19 00:00:00 IST (+05:30)
  const utcEvening = new Date('2026-12-18T18:30:00.000Z');
  assert.equal(formatLocalDate(utcEvening), '2026-12-19');

  const slotMs = computeSlotStartEpochMs('2026-12-19', 10);
  assert.equal(slotMs, Date.parse('2026-12-19T10:00:00+05:30'));
});

test('Explicit chair eligibility restricts regular services to salon and bridal to bridal', () => {
  assert.deepEqual(getEligibleChairsForSelection(false), ['salon']);
  assert.deepEqual(getEligibleChairsForSelection(true), ['bridal']);
});

test('localizeBookingErrorMessage localizes server errors to Tamil', () => {
  const taMax = localizeBookingErrorMessage('Maximum 2 active holds allowed per phone number.', 'ta');
  assert.match(taMax, /அதிகபட்சம் 2/);

  const taBridal = localizeBookingErrorMessage(
    'Bridal and special-event services require the Bridal Suite.',
    'ta'
  );
  assert.match(taBridal, /பிரைடல்/);
});

test('api/book-slot and api/booking-pass fail closed (503) when rate-limit RPC is unreachable', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Unreachable local port ensures supabase.rpc('check_rate_limit') returns an error
  process.env.SUPABASE_URL = 'http://127.0.0.1:59999';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-test-key';

  try {
    let s1 = 0;
    let b1: Record<string, unknown> = {};
    await bookSlotHandler(
      {
        method: 'POST',
        body: {
          p_date: '2099-05-10',
          p_time: 10,
          p_chair: 'salon',
          p_slot_count: 1,
          p_service_id: 'th-eyebrow',
          p_customer_name: 'Test Guest',
          p_customer_phone: '9876543210',
        },
      },
      {
        setHeader: () => {},
        status: (code) => ({
          json: (d) => {
            s1 = code;
            b1 = (d ?? {}) as Record<string, unknown>;
          },
        }),
      }
    );
    assert.equal(s1, 503);
    assert.match(String(b1.error || ''), /temporarily busy/i);

    let s2 = 0;
    let b2: Record<string, unknown> = {};
    await bookingPassHandler(
      {
        method: 'POST',
        body: {
          action: 'status',
          p_reference: 'BB-261219-AB12',
          p_phone: '9876543210',
        },
      },
      {
        setHeader: () => {},
        status: (code) => ({
          json: (d) => {
            s2 = code;
            b2 = (d ?? {}) as Record<string, unknown>;
          },
        }),
      }
    );
    assert.equal(s2, 503);
    assert.match(String(b2.error || ''), /temporarily busy/i);
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});
