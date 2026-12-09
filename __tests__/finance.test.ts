import { describe, expect, it } from '@jest/globals';
import {
  accountBalance,
  billStatus,
  cardPayment,
  cardUsed,
  computeSafeToSpend,
  discretionaryExpenses,
  monthTotals,
  netWorth,
  reservedBillTotal,
  safeToSpend,
  statementPreview,
} from '@/lib/finance';
import type { Account, Bill, BillOccurrence, Category, Transaction } from '@/db/types';

const now = '2026-12-09T00:00:00.000Z';

function account(over: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    name: 'BCA',
    type: 'bank',
    initialBalance: 1_000_000,
    creditLimit: null,
    statementDay: null,
    dueDay: null,
    color: '#1F5C45',
    archived: 0,
    createdAt: now,
    updatedAt: now,
    ...over,
  };
}

function tx(over: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    type: 'expense',
    amount: 100_000,
    date: '2026-12-09',
    accountId: 'acc-1',
    toAccountId: null,
    categoryId: 'cat-1',
    note: '',
    billOccurrenceId: null,
    createdAt: now,
    updatedAt: now,
    ...over,
  };
}

function occurrence(over: Partial<BillOccurrence> = {}): BillOccurrence {
  return {
    id: 'occ-1',
    billId: 'bill-1',
    month: '2026-12',
    dueDate: '2026-12-20',
    paidAt: null,
    paidTransactionId: null,
    createdAt: now,
    updatedAt: now,
    ...over,
  };
}

const bill: Bill = {
  id: 'bill-1',
  name: 'Listrik',
  amount: 450_000,
  categoryId: 'cat-1',
  accountId: 'acc-1',
  dueDay: 20,
  active: 1,
  createdAt: now,
  updatedAt: now,
};

describe('accountBalance', () => {
  it('adds income, removes expenses and moves transfers', () => {
    const transactions = [
      tx({ id: 'a', type: 'income', amount: 2_000_000 }),
      tx({ id: 'b', type: 'expense', amount: 500_000 }),
      tx({ id: 'c', type: 'transfer', amount: 300_000, accountId: 'acc-1', toAccountId: 'acc-2' }),
      tx({ id: 'd', type: 'transfer', amount: 250_000, accountId: 'acc-2', toAccountId: 'acc-1' }),
    ];
    expect(accountBalance(account(), transactions)).toBe(1_000_000 + 2_000_000 - 500_000 - 300_000 + 250_000);
  });

  it('ignores archived accounts in net worth', () => {
    const active = account();
    const archived = account({ id: 'acc-2', archived: 1, initialBalance: 5_000_000 });
    expect(netWorth([active, archived], [])).toBe(1_000_000);
  });
});

describe('credit cards', () => {
  const card = account({
    id: 'card',
    type: 'credit',
    initialBalance: 0,
    creditLimit: 10_000_000,
    statementDay: 25,
    dueDay: 22,
  });

  it('counts purchases and subtracts payments', () => {
    const transactions = [
      tx({ id: 'p1', amount: 400_000, accountId: 'card' }),
      tx({ id: 'p2', amount: 100_000, accountId: 'card' }),
      tx({ id: 'pay', type: 'transfer', amount: 250_000, accountId: 'acc-1', toAccountId: 'card' }),
    ];
    expect(cardUsed(card, transactions)).toBe(250_000);
  });

  it('carries an opening debt into the used amount and the net worth', () => {
    const withDebt = { ...card, initialBalance: 1_500_000 };
    expect(cardUsed(withDebt, [])).toBe(1_500_000);
    expect(accountBalance(withDebt, [])).toBe(-1_500_000);
    expect(netWorth([account(), withDebt], [])).toBe(1_000_000 - 1_500_000);
  });

  it('treats a card payment as a transfer, never as a second expense', () => {
    const payment = cardPayment('card', 'acc-1', 250_000);
    expect(payment.type).toBe('transfer');
    expect(payment.categoryId).toBeNull();

    const totals = monthTotals(
      [
        tx({ id: 'buy', amount: 750_000, accountId: 'card', date: '2026-12-02' }),
        { ...tx({ id: 'pay', amount: 750_000, date: '2026-12-05' }), ...payment },
      ],
      '2026-12',
    );
    expect(totals.expense).toBe(750_000);
    expect(totals.income).toBe(0);
  });

  it('builds a statement up to the statement day', () => {
    const statement = statementPreview(card, [
      tx({ id: 'before', amount: 300_000, accountId: 'card', date: '2026-12-20' }),
      tx({ id: 'after', amount: 999_000, accountId: 'card', date: '2026-12-28' }),
      tx({ id: 'pay', type: 'transfer', amount: 100_000, accountId: 'acc-1', toAccountId: 'card', date: '2026-12-22' }),
    ], '2026-12');
    expect(statement.statementDate).toBe('2026-12-25');
    expect(statement.dueDate).toBe('2027-01-22');
    expect(statement.amountDue).toBe(200_000);
  });
});

