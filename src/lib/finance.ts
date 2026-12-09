import { daysLeftInMonth, lastDayOfMonth, monthKeyOf, todayKey, dueDateKey } from '@/lib/dates';
import type { MonthKey } from '@/lib/dates';
import type { Account, Bill, BillOccurrence, BillStatus, Transaction } from '@/db/types';

/* ------------------------------------------------------------------ */
/* Accounts                                                            */
/* ------------------------------------------------------------------ */

export function accountBalance(account: Account, transactions: Transaction[]): number {
  // A credit account holds debt, so its opening balance counts against you.
  if (account.type === 'credit') return -cardUsed(account, transactions);

  let balance = account.initialBalance;
  for (const tx of transactions) {
    if (tx.type === 'income' && tx.accountId === account.id) balance += tx.amount;
    if (tx.type === 'expense' && tx.accountId === account.id) balance -= tx.amount;
    if (tx.type === 'transfer') {
      if (tx.accountId === account.id) balance -= tx.amount;
      if (tx.toAccountId === account.id) balance += tx.amount;
    }
  }
  return balance;
}

export function netWorth(accounts: Account[], transactions: Transaction[]): number {
  return accounts.reduce((total, account) => {
    if (account.archived === 1) return total;
    return total + accountBalance(account, transactions);
  }, 0);
}

/**
 * Amount currently charged on a credit account: the debt carried in, plus
 * purchases, minus payments.
 */
export function cardUsed(account: Account, transactions: Transaction[]): number {
  let used = account.type === 'credit' ? account.initialBalance : 0;
  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.accountId === account.id) used += tx.amount;
    if (tx.type === 'transfer' && tx.toAccountId === account.id) used -= tx.amount;
  }
  return Math.max(0, used);
}

/* ------------------------------------------------------------------ */
/* Bills                                                               */
/* ------------------------------------------------------------------ */

/** An unpaid occurrence counts as reserved when it is due this month or already late. */
export function isReserved(occurrence: BillOccurrence, today: string): boolean {
  if (occurrence.paidAt) return false;
  return occurrence.dueDate <= lastDayOfMonth(monthKeyOf(today));
}

export function reservedBillTotal(
  occurrences: BillOccurrence[],
  bills: Bill[],
  today: string = todayKey(),
): number {
  const amounts = new Map(bills.map((bill) => [bill.id, bill.amount]));
  return occurrences.reduce((total, occurrence) => {
    if (!isReserved(occurrence, today)) return total;
    return total + (amounts.get(occurrence.billId) ?? 0);
  }, 0);
}

export function billStatus(occurrence: BillOccurrence, today: string): BillStatus {
  if (occurrence.paidAt) return 'paid';
  const diff = daysBetween(today, occurrence.dueDate);
  if (diff < 0) return 'overdue';
  if (diff <= 7) return 'soon';
  return 'later';
}

