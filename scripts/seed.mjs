#!/usr/bin/env node
/**
 * Dev seed for Sisa. Writes a backup JSON file in the same format that
 * Settings -> "Pulihkan dari backup" accepts. Nothing here runs inside the app
 * bundle, so the shipped app never contains demo data.
 *
 *   node scripts/seed.mjs            # writes sisa-dev-seed.json
 *   node scripts/seed.mjs --out my.json
 */
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const outFile = outIndex >= 0 && args[outIndex + 1] ? args[outIndex + 1] : 'sisa-dev-seed.json';

const now = new Date();
const iso = (date) => date.toISOString();
const pad = (value) => String(value).padStart(2, '0');
const key = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const monthKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
const stamp = iso(now);

const categories = [
  ['cat-makan', 'Makanan', 'expense', '#E0A100', 0],
  ['cat-transport', 'Transportasi', 'expense', '#3E6C8A', 1],
  ['cat-belanja', 'Belanja', 'expense', '#7A4E7E', 2],
  ['cat-tagihan', 'Tagihan', 'expense', '#1F5C45', 3],
  ['cat-kesehatan', 'Kesehatan', 'expense', '#4C7A5C', 4],
  ['cat-hiburan', 'Hiburan', 'expense', '#B3432F', 5],
  ['cat-rumah', 'Rumah', 'expense', '#8C5A3B', 6],
  ['cat-lain', 'Lainnya', 'expense', '#8A6A4F', 7],
  ['cat-gaji', 'Gaji', 'income', '#1F5C45', 8],
  ['cat-bonus', 'Bonus', 'income', '#4C7A5C', 9],
  ['cat-lain-masuk', 'Pemasukan lain', 'income', '#3E6C8A', 10],
].map(([id, name, kind, color, position]) => ({
  id,
  name,
  kind,
  color,
  archived: 0,
  position,
  createdAt: stamp,
  updatedAt: stamp,
}));

const accounts = [
  {
    id: 'acc-bca',
    name: 'BCA',
    type: 'bank',
    initialBalance: 12_500_000,
    creditLimit: null,
    statementDay: null,
    dueDay: null,
    color: '#1F5C45',
    archived: 0,
    createdAt: stamp,
    updatedAt: stamp,
  },
  {
    id: 'acc-cash',
    name: 'Tunai',
    type: 'cash',
    initialBalance: 800_000,
    creditLimit: null,
    statementDay: null,
    dueDay: null,
    color: '#A8752C',
    archived: 0,
    createdAt: stamp,
    updatedAt: stamp,
  },
  {
    id: 'acc-card',
    name: 'Kartu Kredit',
    type: 'credit',
    initialBalance: 0,
    creditLimit: 25_000_000,
    statementDay: 25,
    dueDay: 22,
    color: '#3E6C8A',
    archived: 0,
    createdAt: stamp,
    updatedAt: stamp,
  },
];

const transactions = [];
const pushTx = (day, type, amount, categoryId, accountId, note, extra = {}) => {
  const date = new Date(now.getFullYear(), now.getMonth(), day);
  transactions.push({
    id: randomUUID(),
    type,
    amount,
    date: key(date),
    accountId,
    toAccountId: extra.toAccountId ?? null,
    categoryId,
    note,
    billOccurrenceId: extra.billOccurrenceId ?? null,
    createdAt: iso(date),
    updatedAt: iso(date),
  });
};

