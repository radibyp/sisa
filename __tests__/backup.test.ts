import { describe, expect, it } from '@jest/globals';

import { buildBackup, parseBackup } from '@/db/repository';
import { DEFAULT_SETTINGS } from '@/db/defaults';
import type { Snapshot } from '@/db/types';

const snapshot: Snapshot = {
  accounts: [],
  categories: [],
  transactions: [
    {
      id: 'tx-1',
      type: 'expense',
      amount: 45_000,
      date: '2026-12-09',
      accountId: 'acc-1',
      toAccountId: null,
      categoryId: 'cat-makan',
      note: 'Kopi',
      billOccurrenceId: null,
      createdAt: '2026-12-09T08:00:00.000Z',
      updatedAt: '2026-12-09T08:00:00.000Z',
    },
  ],
  budgets: [],
  bills: [],
  occurrences: [],
  statements: [],
  settings: DEFAULT_SETTINGS,
};

describe('backup file', () => {
  it('round-trips a snapshot', () => {
    const parsed = parseBackup(JSON.stringify(buildBackup(snapshot)));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.snapshot.transactions[0]?.amount).toBe(45_000);
    }
  });

  it('rejects a file that is not JSON', () => {
    const parsed = parseBackup('bukan json');
    expect(parsed.ok).toBe(false);
  });

  it('rejects another app file', () => {
    const parsed = parseBackup(JSON.stringify({ app: 'lain', data: {} }));
    expect(parsed.ok).toBe(false);
  });

  it('rejects a file with a broken table', () => {
    const broken = buildBackup(snapshot);
    const data = { ...broken.data, accounts: null } as unknown as Snapshot;
    const parsed = parseBackup(JSON.stringify({ ...broken, data }));
    expect(parsed.ok).toBe(false);
  });

  it('rejects a transaction without an amount', () => {
    const broken = buildBackup(snapshot);
    const data = {
      ...broken.data,
      transactions: [{ ...broken.data.transactions[0], amount: '45.000' }],
    };
    const parsed = parseBackup(JSON.stringify({ ...broken, data }));
    expect(parsed.ok).toBe(false);
  });
});