function daysBetween(a: string, b: string): number {
  const from = Date.parse(`${a}T00:00:00Z`);
  const to = Date.parse(`${b}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

export interface UpcomingBill {
  bill: Bill;
  occurrence: BillOccurrence;
  status: BillStatus;
}

export function upcomingBills(
  bills: Bill[],
  occurrences: BillOccurrence[],
  today: string = todayKey(),
  limit = 3,
): UpcomingBill[] {
  const byId = new Map(bills.map((bill) => [bill.id, bill]));
  return occurrences
    .filter((occurrence) => !occurrence.paidAt)
    .map((occurrence) => {
      const bill = byId.get(occurrence.billId);
      return bill ? { bill, occurrence, status: billStatus(occurrence, today) } : null;
    })
    .filter((item): item is UpcomingBill => item !== null)
    .sort((a, b) => a.occurrence.dueDate.localeCompare(b.occurrence.dueDate))
    .slice(0, limit);
}

export const BILL_GROUPS = [
  { key: 'overdue', title: 'Terlambat' },
  { key: 'soon', title: 'Minggu Ini' },
  { key: 'later', title: 'Nanti' },
  { key: 'paid', title: 'Lunas' },
] as const;

export function groupBills(items: UpcomingBill[]): Record<BillStatus, UpcomingBill[]> {
  const groups: Record<BillStatus, UpcomingBill[]> = {
    overdue: [],
    soon: [],
    later: [],
    paid: [],
  };
  for (const item of items) groups[item.status].push(item);
  return groups;
}

/* ------------------------------------------------------------------ */
/* Spending                                                            */
/* ------------------------------------------------------------------ */

/**
 * Expenses of the month that are not covered by an unpaid bill reservation.
 * A paid bill is no longer reserved, so its expense counts once, not twice.
 */
export function discretionaryExpenses(
  transactions: Transaction[],
  occurrences: BillOccurrence[],
  today: string = todayKey(),
): Transaction[] {
  const reservedIds = new Set(
    occurrences.filter((occurrence) => isReserved(occurrence, today)).map((o) => o.id),
  );
  return transactions.filter((tx) => {
    if (tx.type !== 'expense') return false;
    if (tx.billOccurrenceId && reservedIds.has(tx.billOccurrenceId)) return false;
    return true;
  });
}

export interface MonthTotals {
  income: number;
  expense: number;
  /** Expense that is not linked to a reserved bill. */
  discretionary: number;
  net: number;
}

export function monthTotals(
  transactions: Transaction[],
  month: MonthKey,
  occurrences: BillOccurrence[] = [],
  today: string = todayKey(),
): MonthTotals {
  const inMonth = transactions.filter((tx) => tx.date.startsWith(month));
  const income = inMonth
    .filter((tx) => tx.type === 'income')
    .reduce((total, tx) => total + tx.amount, 0);
  const expense = inMonth
    .filter((tx) => tx.type === 'expense')
    .reduce((total, tx) => total + tx.amount, 0);
  const discretionary = discretionaryExpenses(inMonth, occurrences, today).reduce(
    (total, tx) => total + tx.amount,
    0,
  );
  return { income, expense, discretionary, net: income - expense };
}

export interface CategoryTotal {
  categoryId: string | null;
  total: number;
  count: number;
}

export function categoryTotals(transactions: Transaction[], type: 'expense' | 'income'): CategoryTotal[] {
  const map = new Map<string | null, CategoryTotal>();
  for (const tx of transactions) {
    if (tx.type !== type) continue;
    const key = tx.categoryId;
    const item = map.get(key) ?? { categoryId: key, total: 0, count: 0 };
    item.total += tx.amount;
    item.count += 1;
    map.set(key, item);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

/* ------------------------------------------------------------------ */
/* Safe to spend                                                       */
/* ------------------------------------------------------------------ */

export interface SafeToSpendInput {
  monthlyBudget: number;
  /** Discretionary expenses from the first day of the month up to yesterday. */
  spentBeforeToday: number;
  /** Discretionary expenses made today. */
  spentToday: number;
  /** Unpaid bill occurrences that are due this month or already late. */
  reservedBills: number;
  daysLeftIncludingToday: number;
  hasBudget?: boolean;
}

export interface SafeToSpendResult {
  /** How much can still be spent today. Negative when over. */
  amount: number;
  /** Daily allowance before today's spending. */
  perDay: number;
  /** Money left for the rest of the month after today. */
  monthRemaining: number;
  isOver: boolean;
  hasBudget: boolean;
}

/**
 * (budget - spent before today - unpaid bills this month or late) / days left,
 * then minus what was already spent today.
 */
export function safeToSpend(input: SafeToSpendInput): SafeToSpendResult {
  const hasBudget = input.hasBudget ?? input.monthlyBudget > 0;
  const daysLeft = Math.max(1, Math.trunc(input.daysLeftIncludingToday));
  const available = input.monthlyBudget - input.spentBeforeToday - input.reservedBills;
  const perDay = available / daysLeft;
  const amount = Math.floor(perDay - input.spentToday);
  return {
    amount,
    perDay: Math.floor(perDay),
    monthRemaining: Math.floor(perDay * daysLeft - input.spentToday),
    isOver: amount < 0,
    hasBudget,
  };
}

/** Convenience wrapper that reads the whole state. */
export function computeSafeToSpend(params: {
  budget: number | null;
  transactions: Transaction[];
  occurrences: BillOccurrence[];
  bills: Bill[];
  today?: string;
}): SafeToSpendResult {
  const today = params.today ?? todayKey();
  const month = monthKeyOf(today);
  const monthTx = params.transactions.filter((tx) => tx.date.startsWith(month));
  const discretionary = discretionaryExpenses(monthTx, params.occurrences, today);
  const spentBeforeToday = discretionary
    .filter((tx) => tx.date < today)
    .reduce((total, tx) => total + tx.amount, 0);
  const spentToday = discretionary
    .filter((tx) => tx.date === today)
    .reduce((total, tx) => total + tx.amount, 0);
  return safeToSpend({
    monthlyBudget: params.budget ?? 0,
    spentBeforeToday,
    spentToday,
    reservedBills: reservedBillTotal(params.occurrences, params.bills, today),
    daysLeftIncludingToday: daysLeftInMonth(today),
    hasBudget: params.budget !== null && params.budget > 0,
  });
}

/* ------------------------------------------------------------------ */
/* Credit statements                                                   */
/* ------------------------------------------------------------------ */

export interface StatementPreview {
  statementDate: string;
  dueDate: string;
  amountDue: number;
  paid: boolean;
}

/**
 * Builds the statement preview for a credit account in a month.
 * The statement closes on `statementDay` and is due on `dueDay` of the next month.
 */
export function statementPreview(
  account: Account,
  transactions: Transaction[],
  month: MonthKey,
): StatementPreview {
  const statementDay = account.statementDay ?? 25;
  const statementDate = dueDateKey(month, statementDay);
  const dueDate = dueDateKey(nextMonth(month), account.dueDay ?? statementDay);
  let amountDue = account.initialBalance;
  for (const tx of transactions) {
    if (tx.date > statementDate) continue;
    if (tx.type === 'expense' && tx.accountId === account.id) amountDue += tx.amount;
    if (tx.type === 'transfer' && tx.toAccountId === account.id) amountDue -= tx.amount;
  }
  return {
    statementDate,
    dueDate,
    amountDue: Math.max(0, amountDue),
    paid: amountDue <= 0,
  };
}

function nextMonth(month: MonthKey): MonthKey {
  const [year, monthNumber] = month.split('-').map(Number);
  const y = year ?? 1970;
  const m = monthNumber ?? 1;
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

/** Card expenses are real expenses on the purchase date; paying the card is a transfer. */
export function cardPayment(accountId: string, fromAccountId: string, amount: number): {
  type: 'transfer';
  accountId: string;
  toAccountId: string;
  amount: number;
  categoryId: null;
} {
  return {
    type: 'transfer',
    accountId: fromAccountId,
    toAccountId: accountId,
    amount,
    categoryId: null,
  };
}
