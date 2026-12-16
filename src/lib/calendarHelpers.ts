import { pad2 } from './bookingRules.js';

export interface CalendarMonthCell {
  dateStr: string;
  dayNum: number;
  inCurrentMonth: boolean;
}

export function getMonthRange(year: number, monthIndex0: number): {
  startDate: string;
  endDate: string;
  monthKey: string;
  daysInMonth: number;
} {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const monthNum = pad2(monthIndex0 + 1);
  return {
    startDate: `${year}-${monthNum}-01`,
    endDate: `${year}-${monthNum}-${pad2(daysInMonth)}`,
    monthKey: `${year}-${monthNum}`,
    daysInMonth,
  };
}

export function buildMonthCalendarGrid(year: number, monthIndex0: number): CalendarMonthCell[] {
  const firstWeekday = new Date(year, monthIndex0, 1).getDay(); // 0 = Sun
  const { daysInMonth } = getMonthRange(year, monthIndex0);
  const cells: CalendarMonthCell[] = [];

  // Previous month leading padding
  const prevMonthDays = new Date(year, monthIndex0, 0).getDate();
  const prevDt = new Date(year, monthIndex0 - 1, 1);
  const prevPrefix = `${prevDt.getFullYear()}-${pad2(prevDt.getMonth() + 1)}`;
  for (let i = firstWeekday - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    cells.push({
      dateStr: `${prevPrefix}-${pad2(dayNum)}`,
      dayNum,
      inCurrentMonth: false,
    });
  }

  // Current month days
  const currPrefix = `${year}-${pad2(monthIndex0 + 1)}`;
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      dateStr: `${currPrefix}-${pad2(d)}`,
      dayNum: d,
      inCurrentMonth: true,
    });
  }

  // Trailing next month padding to complete 7-col rows
  const nextDt = new Date(year, monthIndex0 + 1, 1);
  const nextPrefix = `${nextDt.getFullYear()}-${pad2(nextDt.getMonth() + 1)}`;
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({
      dateStr: `${nextPrefix}-${pad2(nextDay)}`,
      dayNum: nextDay,
      inCurrentMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

export function shiftMonth(
  year: number,
  monthIndex0: number,
  delta: -1 | 1
): { year: number; monthIndex0: number } {
  const dt = new Date(year, monthIndex0 + delta, 1);
  return { year: dt.getFullYear(), monthIndex0: dt.getMonth() };
}

export function formatMonthTitle(year: number, monthIndex0: number, lang: 'en' | 'ta'): string {
  const dt = new Date(year, monthIndex0, 1);
  return dt.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function getWeekdayLabels(lang: 'en' | 'ta'): string[] {
  if (lang === 'ta') {
    return ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];
  }
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}
