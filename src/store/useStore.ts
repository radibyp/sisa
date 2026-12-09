import { create } from 'zustand';

import type {
  Account,
  AccountType,
  Bill,
  Category,
  CategoryKind,
  Settings,
  Snapshot,
  ThemeMode,
  Transaction,
  TransactionType,
} from '@/db/types';
import type { Changes } from '@/db/driverTypes';
import { emptyChanges } from '@/db/driverTypes';
import { DEFAULT_SETTINGS } from '@/db/defaults';
import {
  clearAll,
  commit,
  ensureOccurrences,
  initRepository,
  loadSnapshot,
  restoreSnapshot,
  saveSettings,
} from '@/db/repository';
import { newId, nowIso } from '@/lib/id';
import { monthKeyOf, todayKey } from '@/lib/dates';
import { cancelBillReminders, scheduleBillReminders } from '@/lib/notifications';

export const EMPTY_SNAPSHOT: Snapshot = {
  accounts: [],
  categories: [],
  transactions: [],
  budgets: [],
  bills: [],
  occurrences: [],
  statements: [],
  settings: DEFAULT_SETTINGS,
};

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  date: string;
  accountId: string;
  toAccountId?: string | null;
  categoryId?: string | null;
  note?: string;
}

export interface BillInput {
  name: string;
  amount: number;
  categoryId: string;
  accountId: string;
  dueDay: number;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  initialBalance: number;
  creditLimit?: number | null;
  statementDay?: number | null;
  dueDay?: number | null;
}

export interface CategoryInput {
  name: string;
  kind: CategoryKind;
  color: string;
}

export interface Toast {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface StoreState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  snapshot: Snapshot;
  toast: Toast | null;
  init: () => Promise<void>;
  reload: () => Promise<void>;
  showToast: (toast: Toast) => void;
  hideToast: () => void;

  addTransaction: (input: TransactionInput) => Promise<string | null>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;

  payBill: (occurrenceId: string, date?: string) => Promise<boolean>;
  unpayBill: (occurrenceId: string) => Promise<boolean>;
  addBill: (input: BillInput) => Promise<boolean>;
  updateBill: (id: string, input: BillInput) => Promise<boolean>;
  deleteBill: (id: string) => Promise<boolean>;
  toggleBillActive: (id: string) => Promise<boolean>;

  setBudget: (month: string, amount: number) => Promise<boolean>;
  addAccount: (input: AccountInput) => Promise<string | null>;
  updateAccount: (id: string, input: AccountInput) => Promise<boolean>;
  deleteAccount: (id: string) => Promise<boolean>;
  addCategory: (input: CategoryInput) => Promise<boolean>;
  updateCategory: (id: string, input: CategoryInput) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;

  setTheme: (theme: ThemeMode) => Promise<void>;
  setReminders: (enabled: boolean) => Promise<void>;
  setOnboardingDone: () => Promise<void>;
  payCard: (accountId: string, fromAccountId: string, amount: number, date: string) => Promise<boolean>;
  restore: (snapshot: Snapshot) => Promise<boolean>;
  deleteAll: () => Promise<void>;
}

function updateSettings(snapshot: Snapshot, patch: Partial<Settings>): Settings {
  return { ...snapshot.settings, ...patch };
}

