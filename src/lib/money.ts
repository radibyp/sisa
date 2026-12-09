/**
 * Money helpers. Money is stored as whole rupiah (integers), never floats.
 */

export const RUPIAH = 'Rp';

/** 1250000 -> "Rp1.250.000" */
export function formatRupiah(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}${RUPIAH}${groupDigits(Math.abs(rounded))}`;
}

/** 1250000 -> "1.250.000" (no currency prefix) */
export function formatNumber(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}${groupDigits(Math.abs(rounded))}`;
}

function groupDigits(value: number): string {
  const digits = String(value);
  let out = '';
  for (let i = 0; i < digits.length; i++) {
    const fromEnd = digits.length - i;
    out += digits[i];
    if (fromEnd > 1 && fromEnd % 3 === 1) out += '.';
  }
  return out;
}

/** Short form for tight spaces: 1250000 -> "1,3 jt", 450000 -> "450 rb" */
export function formatShortRupiah(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${trim(abs / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `${sign}${trim(abs / 1_000_000)} jt`;
  if (abs >= 1_000) return `${sign}${trim(abs / 1_000)} rb`;
  return `${sign}${formatNumber(abs)}`;
}

function trim(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return String(rounded).replace('.', ',');
}

/** Keypad digits ("125000") -> 125000 */
export function parseDigits(input: string): number {
  const digits = input.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const value = Number.parseInt(digits, 10);
  return Number.isFinite(value) ? value : 0;
}

/** Display digits while typing: "125000" -> "125.000" */
export function formatTypingDigits(input: string): string {
  return formatNumber(parseDigits(input));
}

export function sum(values: number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

/** Split a total into parts that add up exactly to the total (largest remainder). */
export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(100, Math.max(0, (part / whole) * 100));
}