// Last month and this month, kept close to real life.
for (const monthOffset of [1, 0]) {
  const base = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
  const days = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const limit = monthOffset === 0 ? Math.min(now.getDate(), days) : days;

  pushTx(Math.max(1, Math.min(limit, 25)), 'income', 9_500_000, 'cat-gaji', 'acc-bca', 'Gaji bulanan');
  for (let day = 2; day <= limit; day += 2) {
    const amount = 25_000 + ((day * 7_500) % 60_000);
    pushTx(day, 'expense', amount, 'cat-makan', day % 4 === 0 ? 'acc-cash' : 'acc-bca', 'Makan siang');
  }
  pushTx(3, 'expense', 150_000, 'cat-transport', 'acc-bca', 'Bensin');
  pushTx(6, 'expense', 420_000, 'cat-belanja', 'acc-card', 'Belanja bulanan');
  pushTx(9, 'expense', 89_000, 'cat-hiburan', 'acc-card', 'Langganan film');
  pushTx(14, 'transfer', 1_000_000, null, 'acc-bca', 'Isi dompet', { toAccountId: 'acc-cash' });
}

const bills = [
  ['bill-listrik', 'Listrik', 450_000, 'cat-tagihan', 'acc-bca', 20],
  ['bill-internet', 'Internet', 350_000, 'cat-tagihan', 'acc-bca', 25],
  ['bill-netflix', 'Langganan film', 186_000, 'cat-hiburan', 'acc-card', 28],
].map(([id, name, amount, categoryId, accountId, dueDay]) => ({
  id,
  name,
  amount,
  categoryId,
  accountId,
  dueDay,
  active: 1,
  createdAt: stamp,
  updatedAt: stamp,
}));

const clampDay = (year, monthIndex, day) =>
  Math.min(day, new Date(year, monthIndex + 1, 0).getDate());

const occurrences = [];
for (const offset of [-1, 0]) {
  const base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const month = monthKey(base);
  for (const bill of bills) {
    const dueDate = `${month}-${pad(clampDay(base.getFullYear(), base.getMonth(), bill.dueDay))}`;
    const alreadyPaid = offset < 0;
    const linked = alreadyPaid
      ? transactions.find((tx) => tx.note === `${bill.name} (seed)`)?.id ?? null
      : null;
    occurrences.push({
      id: `occ-${bill.id}-${month}`,
      billId: bill.id,
      month,
      dueDate,
      paidAt: alreadyPaid ? stamp : null,
      paidTransactionId: linked,
      createdAt: stamp,
      updatedAt: stamp,
    });
    if (alreadyPaid) {
      transactions.push({
        id: randomUUID(),
        type: 'expense',
        amount: bill.amount,
        date: dueDate,
        accountId: bill.accountId,
        toAccountId: null,
        categoryId: bill.categoryId,
        note: `${bill.name} (seed)`,
        billOccurrenceId: `occ-${bill.id}-${month}`,
        createdAt: stamp,
        updatedAt: stamp,
      });
    }
  }
}

// Link the paid occurrences to the expenses their note created.
for (const occurrence of occurrences) {
  if (!occurrence.paidAt) continue;
  const bill = bills.find((item) => item.id === occurrence.billId);
  const tx = transactions.find(
    (item) => item.note === `${bill?.name} (seed)` && item.date.startsWith(occurrence.month),
  );
  occurrence.paidTransactionId = tx?.id ?? null;
  if (tx) tx.billOccurrenceId = occurrence.id;
}

const snapshot = {
  accounts,
  categories,
  transactions,
  budgets: [
    {
      id: `budget-${monthKey(now)}`,
      month: monthKey(now),
      amount: 8_000_000,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ],
  bills,
  occurrences,
  statements: [],
  settings: {
    theme: 'system',
    remindersEnabled: false,
    lastAccountId: 'acc-bca',
    lastCategoryId: 'cat-makan',
    onboardingDone: true,
  },
};

const backup = { app: 'sisa', version: 1, exportedAt: stamp, data: snapshot };
writeFileSync(outFile, `${JSON.stringify(backup, null, 2)}\n`, 'utf8');
console.log(`Seed written to ${outFile}`);
console.log(`${transactions.length} transaksi, ${bills.length} tagihan, ${accounts.length} dompet.`);
console.log('Buka Pengaturan -> Pulihkan dari backup, lalu pilih file ini.');