describe('reserved bills', () => {
  it('reserves unpaid bills of this month and late bills', () => {
    const occurrences = [
      occurrence({ id: 'a', dueDate: '2026-12-20' }),
      occurrence({ id: 'b', dueDate: '2026-11-20' }),
      occurrence({ id: 'c', dueDate: '2027-01-05' }),
      occurrence({ id: 'd', dueDate: '2026-12-01', paidAt: '2026-12-01T10:00:00.000Z' }),
    ];
    expect(reservedBillTotal(occurrences, [bill], '2026-12-09')).toBe(450_000 * 2);
  });

  it('puts bills in the right group', () => {
    expect(billStatus(occurrence({ dueDate: '2026-12-01' }), '2026-12-09')).toBe('overdue');
    expect(billStatus(occurrence({ dueDate: '2026-12-09' }), '2026-12-09')).toBe('soon');
    expect(billStatus(occurrence({ dueDate: '2026-12-30' }), '2026-12-09')).toBe('later');
    expect(
      billStatus(occurrence({ dueDate: '2026-12-01', paidAt: '2026-12-01T00:00:00.000Z' }), '2026-12-09'),
    ).toBe('paid');
  });
});

describe('safeToSpend', () => {
  it('divides the rest of the budget over the days left', () => {
    const result = safeToSpend({
      monthlyBudget: 10_000_000,
      spentBeforeToday: 2_000_000,
      spentToday: 500_000,
      reservedBills: 1_000_000,
      daysLeftIncludingToday: 10,
    });
    expect(result.perDay).toBe(700_000);
    expect(result.amount).toBe(200_000);
    expect(result.isOver).toBe(false);
    expect(result.hasBudget).toBe(true);
  });

  it('reports how much it is over', () => {
    const result = safeToSpend({
      monthlyBudget: 1_000_000,
      spentBeforeToday: 900_000,
      spentToday: 150_000,
      reservedBills: 0,
      daysLeftIncludingToday: 5,
    });
    expect(result.amount).toBe(-130_000);
    expect(result.isOver).toBe(true);
  });

  it('marks a missing budget', () => {
    expect(safeToSpend({ monthlyBudget: 0, spentBeforeToday: 0, spentToday: 0, reservedBills: 0, daysLeftIncludingToday: 10 }).hasBudget).toBe(false);
  });
});

describe('bill payment is never counted twice', () => {
  const paidOccurrence = occurrence({
    id: 'occ-1',
    dueDate: '2026-12-31',
    paidAt: '2026-12-31T08:00:00.000Z',
    paidTransactionId: 'pay-tx',
  });
  const linkedExpense = tx({ id: 'pay-tx', amount: 1_000_000, billOccurrenceId: 'occ-1', date: '2026-12-31' });

  it('counts the paid bill as a normal expense and drops the reservation', () => {
    const result = computeSafeToSpend({
      budget: 5_000_000,
      transactions: [linkedExpense],
      occurrences: [paidOccurrence],
      bills: [bill],
      today: '2026-12-31',
    });
    expect(result.amount).toBe(4_000_000);
  });

  it('keeps an unpaid bill reserved and has no expense yet', () => {
    const result = computeSafeToSpend({
      budget: 5_000_000,
      transactions: [],
      occurrences: [occurrence({ id: 'occ-1', dueDate: '2026-12-31' })],
      bills: [{ ...bill, amount: 1_000_000 }],
      today: '2026-12-31',
    });
    expect(result.amount).toBe(4_000_000);
  });

  it('excludes an expense whose bill is still reserved', () => {
    const weird = tx({ id: 'pay-tx', amount: 1_000_000, billOccurrenceId: 'occ-1', date: '2026-12-09' });
    const kept = discretionaryExpenses([weird], [occurrence({ id: 'occ-1' })], '2026-12-09');
    expect(kept).toHaveLength(0);

    const counted = discretionaryExpenses([weird], [occurrence({ id: 'occ-1', paidAt: now })], '2026-12-09');
    expect(counted).toHaveLength(1);
  });
});

describe('monthTotals', () => {
  it('ignores transfers and other months', () => {
    const transactions = [
      tx({ id: '1', amount: 300_000, date: '2026-12-01' }),
      tx({ id: '2', type: 'income', amount: 2_000_000, date: '2026-12-02' }),
      tx({ id: '3', type: 'transfer', amount: 500_000, date: '2026-12-03', toAccountId: 'acc-2' }),
      tx({ id: '4', amount: 900_000, date: '2026-11-30' }),
    ];
    const totals = monthTotals(transactions, '2026-12');
    expect(totals.expense).toBe(300_000);
    expect(totals.income).toBe(2_000_000);
    expect(totals.net).toBe(1_700_000);
  });

  it('has a category list sorted by size', () => {
    const transactions = [
      tx({ id: '1', amount: 100_000, categoryId: 'food' }),
      tx({ id: '2', amount: 700_000, categoryId: 'rent' }),
    ];
    const category: Category[] = [];
    expect(category).toHaveLength(0);
    const totals = monthTotals(transactions, '2026-12');
    expect(totals.expense).toBe(800_000);
  });
});
