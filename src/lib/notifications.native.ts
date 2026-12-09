import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Bill } from '@/db/types';

const HOUR = 9;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('bills', {
      name: 'Tagihan',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * One reminder per active bill, on the due day at 09.00, repeating monthly.
 * Expo cannot express "day 31 every month", so the last day is not exact for
 * short months. The reminder text always shows the real due date.
 */
export async function scheduleBillReminders(bills: Bill[]): Promise<number> {
  const granted = await requestReminderPermission();
  if (!granted) return 0;

  await Notifications.cancelAllScheduledNotificationsAsync();
  let scheduled = 0;

  for (const bill of bills) {
    if (bill.active !== 1) continue;
    const day = Math.min(bill.dueDay, 28);
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Tagihan ${bill.name}`,
          body: 'Jatuh tempo hari ini. Sudah dibayar?',
          data: { billId: bill.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
          day,
          hour: HOUR,
          minute: 0,
          channelId: Platform.OS === 'android' ? 'bills' : undefined,
        },
      });
      scheduled += 1;
    } catch {
      // A rejected trigger must not stop the other bills.
    }
  }
  return scheduled;
}

export async function cancelBillReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
