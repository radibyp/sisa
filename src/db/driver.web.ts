import type { Changes, Driver, Row } from '@/db/driverTypes';
import type { Settings, Snapshot, TableName } from '@/db/types';
import { DEFAULT_SETTINGS } from '@/db/defaults';
import { rowFromEntity } from '@/db/row';

const STORAGE_KEY = 'sisa.db.v1';

type TableData = Record<string, Row>;

interface StoredShape {
  tables: Record<TableName, TableData>;
  settings: Settings;
}

const TABLE_NAMES: TableName[] = [
  'accounts',
  'categories',
  'transactions',
  'budgets',
  'bills',
  'occurrences',
  'statements',
];

function emptyTables(): Record<TableName, TableData> {
  return {
    accounts: {},
    categories: {},
    transactions: {},
    budgets: {},
    bills: {},
    occurrences: {},
    statements: {},
  };
}

function storage(): Storage | undefined {
  return (globalThis as { localStorage?: Storage }).localStorage;
}

function readStore(): StoredShape {
  const fallback: StoredShape = { tables: emptyTables(), settings: { ...DEFAULT_SETTINGS } };
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredShape>;
    return {
      tables: { ...emptyTables(), ...(parsed.tables ?? {}) },
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return fallback;
  }
}

function writeStore(store: StoredShape): void {
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage blocked or full. The in-memory copy stays usable.
  }
}

/**
 * Fallback driver: the same table shape kept in memory and mirrored to
 * localStorage on web. Also used by unit tests.
 */
export function createDriver(): Driver {
  let store = readStore();

  return {
    kind: 'local',
    async init() {
      // No schema to prepare.
    },
    async load(): Promise<Snapshot> {
      const tables = store.tables;
      return {
        accounts: Object.values(tables.accounts) as unknown as Snapshot['accounts'],
        categories: Object.values(tables.categories) as unknown as Snapshot['categories'],
        transactions: Object.values(tables.transactions) as unknown as Snapshot['transactions'],
        budgets: Object.values(tables.budgets) as unknown as Snapshot['budgets'],
        bills: Object.values(tables.bills) as unknown as Snapshot['bills'],
        occurrences: Object.values(tables.occurrences) as unknown as Snapshot['occurrences'],
        statements: Object.values(tables.statements) as unknown as Snapshot['statements'],
        settings: store.settings,
      };
    },
    async apply(changes: Changes) {
      const tables: Record<TableName, TableData> = { ...store.tables };
      for (const table of TABLE_NAMES) tables[table] = { ...store.tables[table] };

      for (const { table, row } of changes.puts) {
        tables[table][String(row.id)] = rowFromEntity(table, row);
      }
      for (const { table, id } of changes.deletes) {
        delete tables[table][id];
      }
      store = { tables, settings: changes.settings ?? store.settings };
      writeStore(store);
    },
    async clear() {
      store = { tables: emptyTables(), settings: { ...DEFAULT_SETTINGS } };
      writeStore(store);
    },
  };
}