export const useStore = create<StoreState>((set, get) => ({
  status: 'idle',
  error: null,
  snapshot: EMPTY_SNAPSHOT,
  toast: null,

  async init() {
    set({ status: 'loading', error: null });
    try {
      let snapshot = await initRepository();
      const outcome = await ensureOccurrences(snapshot, monthKeyOf(todayKey()));
      snapshot = outcome.snapshot;
      set({ snapshot, status: 'ready' });
      if (snapshot.settings.remindersEnabled) {
        void scheduleBillReminders(snapshot.bills).catch(() => undefined);
      }
    } catch (error) {
      set({ status: 'error', error: error instanceof Error ? error.message : 'unknown' });
    }
  },

  async reload() {
    const snapshot = await loadSnapshot();
    set({ snapshot });
  },

  showToast(toast) {
    set({ toast });
  },
  hideToast() {
    set({ toast: null });
  },

  async addTransaction(input) {
    const stamp = nowIso();
    const tx: Transaction = {
      id: newId(),
      type: input.type,
      amount: Math.abs(Math.round(input.amount)),
      date: input.date,
      accountId: input.accountId,
      toAccountId: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
      categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
      note: input.note?.trim() ?? '',
      billOccurrenceId: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'transactions', row: { ...tx } });
    changes.settings = updateSettings(get().snapshot, {
      lastAccountId: input.accountId,
      lastCategoryId: tx.categoryId ?? get().snapshot.settings.lastCategoryId,
    });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return tx.id;
    } catch {
      return null;
    }
  },

  async updateTransaction(id, input) {
    const existing = get().snapshot.transactions.find((tx) => tx.id === id);
    if (!existing) return false;
    const updated: Transaction = {
      ...existing,
      type: input.type,
      amount: Math.abs(Math.round(input.amount)),
      date: input.date,
      accountId: input.accountId,
      toAccountId: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
      categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
      note: input.note?.trim() ?? '',
      updatedAt: nowIso(),
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'transactions', row: { ...updated } });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async deleteTransaction(id) {
    const snapshot = get().snapshot;
    const existing = snapshot.transactions.find((tx) => tx.id === id);
    if (!existing) return false;
    const changes: Changes = emptyChanges();
    changes.deletes.push({ table: 'transactions', id });

    if (existing.billOccurrenceId) {
      const occurrence = snapshot.occurrences.find((item) => item.id === existing.billOccurrenceId);
      if (occurrence) {
        changes.puts.push({
          table: 'occurrences',
          row: { ...occurrence, paidAt: null, paidTransactionId: null, updatedAt: nowIso() },
        });
      }
    }
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async payBill(occurrenceId, date) {
    const snapshot = get().snapshot;
    const occurrence = snapshot.occurrences.find((item) => item.id === occurrenceId);
    if (!occurrence || occurrence.paidAt) return false;
    const bill = snapshot.bills.find((item) => item.id === occurrence.billId);
    if (!bill) return false;

    const stamp = nowIso();
    const tx: Transaction = {
      id: newId(),
      type: 'expense',
      amount: bill.amount,
      date: date ?? todayKey(),
      accountId: bill.accountId,
      toAccountId: null,
      categoryId: bill.categoryId,
      note: bill.name,
      billOccurrenceId: occurrence.id,
      createdAt: stamp,
      updatedAt: stamp,
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'transactions', row: { ...tx } });
    changes.puts.push({
      table: 'occurrences',
      row: { ...occurrence, paidAt: stamp, paidTransactionId: tx.id, updatedAt: stamp },
    });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async unpayBill(occurrenceId) {
    const snapshot = get().snapshot;
    const occurrence = snapshot.occurrences.find((item) => item.id === occurrenceId);
    if (!occurrence || !occurrence.paidAt) return false;
    const changes: Changes = emptyChanges();
    if (occurrence.paidTransactionId) {
      changes.deletes.push({ table: 'transactions', id: occurrence.paidTransactionId });
    }
    changes.puts.push({
      table: 'occurrences',
      row: { ...occurrence, paidAt: null, paidTransactionId: null, updatedAt: nowIso() },
    });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async addBill(input) {
    const stamp = nowIso();
    const bill: Bill = {
      id: newId(),
      name: input.name.trim(),
      amount: Math.abs(Math.round(input.amount)),
      categoryId: input.categoryId,
      accountId: input.accountId,
      dueDay: input.dueDay,
      active: 1,
      createdAt: stamp,
      updatedAt: stamp,
    };
    const month = monthKeyOf(todayKey());
    const occurrence = {
      id: `occ-${bill.id}-${month}`,
      billId: bill.id,
      month,
      dueDate: `${month}-${String(Math.min(input.dueDay, 31)).padStart(2, '0')}`,
      paidAt: null,
      paidTransactionId: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'bills', row: { ...bill } });
    changes.puts.push({ table: 'occurrences', row: occurrence });
    try {
      await commit(changes);
      const snapshot = await loadSnapshot();
      set({ snapshot });
      if (snapshot.settings.remindersEnabled) {
        void scheduleBillReminders(snapshot.bills).catch(() => undefined);
      }
      return true;
    } catch {
      return false;
    }
  },

  async updateBill(id, input) {
    const snapshot = get().snapshot;
    const existing = snapshot.bills.find((bill) => bill.id === id);
    if (!existing) return false;
    const updated: Bill = {
      ...existing,
      name: input.name.trim(),
      amount: Math.abs(Math.round(input.amount)),
      categoryId: input.categoryId,
      accountId: input.accountId,
      dueDay: input.dueDay,
      updatedAt: nowIso(),
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'bills', row: { ...updated } });
    for (const occurrence of snapshot.occurrences) {
      if (occurrence.billId !== id || occurrence.paidAt) continue;
      const month = occurrence.month;
      changes.puts.push({
        table: 'occurrences',
        row: {
          ...occurrence,
          dueDate: `${month}-${String(Math.min(input.dueDay, 31)).padStart(2, '0')}`,
          updatedAt: nowIso(),
        },
      });
    }
    try {
      await commit(changes);
      const next = await loadSnapshot();
      set({ snapshot: next });
      if (next.settings.remindersEnabled) {
        void scheduleBillReminders(next.bills).catch(() => undefined);
      }
      return true;
    } catch {
      return false;
    }
  },

  async toggleBillActive(id) {
    const snapshot = get().snapshot;
    const bill = snapshot.bills.find((item) => item.id === id);
    if (!bill) return false;
    const active = bill.active === 1 ? 0 : 1;
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'bills', row: { ...bill, active, updatedAt: nowIso() } });
    if (active === 0) {
      for (const occurrence of snapshot.occurrences) {
        if (occurrence.billId === id && !occurrence.paidAt) {
          changes.deletes.push({ table: 'occurrences', id: occurrence.id });
        }
      }
    }
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async deleteBill(id) {
    const snapshot = get().snapshot;
    const changes: Changes = emptyChanges();
    for (const occurrence of snapshot.occurrences) {
      if (occurrence.billId === id && !occurrence.paidAt) {
        changes.deletes.push({ table: 'occurrences', id: occurrence.id });
      }
    }
    changes.deletes.push({ table: 'bills', id });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async setBudget(month, amount) {
    const snapshot = get().snapshot;
    const existing = snapshot.budgets.find((budget) => budget.month === month);
    const stamp = nowIso();
    const changes: Changes = emptyChanges();
    changes.puts.push({
      table: 'budgets',
      row: {
        id: existing?.id ?? `budget-${month}`,
        month,
        amount: Math.max(0, Math.round(amount)),
        createdAt: existing?.createdAt ?? stamp,
        updatedAt: stamp,
      },
    });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async addAccount(input) {
    const stamp = nowIso();
    const colors = ['#1F5C45', '#3E6C8A', '#7A4E7E', '#A8752C', '#B3432F'];
    const account: Account = {
      id: newId(),
      name: input.name.trim(),
      type: input.type,
      initialBalance: Math.round(input.initialBalance),
      creditLimit: input.type === 'credit' ? Math.max(0, Math.round(input.creditLimit ?? 0)) : null,
      statementDay: input.type === 'credit' ? (input.statementDay ?? 25) : null,
      dueDay: input.type === 'credit' ? (input.dueDay ?? 22) : null,
      color: colors[get().snapshot.accounts.length % colors.length] ?? '#1F5C45',
      archived: 0,
      createdAt: stamp,
      updatedAt: stamp,
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'accounts', row: { ...account } });
    changes.settings = updateSettings(get().snapshot, { lastAccountId: account.id });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return account.id;
    } catch {
      return null;
    }
  },

  async updateAccount(id, input) {
    const existing = get().snapshot.accounts.find((account) => account.id === id);
    if (!existing) return false;
    const updated: Account = {
      ...existing,
      name: input.name.trim(),
      type: input.type,
      initialBalance: Math.round(input.initialBalance),
      creditLimit: input.type === 'credit' ? Math.max(0, Math.round(input.creditLimit ?? 0)) : null,
      statementDay: input.type === 'credit' ? (input.statementDay ?? 25) : null,
      dueDay: input.type === 'credit' ? (input.dueDay ?? 22) : null,
      updatedAt: nowIso(),
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'accounts', row: { ...updated } });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async deleteAccount(id) {
    const snapshot = get().snapshot;
    const used = snapshot.transactions.some((tx) => tx.accountId === id || tx.toAccountId === id);
    const changes: Changes = emptyChanges();
    if (used) {
      const account = snapshot.accounts.find((item) => item.id === id);
      if (!account) return false;
      changes.puts.push({ table: 'accounts', row: { ...account, archived: 1, updatedAt: nowIso() } });
    } else {
      changes.deletes.push({ table: 'accounts', id });
    }
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async addCategory(input) {
    const snapshot = get().snapshot;
    const stamp = nowIso();
    const category: Category = {
      id: newId(),
      name: input.name.trim(),
      kind: input.kind,
      color: input.color,
      archived: 0,
      position: snapshot.categories.length,
      createdAt: stamp,
      updatedAt: stamp,
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'categories', row: { ...category } });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async updateCategory(id, input) {
    const existing = get().snapshot.categories.find((category) => category.id === id);
    if (!existing) return false;
    const changes: Changes = emptyChanges();
    changes.puts.push({
      table: 'categories',
      row: { ...existing, name: input.name.trim(), color: input.color, updatedAt: nowIso() },
    });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async deleteCategory(id) {
    const snapshot = get().snapshot;
    const used =
      snapshot.transactions.some((tx) => tx.categoryId === id) ||
      snapshot.bills.some((bill) => bill.categoryId === id);
    const existing = snapshot.categories.find((category) => category.id === id);
    if (!existing) return false;
    const changes: Changes = emptyChanges();
    if (used) {
      changes.puts.push({ table: 'categories', row: { ...existing, archived: 1, updatedAt: nowIso() } });
    } else {
      changes.deletes.push({ table: 'categories', id });
    }
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async setTheme(theme) {
    const snapshot = get().snapshot;
    const settings = updateSettings(snapshot, { theme });
    await saveSettings(settings);
    set({ snapshot: { ...snapshot, settings } });
  },

  async setReminders(enabled) {
    const snapshot = get().snapshot;
    const settings = updateSettings(snapshot, { remindersEnabled: enabled });
    await saveSettings(settings);
    set({ snapshot: { ...snapshot, settings } });
    if (enabled) {
      await scheduleBillReminders(snapshot.bills).catch(() => undefined);
    } else {
      await cancelBillReminders().catch(() => undefined);
    }
  },

  async setOnboardingDone() {
    const snapshot = get().snapshot;
    const settings = updateSettings(snapshot, { onboardingDone: true });
    await saveSettings(settings);
    set({ snapshot: { ...snapshot, settings } });
  },

  async payCard(accountId, fromAccountId, amount, date) {
    const snapshot = get().snapshot;
    const account = snapshot.accounts.find((item) => item.id === accountId);
    if (!account) return false;
    const stamp = nowIso();
    const tx: Transaction = {
      id: newId(),
      type: 'transfer',
      amount: Math.abs(Math.round(amount)),
      date,
      accountId: fromAccountId,
      toAccountId: accountId,
      categoryId: null,
      note: `Bayar ${account.name}`,
      billOccurrenceId: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    const changes: Changes = emptyChanges();
    changes.puts.push({ table: 'transactions', row: { ...tx } });
    changes.puts.push({
      table: 'statements',
      row: {
        id: newId(),
        accountId,
        month: monthKeyOf(date),
        statementDate: date,
        dueDate: date,
        amountDue: tx.amount,
        paidAt: stamp,
        createdAt: stamp,
        updatedAt: stamp,
      },
    });
    try {
      await commit(changes);
      set({ snapshot: await loadSnapshot() });
      return true;
    } catch {
      return false;
    }
  },

  async restore(snapshot) {
    try {
      const restored = await restoreSnapshot(snapshot);
      set({ snapshot: restored });
      return true;
    } catch {
      return false;
    }
  },

  async deleteAll() {
    const snapshot = await clearAll();
    set({ snapshot });
  },
}));
