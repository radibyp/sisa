import { z } from 'zod';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const transactionSchema = z
  .object({
    type: z.enum(['expense', 'income', 'transfer']),
    amount: z.number().int().min(1, 'Jumlah harus lebih dari 0'),
    date: z.string().regex(datePattern, 'Tanggal tidak valid'),
    accountId: z.string().min(1, 'Pilih dompet'),
    toAccountId: z.string().nullable(),
    categoryId: z.string().nullable(),
    note: z.string().max(120, 'Catatan terlalu panjang'),
  })
  .superRefine((value, ctx) => {
    if (value.type === 'transfer') {
      if (!value.toAccountId) {
        ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Pilih dompet tujuan' });
      } else if (value.toAccountId === value.accountId) {
        ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Dompet tujuan harus berbeda' });
      }
      return;
    }
    if (!value.categoryId) {
      ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'Pilih kategori' });
    }
  });

export type TransactionFormValues = z.input<typeof transactionSchema>;

export const billSchema = z.object({
  name: z.string().trim().min(1, 'Nama tagihan wajib diisi').max(60),
  amount: z.number().int().min(1, 'Jumlah tagihan harus lebih dari 0'),
  dueDay: z.number().int().min(1).max(31),
  categoryId: z.string().min(1, 'Pilih kategori'),
  accountId: z.string().min(1, 'Pilih dompet'),
});

export type BillFormValues = z.input<typeof billSchema>;

export const accountSchema = z
  .object({
    name: z.string().trim().min(1, 'Nama dompet wajib diisi').max(40),
    type: z.enum(['cash', 'bank', 'ewallet', 'credit']),
    initialBalance: z.number().int(),
    creditLimit: z.number().int().min(0),
    statementDay: z.number().int().min(1).max(31),
    dueDay: z.number().int().min(1).max(31),
  })
  .superRefine((value, ctx) => {
    if (value.type === 'credit' && value.creditLimit <= 0) {
      ctx.addIssue({ code: 'custom', path: ['creditLimit'], message: 'Limit harus lebih dari 0' });
    }
  });

export type AccountFormValues = z.input<typeof accountSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(30),
  color: z.string().min(4),
  kind: z.enum(['expense', 'income']),
});

export type CategoryFormValues = z.input<typeof categorySchema>;
