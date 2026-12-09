import type { Bill } from '@/db/types';

/** Node/test fallback. Real reminders live in notifications.native.ts. */
export async function scheduleBillReminders(_bills: Bill[]): Promise<number> {
  return 0;
}

export async function cancelBillReminders(): Promise<void> {
  // Nothing to cancel outside a native build.
}

export async function requestReminderPermission(): Promise<boolean> {
  return false;
}
