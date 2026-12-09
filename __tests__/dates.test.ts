import { describe, expect, it } from '@jest/globals';
import {
  addDays,
  addMonths,
  daysInMonth,
  daysInMonthKey,
  daysLeftInMonth,
  dueDateKey,
  dueLabel,
  diffDays,
  formatMonthLong,
  isDateKey,
  lastDayOfMonth,
  monthKeyOf,
  toDateKey,
} from '@/lib/dates';

describe('dueDateKey', () => {
  it('clamps day 29, 30 and 31 to the last day of shorter months', () => {
    expect(dueDateKey('2026-02', 31)).toBe('2026-02-28');
    expect(dueDateKey('2028-02', 30)).toBe('2028-02-29'); // leap year
    expect(dueDateKey('2026-04', 31)).toBe('2026-04-30');
    expect(dueDateKey('2026-12', 31)).toBe('2026-12-31');
  });

  it('keeps normal days untouched', () => {
    expect(dueDateKey('2026-03', 5)).toBe('2026-03-05');
    expect(dueDateKey('2026-03', 1)).toBe('2026-03-01');
  });
});

describe('month math', () => {
  it('counts days in month', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
    expect(daysInMonthKey('2026-04')).toBe(30);
  });

  it('adds months across year end', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-11', 3)).toBe('2027-02');
  });

  it('finds the last day', () => {
    expect(lastDayOfMonth('2028-02')).toBe('2028-02-29');
    expect(lastDayOfMonth('2026-12')).toBe('2026-12-31');
  });
});

describe('date keys', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('diffs days across month and year ends', () => {
    expect(diffDays('2026-12-31', '2027-01-01')).toBe(1);
    expect(diffDays('2028-02-28', '2028-03-01')).toBe(2);
    expect(diffDays('2026-12-09', '2026-12-01')).toBe(-8);
  });

  it('validates keys', () => {
    expect(isDateKey('2026-12-09')).toBe(true);
    expect(isDateKey('2026-02-30')).toBe(false);
    expect(isDateKey('09-12-2026')).toBe(false);
  });

  it('uses local dates without time zone shift', () => {
    const date = new Date(2026, 11, 9, 23, 30);
    expect(toDateKey(date)).toBe('2026-12-09');
    expect(monthKeyOf('2026-12-09')).toBe('2026-12');
  });
});

describe('daysLeftInMonth', () => {
  it('includes today', () => {
    expect(daysLeftInMonth('2026-12-01')).toBe(31);
    expect(daysLeftInMonth('2026-12-09')).toBe(23);
    expect(daysLeftInMonth('2026-12-31')).toBe(1);
    expect(daysLeftInMonth('2028-02-28')).toBe(2);
  });
});

describe('labels', () => {
  it('labels due dates', () => {
    expect(dueLabel('2026-12-09', '2026-12-09')).toBe('Hari ini');
    expect(dueLabel('2026-12-10', '2026-12-09')).toBe('Besok');
    expect(dueLabel('2026-12-12', '2026-12-09')).toBe('3 hari lagi');
    expect(dueLabel('2026-12-07', '2026-12-09')).toBe('Terlambat 2 hari');
  });

  it('formats Indonesian month names', () => {
    expect(formatMonthLong('2026-12')).toBe('Desember 2026');
    expect(formatMonthLong('2026-08')).toBe('Agustus 2026');
  });
});
