import type { Driver } from '@/db/driverTypes';

/**
 * Tables are camelCase in SQLite too, so a row maps 1:1 to a TypeScript object.
 * Keep the column order identical to the interface in types.ts.
 */
export const SCHEMA_VERSION = 1;

export const DDL = `
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  initialBalance INTEGER NOT NULL DEFAULT 0,
  creditLimit INTEGER,
  statementDay INTEGER,
  dueDay INTEGER,
  color TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  color TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  date TEXT NOT NULL,
  accountId TEXT NOT NULL,
  toAccountId TEXT,
  categoryId TEXT,
  note TEXT NOT NULL DEFAULT '',
  billOccurrenceId TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (accountId) REFERENCES accounts(id),
  FOREIGN KEY (toAccountId) REFERENCES accounts(id),
  FOREIGN KEY (categoryId) REFERENCES categories(id)
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(accountId);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(categoryId);
CREATE INDEX IF NOT EXISTS idx_transactions_occurrence ON transactions(billOccurrenceId);

CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY NOT NULL,
  month TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bills (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  amount INTEGER NOT NULL,
  categoryId TEXT NOT NULL,
  accountId TEXT NOT NULL,
  dueDay INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (categoryId) REFERENCES categories(id),
  FOREIGN KEY (accountId) REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS bill_occurrences (
  id TEXT PRIMARY KEY NOT NULL,
  billId TEXT NOT NULL,
  month TEXT NOT NULL,
  dueDate TEXT NOT NULL,
  paidAt TEXT,
  paidTransactionId TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (billId) REFERENCES bills(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_occurrence_bill_month ON bill_occurrences(billId, month);
CREATE INDEX IF NOT EXISTS idx_occurrence_due ON bill_occurrences(dueDate);

CREATE TABLE IF NOT EXISTS card_statements (
  id TEXT PRIMARY KEY NOT NULL,
  accountId TEXT NOT NULL,
  month TEXT NOT NULL,
  statementDate TEXT NOT NULL,
  dueDate TEXT NOT NULL,
  amountDue INTEGER NOT NULL DEFAULT 0,
  paidAt TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (accountId) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_statements_account ON card_statements(accountId);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

export const TABLE_SQL: Record<string, string> = {
  accounts: 'accounts',
  categories: 'categories',
  transactions: 'transactions',
  budgets: 'budgets',
  bills: 'bills',
  occurrences: 'bill_occurrences',
  statements: 'card_statements',
};

export const COLUMNS: Record<string, string[]> = {
  accounts: [
    'id',
    'name',
    'type',
    'initialBalance',
    'creditLimit',
    'statementDay',
    'dueDay',
    'color',
    'archived',
    'createdAt',
    'updatedAt',
  ],
  categories: ['id', 'name', 'kind', 'color', 'archived', 'position', 'createdAt', 'updatedAt'],
  transactions: [
    'id',
    'type',
    'amount',
    'date',
    'accountId',
    'toAccountId',
    'categoryId',
    'note',
    'billOccurrenceId',
    'createdAt',
    'updatedAt',
  ],
  budgets: ['id', 'month', 'amount', 'createdAt', 'updatedAt'],
  bills: ['id', 'name', 'amount', 'categoryId', 'accountId', 'dueDay', 'active', 'createdAt', 'updatedAt'],
  occurrences: [
    'id',
    'billId',
    'month',
    'dueDate',
    'paidAt',
    'paidTransactionId',
    'createdAt',
    'updatedAt',
  ],
  statements: [
    'id',
    'accountId',
    'month',
    'statementDate',
    'dueDate',
    'amountDue',
    'paidAt',
    'createdAt',
    'updatedAt',
  ],
};

export type AnyDriver = Driver;
