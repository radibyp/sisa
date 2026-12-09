import type { DateKey, MonthKey } from '@/lib/dates';

export type TransactionType = 'expense' | 'income' | 'transfer';
export type AccountType = 'cash' | 'bank' | 'ewallet' | 'credit';
export type CategoryKind = 'expense' | 'income';
export type ThemeMode = 'light' | 'dark' | 'system';
export type BillStatus = 'overdue' | 'soon' | 'later' | 'paid';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  initialBalance: number;
  creditLimit: number | null;
  statementDay: number | null;
  dueDay: number | null;
  color: string;
  archived: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  archived: number;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Always positive. The type decides the direction. */
  amount: number;
  date: DateKey;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  note: string;
  billOccurrenceId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  month: MonthKey;
  amount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
  accountId: string;
  dueDay: number;
  active: number;
  createdAt: string;
  updatedAt: string;
}

export interface BillOccurrence {
  id: string;
  billId: string;
  month: MonthKey;
  dueDate: DateKey;
  paidAt: string | null;
  paidTransactionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CardStatement {
  id: string;
  accountId: string;
  month: MonthKey;
  statementDate: DateKey;
  dueDate: DateKey;
  amountDue: number;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  theme: ThemeMode;
  remindersEnabled: boolean;
  lastAccountId: string | null;
  lastCategoryId: string | null;
  onboardingDone: boolean;
}

export interface Snapshot {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  bills: Bill[];
  occurrences: BillOccurrence[];
  statements: CardStatement[];
  settings: Settings;
}

export type TableName = keyof Omit<Snapshot, 'settings'>;
