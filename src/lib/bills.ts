import type { Bill } from '@/db/types';

export function activeBills(bills: Bill[]): Bill[] {
  return bills.filter((bill) => bill.active === 1);
}

export function isBillActive(bill: Bill): boolean {
  return bill.active === 1;
}
