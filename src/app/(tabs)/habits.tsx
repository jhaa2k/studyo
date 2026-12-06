import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { Card, Field, GhostButton, Header, PrimaryButton, Screen, SectionTitle, Segmented, Sheet, Stepper, Txt } from '../../components/ui';
import { DateTimeField } from '../../components/DateTimeField';
import { Habit, ThemeMode } from '../../lib/types';
import { calcStreak, dateFromHM, dayKey, daysAgo, fmtHM, hm } from '../../lib/time';
import { habitIcons } from '../../theme/theme';
import { ensurePermission, hasPermission, scheduleAt } from '../../lib/notifications';

export default function Habits() {
  const { theme, data, toggleHabit, addHabit, deleteHabit, setHabitReminder, updateSettings } = useApp();
  const today = dayKey();

  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newIcon, setNewIcon] = useState(habitIcons[0]);
  const [remFor, setRemFor] = useState<Habit | null>(null);
  const [remTime, setRemTime] = useState(new Date());
  const [allowed, setAllowed] = useState(false);

  const refreshPerm = useCallback(() => {
    hasPermission().then(setAllowed);
  }, []);
  useFocusEffect(refreshPerm);
  useEffect(refreshPerm, [refreshPerm]);

  // ---- weekly chart
  const days = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i));
  const hours = days.map(
    (d) => data.sessions.filter((s) => dayKey(new Date(s.endedAt)) === dayKey(d)).reduce((n, s) => n + s.minutes, 0) / 60
  );
  const goalH = data.settings.dailyGoalMinutes / 60;
  const maxH = Math.max(goalH, ...hours, 1);
  const totalH = hours.reduce((a, b) => a + b, 0);
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const openReminder = (h: Habit) => {
    setRemFor(h);
    setRemTime(h.reminderTime ? dateFromHM(h.reminderTime) : (() => { const d = new Date(); d.setHours(20, 0, 0, 0); return d; })());
  };

  const saveReminder = async (clear: boolean) => {
    if (!remFor) return;
    const ok = await setHabitReminder(remFor.id, clear ? null : hm(remTime));
    if (!ok) Alert.alert('Notifications are off', 'Allow notifications to get daily habit nudges.');
    refreshPerm();
    setRemFor(null);
  };

  const saveHabit = () => {
    if (!newTitle.trim()) {
      Alert.alert('Add a name', 'e.g. "Stretch 5m"');
      return;
    }
    addHabit(newTitle.trim(), newIcon);
    setNewTitle('');
    setNewOpen(false);
  };

  const confirmDelete = (h: Habit) =>
    Alert.alert('Delete habit?', h.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteHabit(h.id) },
    ]);

  const sendTest = async () => {
    const id = await scheduleAt('Studyo test alert', 'Alerts are working 🎉', new Date(Date.now() + 5000), 'reminders');
    refreshPerm();
    Alert.alert(id ? 'Test alert in 5 seconds' : 'Could not schedule', id ? 'Lock your screen or switch apps to see it.' : 'Please allow notifications for Studyo in system settings.');
  };

  const doneToday = data.habits.filter((h) => h.completedDates.includes(today)).length;

  return (
    <Screen>
      <Header title="Habits & Stats" subtitle={`${doneToday} of ${data.habits.length} done today`} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {data.habits.map((h) => {
          const done = h.completedDates.includes(today);
          const streak = calcStreak(h.completedDates);
          return (
            <Pressable
              key={h.id}
              onPress={() => {
                if (done) Haptics.selectionAsync().catch(() => {});
                else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                toggleHabit(h.id);
              }}
              onLongPress={() => confirmDelete(h)}
              style={({ pressed }) => ({
                width: '48%', borderRadius: 22, padding: 14, borderWidth: 1.5, opacity: pressed ? 0.9 : 1,
                borderColor: done ? theme.primary : theme.border, backgroundColor: done ? theme.primary + '1F' : theme.card,
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? theme.primary : theme.cardAlt }}>
                  <Ionicons name={h.icon} size={20} color={done ? '#fff' : theme.sub} />
                </View>
                <View style={{ flex: 1 }} />
                <Pressable onPress={() => openReminder(h)} hitSlop={10}>
                  <Ionicons name={h.reminderTime ? 'notifications' : 'notifications-outline'} size={20} color={h.reminderTime ? theme.accent : theme.sub} />
                </Pressable>
              </View>
              <Txt w="semibold" size={15} numberOfLines={1}>{h.title}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
                <Ionicons name="flame" size={14} color={streak > 0 ? theme.warn : theme.sub} />
                <Txt size={12} color={theme.sub}>{streak} day{streak === 1 ? '' : 's'}</Txt>
                {h.reminderTime ? <Txt size={12} color={theme.sub}> · {fmtHM(h.reminderTime)}</Txt> : null}
              </View>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => setNewOpen(true)}
          style={{ width: '48%', minHeight: 120, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.border, alignItems: 'center', justifyContent: 'center', gap: 6 }}
        >
          <Ionicons name="add-circle-outline" size={28} color={theme.sub} />
          <Txt w="medium" size={13} color={theme.sub}>New habit</Txt>
        </Pressable>
      </View>

      <SectionTitle>Weekly focus hours</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 14 }}>
          <Txt w="bold" size={26}>{totalH.toFixed(1)}</Txt>
          <Txt size={13} color={theme.sub}>hours this week · goal {goalH.toFixed(1)}h/day</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 150 }}>
          {days.map((d, i) => {
            const h = hours[i];
            const isToday = dayKey(d) === today;
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: 150 }}>
                <Txt size={10} color={theme.sub} style={{ marginBottom: 4 }}>{h > 0 ? h.toFixed(1) : ''}</Txt>
                <View
                  style={{
                    width: 24, height: Math.max(6, (h / maxH) * 105), borderRadius: 8,
                    backgroundColor: isToday ? theme.accent : theme.primary, opacity: h > 0 ? 1 : 0.25,
                  }}
                />
                <Txt w={isToday ? 'semibold' : 'regular'} size={12} color={isToday ? theme.text : theme.sub} style={{ marginTop: 6 }}>
                  {letters[d.getDay()]}
                </Txt>
              </View>
            );
          })}
        </View>
      </Card>

      <SectionTitle>Settings</SectionTitle>
      <Card style={{ gap: 18 }}>
        <View>
          <Txt w="medium" size={13} color={theme.sub} style={{ marginBottom: 8 }}>Appearance</Txt>
          <Segmented<ThemeMode>
            options={[{ key: 'system', label: 'System' }, { key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }]}
            value={data.settings.themeMode}
            onChange={(m) => updateSettings({ themeMode: m })}
          />
        </View>

        <View>
          <Txt w="medium" size={13} color={theme.sub} style={{ marginBottom: 8 }}>Notifications</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Ionicons name={allowed ? 'checkmark-circle' : 'alert-circle'} size={20} color={allowed ? theme.success : theme.warn} />
            <Txt size={14} style={{ flex: 1 }}>{allowed ? 'Alarms & reminders are enabled' : 'Alerts are turned off'}</Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {!allowed ? (
              <View style={{ flex: 1 }}>
                <PrimaryButton label="Enable" icon="notifications" onPress={async () => { await ensurePermission(); refreshPerm(); }} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <GhostButton label="Test alert (5s)" icon="alarm-outline" onPress={sendTest} />
            </View>
          </View>
        </View>

        <View>
          <Txt w="medium" size={13} color={theme.sub} style={{ marginBottom: 8 }}>Daily focus goal</Txt>
          <Stepper value={data.settings.dailyGoalMinutes} onChange={(v) => updateSettings({ dailyGoalMinutes: v })} min={30} max={480} step={15} suffix=" min" />
        </View>

        <Field label="Your name" value={data.settings.name} onChangeText={(t) => updateSettings({ name: t })} maxLength={20} />
      </Card>

      <Sheet visible={newOpen} onClose={() => setNewOpen(false)} title="New habit">
        <Field label="Name" value={newTitle} onChangeText={setNewTitle} placeholder="e.g. Stretch 5m" maxLength={24} />
        <Txt w="medium" size={12} color={theme.sub} style={{ marginBottom: 8 }}>Icon</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          {habitIcons.map((ic) => (
            <Pressable
              key={ic}
              onPress={() => setNewIcon(ic)}
              style={{
                width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                backgroundColor: newIcon === ic ? theme.primary : theme.cardAlt,
              }}
            >
              <Ionicons name={ic} size={22} color={newIcon === ic ? '#fff' : theme.sub} />
            </Pressable>
          ))}
        </View>
        <PrimaryButton label="Add habit" icon="checkmark" onPress={saveHabit} />
      </Sheet>

      <Sheet visible={!!remFor} onClose={() => setRemFor(null)} title="Daily reminder">
        <Txt size={14} color={theme.sub} style={{ marginBottom: 14 }}>
          Get a nudge every day for &ldquo;{remFor?.title}&rdquo;.
        </Txt>
        <DateTimeField label="Remind me at" mode="time" value={remTime} onChange={setRemTime} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {remFor?.reminderTime ? (
            <View style={{ flex: 1 }}>
              <GhostButton label="Turn off" icon="notifications-off-outline" onPress={() => saveReminder(true)} />
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <PrimaryButton label="Save" icon="checkmark" onPress={() => saveReminder(false)} />
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}
