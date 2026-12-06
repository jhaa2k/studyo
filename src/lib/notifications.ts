import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function hasPermission(): Promise<boolean> {
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted;
  } catch {
    return false;
  }
}

export async function ensurePermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const next = await Notifications.requestPermissionsAsync();
    return next.granted;
  } catch {
    return false;
  }
}

export async function setupNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      const base = {
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#3B82F6',
        sound: 'default',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      };
      await Notifications.setNotificationChannelAsync('reminders', { name: 'Task alarms & reminders', ...base });
      await Notifications.setNotificationChannelAsync('timer', { name: 'Focus timer', ...base });
      await Notifications.setNotificationChannelAsync('habits', { name: 'Habit nudges', ...base, importance: Notifications.AndroidImportance.HIGH });
    }
  } catch {
    // channels are Android-only; ignore failures elsewhere
  }
  return ensurePermission();
}

/** Schedules a one-off alert at an exact date. Returns the notification id, or null if it couldn't be scheduled. */
export async function scheduleAt(
  title: string,
  body: string,
  date: Date,
  channelId: 'reminders' | 'timer' | 'habits' = 'reminders'
): Promise<string | null> {
  try {
    if (date.getTime() <= Date.now() + 2000) return null;
    if (!(await ensurePermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId },
    });
  } catch {
    return null;
  }
}

export async function scheduleDaily(
  title: string,
  body: string,
  hour: number,
  minute: number
): Promise<string | null> {
  try {
    if (!(await ensurePermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'habits' },
    });
  } catch {
    return null;
  }
}

export async function cancelNotification(id: string | null | undefined) {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // already fired or cancelled
  }
}
