import type { Category, Settings } from '@/db/types';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  remindersEnabled: false,
  lastAccountId: null,
  lastCategoryId: null,
  onboardingDone: false,
};

export const CATEGORY_COLORS = [
  '#1F5C45',
  '#E0A100',
  '#8C5A3B',
  '#3E6C8A',
  '#7A4E7E',
  '#B3432F',
  '#4C7A5C',
  '#A8752C',
  '#5B6B8C',
  '#8A6A4F',
] as const;

export const ACCOUNT_COLORS = ['#1F5C45', '#3E6C8A', '#7A4E7E', '#A8752C', '#B3432F'] as const;

const stamp = '2026-01-01T00:00:00.000Z';

function category(
  id: string,
  name: string,
  kind: 'expense' | 'income',
  color: string,
  position: number,
): Category {
  return { id, name, kind, color, archived: 0, position, createdAt: stamp, updatedAt: stamp };
}

/** Default categories, seeded on first launch. */
export const DEFAULT_CATEGORIES: Category[] = [
  category('cat-makan', 'Makanan', 'expense', CATEGORY_COLORS[1], 0),
  category('cat-transport', 'Transportasi', 'expense', CATEGORY_COLORS[3], 1),
  category('cat-belanja', 'Belanja', 'expense', CATEGORY_COLORS[4], 2),
  category('cat-tagihan', 'Tagihan', 'expense', CATEGORY_COLORS[0], 3),
  category('cat-kesehatan', 'Kesehatan', 'expense', CATEGORY_COLORS[6], 4),
  category('cat-hiburan', 'Hiburan', 'expense', CATEGORY_COLORS[5], 5),
  category('cat-rumah', 'Rumah', 'expense', CATEGORY_COLORS[2], 6),
  category('cat-lain', 'Lainnya', 'expense', CATEGORY_COLORS[9], 7),
  category('cat-gaji', 'Gaji', 'income', CATEGORY_COLORS[0], 8),
  category('cat-bonus', 'Bonus', 'income', CATEGORY_COLORS[6], 9),
  category('cat-lain-masuk', 'Pemasukan lain', 'income', CATEGORY_COLORS[3], 10),
];
