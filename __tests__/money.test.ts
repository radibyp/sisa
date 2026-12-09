import { describe, expect, it } from '@jest/globals';
import { formatNumber, formatRupiah, formatShortRupiah, formatTypingDigits, parseDigits, percent } from '@/lib/money';

describe('formatRupiah', () => {
  it('formats with dot separators', () => {
    expect(formatRupiah(0)).toBe('Rp0');
    expect(formatRupiah(1250000)).toBe('Rp1.250.000');
    expect(formatRupiah(999)).toBe('Rp999');
    expect(formatRupiah(1000)).toBe('Rp1.000');
    expect(formatRupiah(19496447)).toBe('Rp19.496.447');
  });

  it('handles negatives and rounds', () => {
    expect(formatRupiah(-450000)).toBe('-Rp450.000');
    expect(formatRupiah(1499.6)).toBe('Rp1.500');
  });
});

describe('parse and typing', () => {
  it('keeps only digits', () => {
    expect(parseDigits('Rp1.250.000')).toBe(1250000);
    expect(parseDigits('')).toBe(0);
    expect(parseDigits('abc')).toBe(0);
  });

  it('formats digits while typing', () => {
    expect(formatTypingDigits('125000')).toBe('125.000');
    expect(formatNumber(20002)).toBe('20.002');
  });
});

describe('formatShortRupiah', () => {
  it('uses Indonesian short units', () => {
    expect(formatShortRupiah(450000)).toBe('450 rb');
    expect(formatShortRupiah(1250000)).toBe('1,3 jt');
    expect(formatShortRupiah(12700000)).toBe('12,7 jt');
    expect(formatShortRupiah(2500)).toBe('2,5 rb');
  });
});

describe('percent', () => {
  it('clamps between 0 and 100', () => {
    expect(percent(50, 100)).toBe(50);
    expect(percent(-10, 100)).toBe(0);
    expect(percent(150, 100)).toBe(100);
    expect(percent(10, 0)).toBe(0);
  });
});
