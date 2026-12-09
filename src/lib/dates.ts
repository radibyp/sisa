/**
 * Calendar dates are stored as local "YYYY-MM-DD" keys so that a time zone
 * change never moves a transaction to another day.
 */

export type DateKey = string;
export type MonthKey = string; // "YYYY-MM"

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function toDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

export function monthKeyOf(key: DateKey): MonthKey {
  return key.slice(0, 7);
}

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = fromDateKey(value);
  return toDateKey(date) === value;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function daysInMonthKey(month: MonthKey): number {
  const [year, monthNumber] = month.split('-').map(Number);
  return daysInMonth(year ?? 1970, monthNumber ?? 1);
}

export function firstDayOfMonth(month: MonthKey): DateKey {
  return `${month}-01`;
}

export function lastDayOfMonth(month: MonthKey): DateKey {
  return `${month}-${pad(daysInMonthKey(month))}`;
}

/** Days from a to b (b - a). Negative when b is before a. */
export function diffDays(a: DateKey, b: DateKey): number {
  const from = fromDateKey(a);
  const to = fromDateKey(b);
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86_400_000);
}

/** Add days to a date key, rolling over months and years. */
export function addDays(key: DateKey, days: number): DateKey {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** Add months to a month key, clamped to the same day is not needed here. */
export function addMonths(month: MonthKey, delta: number): MonthKey {
  const [year, monthNumber] = month.split('-').map(Number);
  const base = new Date(year ?? 1970, (monthNumber ?? 1) - 1 + delta, 1);
  return `${base.getFullYear()}-${pad(base.getMonth() + 1)}`;
}

/**
 * A due day of 29, 30 or 31 falls on the last day of a shorter month.
 * dueDateKey('2027-02', 31) === '2027-02-28'
 */
export function dueDateKey(month: MonthKey, dueDay: number): DateKey {
  const max = daysInMonthKey(month);
  const day = Math.min(Math.max(1, Math.trunc(dueDay)), max);
  return `${month}-${pad(day)}`;
}

/** Days left in the month, today included. Never below 1. */
export function daysLeftInMonth(key: DateKey): number {
  const day = Number(key.slice(8, 10));
  return Math.max(1, daysInMonthKey(monthKeyOf(key)) - day + 1);
}

export function formatDayShort(key: DateKey): string {
  const date = fromDateKey(key);
  return `${DAYS_SHORT[date.getDay()]}, ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatDayLong(key: DateKey): string {
  const date = fromDateKey(key);
  return `${DAYS_SHORT[date.getDay()]}, ${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

/** "2026-12" -> "Desember 2026" */
export function formatMonthLong(month: MonthKey): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return `${MONTHS_LONG[(monthNumber ?? 1) - 1]} ${year}`;
}

/** "2026-12" -> "Des 2026" */
export function formatMonthShort(month: MonthKey): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return `${MONTHS_SHORT[(monthNumber ?? 1) - 1]} ${year}`;
}

export function monthNameShort(month: MonthKey): string {
  const [, monthNumber] = month.split('-').map(Number);
  return MONTHS_SHORT[(monthNumber ?? 1) - 1] ?? '';
}

/** Relative label used on bills: "Hari ini", "3 hari lagi", "Terlambat 2 hari". */
export function dueLabel(due: DateKey, today: DateKey): string {
  const delta = diffDays(today, due);
  if (delta === 0) return 'Hari ini';
  if (delta === 1) return 'Besok';
  if (delta > 1) return `${delta} hari lagi`;
  if (delta === -1) return 'Terlambat 1 hari';
  return `Terlambat ${Math.abs(delta)} hari`;
}

export function daysInThisMonth(month: MonthKey): number[] {
  return Array.from({ length: daysInMonthKey(month) }, (_, index) => index + 1);
}
