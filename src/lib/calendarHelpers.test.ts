import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthCalendarGrid,
  getMonthRange,
  getWeekdayLabels,
  shiftMonth,
} from './calendarHelpers.js';

test('getMonthRange handles regular and leap-year February boundaries', () => {
  assert.deepEqual(getMonthRange(2026, 11), {
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    monthKey: '2026-12',
    daysInMonth: 31,
  });

  assert.deepEqual(getMonthRange(2028, 1), {
    startDate: '2028-02-01',
    endDate: '2028-02-29',
    monthKey: '2028-02',
    daysInMonth: 29,
  });
});

test('buildMonthCalendarGrid outputs complete 7-day weeks with leading/trailing dates', () => {
  const dec2026 = buildMonthCalendarGrid(2026, 11); // Dec 1, 2026 is Tuesday (index 2)
  assert.equal(dec2026.length % 7, 0);
  assert.equal(dec2026[0].dateStr, '2026-11-29');
  assert.equal(dec2026[0].inCurrentMonth, false);
  assert.equal(dec2026[2].dateStr, '2026-12-01');
  assert.equal(dec2026[2].inCurrentMonth, true);
  const currentMonthCells = dec2026.filter((c) => c.inCurrentMonth);
  assert.equal(currentMonthCells.length, 31);
});

test('shiftMonth wraps cleanly across year boundaries and returns EN/TA weekdays', () => {
  assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, monthIndex0: 0 });
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, monthIndex0: 11 });
  assert.equal(getWeekdayLabels('en').length, 7);
  assert.equal(getWeekdayLabels('ta').length, 7);
});
