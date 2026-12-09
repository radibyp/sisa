import type { Bill } from '@/db/types';

/** Web build: local reminders are a native feature. */
export async function scheduleBillReminders(_bills: Bill[]): Promise<number> {
  return 0;
}

export async function cancelBillReminders(): Promise<void> {
  // No-op on web.
}

export async function requestReminderPermission(): Promise<boolean> {
  return false;
}
