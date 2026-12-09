import { createDriver } from '@/db/driver';
import { SCHEMA_VERSION } from '@/db/schema';
import { dueDateKey } from '@/lib/dates';
import type { Changes, Driver } from '@/db/driverTypes';
import type { Snapshot } from '@/db/types';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '@/db/defaults';
import { activeBills } from '@/lib/bills';

let instance: Driver | null = null;

function driver(): Driver {
  if (!instance) instance = createDriver();
  return instance;
}

export interface BackupFile {
  app: 'sisa';
  version: number;
  exportedAt: string;
  data: Snapshot;
}

/** Opens the database, seeds default categories once, and returns the snapshot. */
export async function initRepository(): Promise<Snapshot> {
  const db = driver();
  await db.init();
  const snapshot = await db.load();

  if (snapshot.categories.length === 0) {
    const changes: Changes = {
      puts: DEFAULT_CATEGORIES.map((category) => ({ table: 'categories' as const, row: { ...category } })),
      deletes: [],
      settings: snapshot.settings,
    };
    await db.apply(changes);
    return db.load();
  }
  return snapshot;
}

export async function loadSnapshot(): Promise<Snapshot> {
  return driver().load();
}

export async function commit(changes: Changes): Promise<void> {
  await driver().apply(changes);
}

export async function saveSettings(settings: Snapshot['settings']): Promise<void> {
  await driver().apply({ puts: [], deletes: [], settings });
}

/** Adds the current month's occurrences for every active bill. Idempotent. */
export async function ensureOccurrences(
  snapshot: Snapshot,
  month: string,
): Promise<{ snapshot: Snapshot; added: number }> {
  const existing = new Set(
    snapshot.occurrences.filter((occurrence) => occurrence.month === month).map((o) => o.billId),
  );
  const missing = activeBills(snapshot.bills).filter((bill) => !existing.has(bill.id));
  if (missing.length === 0) return { snapshot, added: 0 };

  const occurrences = missing.map((bill) => ({
    id: `occ-${bill.id}-${month}`,
    billId: bill.id,
    month,
    dueDate: dueDateKey(month, bill.dueDay),
    paidAt: null,
    paidTransactionId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  await commit({
    puts: occurrences.map((occurrence) => ({ table: 'occurrences' as const, row: { ...occurrence } })),
    deletes: [],
  });

  return {
    snapshot: { ...snapshot, occurrences: [...snapshot.occurrences, ...occurrences] },
    added: occurrences.length,
  };
}

export async function clearAll(): Promise<Snapshot> {
  await driver().clear();
  const db = driver();
  await db.init();
  const changes: Changes = {
    puts: DEFAULT_CATEGORIES.map((category) => ({ table: 'categories' as const, row: { ...category } })),
    deletes: [],
    settings: { ...DEFAULT_SETTINGS },
  };
  await db.apply(changes);
  return db.load();
}

export function buildBackup(snapshot: Snapshot): BackupFile {
  return {
    app: 'sisa',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: snapshot,
  };
}

export function parseBackup(text: string): { ok: true; snapshot: Snapshot } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File bukan JSON yang valid.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Isi file tidak dikenali.' };
  }
  const file = parsed as Partial<BackupFile>;
  if (file.app !== 'sisa' || typeof file.data !== 'object' || file.data === null) {
    return { ok: false, error: 'File ini bukan backup Sisa.' };
  }
  const data = file.data as Partial<Snapshot>;
  const tables = ['accounts', 'categories', 'transactions', 'budgets', 'bills', 'occurrences', 'statements'] as const;
  for (const table of tables) {
    if (!Array.isArray(data[table])) {
      return { ok: false, error: `Bagian "${table}" rusak atau hilang.` };
    }
  }
  const transactions = data.transactions ?? [];
  if (transactions.some((tx) => !tx.id || typeof tx.amount !== 'number' || typeof tx.date !== 'string')) {
    return { ok: false, error: 'Ada transaksi yang tidak lengkap.' };
  }
  return {
    ok: true,
    snapshot: {
      accounts: data.accounts ?? [],
      categories: data.categories ?? [],
      transactions,
      budgets: data.budgets ?? [],
      bills: data.bills ?? [],
      occurrences: data.occurrences ?? [],
      statements: data.statements ?? [],
      settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) },
    },
  };
}

/** Replaces the whole database. The caller must ask the user first. */
export async function restoreSnapshot(snapshot: Snapshot): Promise<Snapshot> {
  const db = driver();
  await db.clear();
  const changes: Changes = { puts: [], deletes: [], settings: snapshot.settings };
  for (const account of snapshot.accounts) changes.puts.push({ table: 'accounts', row: { ...account } });
  for (const category of snapshot.categories) changes.puts.push({ table: 'categories', row: { ...category } });
  for (const tx of snapshot.transactions) changes.puts.push({ table: 'transactions', row: { ...tx } });
  for (const budget of snapshot.budgets) changes.puts.push({ table: 'budgets', row: { ...budget } });
  for (const bill of snapshot.bills) changes.puts.push({ table: 'bills', row: { ...bill } });
  for (const occurrence of snapshot.occurrences) changes.puts.push({ table: 'occurrences', row: { ...occurrence } });
  for (const statement of snapshot.statements) changes.puts.push({ table: 'statements', row: { ...statement } });
  await db.apply(changes);
  return db.load();
}
