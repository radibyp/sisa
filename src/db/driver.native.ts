import * as SQLite from 'expo-sqlite';

import { COLUMNS, DDL, SCHEMA_VERSION, TABLE_SQL } from '@/db/schema';
import type { Changes, Driver } from '@/db/driverTypes';
import type { Settings, Snapshot } from '@/db/types';
import { DEFAULT_SETTINGS } from '@/db/defaults';
import { rowFromEntity } from '@/db/row';

const DATABASE_NAME = 'sisa.db';
const SETTINGS_KEY = 'app';

let database: SQLite.SQLiteDatabase | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  if (database) return database;
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current < SCHEMA_VERSION) {
    await db.execAsync(DDL);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  }
  database = db;
  return db;
}

async function readSettings(db: SQLite.SQLiteDatabase): Promise<Settings> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [
    SETTINGS_KEY,
  ]);
  if (!row) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function writeSettings(db: SQLite.SQLiteDatabase, settings: Settings): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
    SETTINGS_KEY,
    JSON.stringify(settings),
  ]);
}

/** Real SQLite storage for iOS and Android. */
export function createDriver(): Driver {
  return {
    kind: 'sqlite',
    async init() {
      await open();
    },
    async load(): Promise<Snapshot> {
      const db = await open();
      const [accounts, categories, transactions, budgets, bills, occurrences, statements, settings] =
        await Promise.all([
          db.getAllAsync<Snapshot['accounts'][number]>('SELECT * FROM accounts'),
          db.getAllAsync<Snapshot['categories'][number]>('SELECT * FROM categories'),
          db.getAllAsync<Snapshot['transactions'][number]>('SELECT * FROM transactions'),
          db.getAllAsync<Snapshot['budgets'][number]>('SELECT * FROM budgets'),
          db.getAllAsync<Snapshot['bills'][number]>('SELECT * FROM bills'),
          db.getAllAsync<Snapshot['occurrences'][number]>('SELECT * FROM bill_occurrences'),
          db.getAllAsync<Snapshot['statements'][number]>('SELECT * FROM card_statements'),
          readSettings(db),
        ]);
      return { accounts, categories, transactions, budgets, bills, occurrences, statements, settings };
    },
    async apply(changes: Changes) {
      const db = await open();
      await db.withTransactionAsync(async () => {
        for (const { table, row } of changes.puts) {
          const sqlTable = TABLE_SQL[table];
          const columns = COLUMNS[table] ?? [];
          const normalized = rowFromEntity(table, row);
          const placeholders = columns.map(() => '?').join(', ');
          const values = columns.map((column) => normalized[column] ?? null);
          await db.runAsync(
            `INSERT OR REPLACE INTO ${sqlTable} (${columns.join(', ')}) VALUES (${placeholders})`,
            values,
          );
        }
        for (const { table, id } of changes.deletes) {
          await db.runAsync(`DELETE FROM ${TABLE_SQL[table]} WHERE id = ?`, [id]);
        }
        if (changes.settings) {
          await writeSettings(db, changes.settings);
        }
      });
    },
    async clear() {
      const db = await open();
      await db.withTransactionAsync(async () => {
        for (const table of Object.values(TABLE_SQL)) {
          await db.runAsync(`DELETE FROM ${table}`);
        }
        await db.runAsync('DELETE FROM settings');
      });
    },
  };
}
