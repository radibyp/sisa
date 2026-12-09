import { formatDayLong } from '@/lib/dates';
import type { Account, Category, Transaction } from '@/db/types';

function escape(value: string): string {
  if (/[",\n;]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** CSV for spreadsheets: amount is a plain integer, no thousand dots. */
export function buildTransactionsCsv(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[],
): string {
  const accountName = new Map(accounts.map((account) => [account.id, account.name]));
  const categoryName = new Map(categories.map((category) => [category.id, category.name]));
  const lines = ['Tanggal,Jenis,Jumlah,Kategori,Dompet,Tujuan,Catatan'];
  for (const tx of [...transactions].sort((a, b) => a.date.localeCompare(b.date))) {
    lines.push(
      [
        tx.date,
        tx.type,
        String(tx.amount),
        escape(tx.categoryId ? (categoryName.get(tx.categoryId) ?? '') : ''),
        escape(accountName.get(tx.accountId) ?? ''),
        escape(tx.toAccountId ? (accountName.get(tx.toAccountId) ?? '') : ''),
        escape(tx.note),
      ].join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}

export function csvFileName(today: string): string {
  return `sisa-transaksi-${today}.csv`;
}

export { formatDayLong };
