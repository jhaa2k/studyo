import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

type Channel = 'reminders' | 'timer' | 'habits';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let channelsReady: Promise<void> | undefined;

export async function prepareNotifications(): Promise<void> {
  if (Platform.OS !== 'android') return;
  if (!channelsReady) {
    channelsReady = (async () => {
      const base = {
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 180, 250],
        enableVibrate: true,
        lightColor: '#28765B',
        sound: 'default',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      };
      await Notifications.setNotificationChannelAsync('reminders', { ...base, name: 'Study reminders' });
      await Notifications.setNotificationChannelAsync('timer', { ...base, name: 'Focus timer' });
      await Notifications.setNotificationChannelAsync('habits', { ...base, name: 'Study habits' });
    })().catch((error) => {
      channelsReady = undefined;
      throw error;
    });
  }
  await channelsReady;
}

export async function hasPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  } catch {
    return false;
  }
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    // Android needs a notification channel before asking for permission.
    await prepareNotifications();
    if (await hasPermission()) return true;
    const current = await Notifications.getPermissionsAsync();
    if (!current.canAskAgain) return false;
    await Notifications.requestPermissionsAsync();
    return hasPermission();
  } catch {
    return false;
  }
}

export type ReminderStatus = 'ready' | 'muted' | 'blocked' | 'unsupported' | 'unavailable';

export async function reminderStatus(channelId: Channel = 'reminders'): Promise<ReminderStatus> {
  if (Platform.OS === 'web') return 'unsupported';
  try {
    await prepareNotifications();
    if (!(await hasPermission())) return 'blocked';
    if (Platform.OS !== 'android') return 'ready';
    const channel = await Notifications.getNotificationChannelAsync(channelId);
    if (!channel) return 'unavailable';
    if (channel.importance === Notifications.AndroidImportance.NONE) return 'blocked';
    if (!channel.sound || channel.importance < Notifications.AndroidImportance.DEFAULT) return 'muted';
    return 'ready';
  } catch {
    return 'unavailable';
  }
}

async function canPost(channel: Channel, prompt = true) {
  if (prompt && !(await ensurePermission())) return false;
  const status = await reminderStatus(channel);
  return status === 'ready' || status === 'muted';
}

/** An alert requests the selected time; system settings may delay or silence it. */
export async function scheduleAt(
  title: string,
  body: string,
  date: Date,
  channelId: Channel = 'reminders',
  prompt = true
): Promise<string | null> {
  try {
    if (!(date.getTime() > Date.now() + 2000) || !(await canPost(channelId, prompt))) return null;
    if (date.getTime() <= Date.now() + 2000) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId },
    });
  } catch {
    return null;
  }
}

export async function scheduleDaily(title: string, body: string, hour: number, minute: number): Promise<string | null> {
  try {
    if (!(await canPost('habits'))) return null;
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
    // Already fired or cancelled.
  }
}
