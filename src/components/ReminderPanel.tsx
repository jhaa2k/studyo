import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { ensurePermission, reminderStatus, scheduleAt, type ReminderStatus } from '../lib/notifications';
import { Card, GhostButton, PrimaryButton, Txt } from './ui';

const statusText: Record<ReminderStatus, string> = {
  ready: 'Study notifications are allowed.',
  muted: 'Study notifications are allowed, but the reminder channel is silent.',
  blocked: 'Study reminders are blocked. Check app notifications and the Study reminders channel.',
  unsupported: 'Scheduled reminders are available in the installed mobile app.',
  unavailable: 'The reminder channel is unavailable. Reopen the app and try again.',
};

export function ReminderPanel() {
  const { theme } = useApp();
  const [status, setStatus] = useState<ReminderStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const testing = useRef(false);
  const refresh = useCallback(async () => setStatus(await reminderStatus()), []);
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const testReminder = async () => {
    if (testing.current) return;
    testing.current = true;
    setBusy(true);
    setFeedback('');
    try {
      if (!(await ensurePermission())) {
        setFeedback('Allow notifications in system settings, then try again.');
        return;
      }
      const id = await scheduleAt('Studyo reminder check', 'Background reminder delivered', new Date(Date.now() + 12000));
      setFeedback(id
        ? 'Test scheduled. Press Home now; check the notification shade after about 12 seconds.'
        : 'Could not schedule. Check notification settings and try again.');
    } finally {
      await refresh();
      testing.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <Card tone={status === 'blocked' || status === 'muted' ? 'peach' : 'mint'} style={{ gap: 4 }}>
        <Txt w="semibold">Delivery status</Txt>
        <Txt color={theme.sub}>{status ? statusText[status] : 'Checking reminder settings…'}</Txt>
      </Card>
      {Platform.OS !== 'web' ? <>
        <PrimaryButton label={busy ? 'Scheduling…' : 'Send test reminder'} icon="notifications-outline" disabled={busy} onPress={testReminder} />
        {feedback ? <Txt accessibilityLiveRegion="polite" w="medium">{feedback}</Txt> : null}
        <GhostButton label="Open system settings" icon="settings-outline" onPress={() => Linking.openSettings().catch(() => setFeedback('Open Android Settings and choose Apps → Studyo → Notifications.'))} />
      </> : null}
      {Platform.OS === 'android' ? (
        <Txt color={theme.sub} size={12}>
          On Android 12 and newer, allow Studyo under Settings → Special app access → Alarms & reminders for exact timing. Do Not Disturb, channel sound, or battery restrictions can affect delivery.
        </Txt>
      ) : null}
    </View>
  );
}
