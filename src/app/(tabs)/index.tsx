import React, { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '../../context/AppContext';
import { Card, Fab, Header, IconButton, Screen, SectionTitle, Txt } from '../../components/ui';
import { ProgressRing } from '../../components/ProgressRing';
import { TaskRow } from '../../components/TaskRow';
import { CountdownCard } from '../../components/CountdownCard';
import { AddSheet } from '../../components/AddSheet';
import { useNow } from '../../lib/hooks';
import { dayKey, fmtDate, greeting } from '../../lib/time';

export default function Today() {
  const { data, theme, isDark, toggleTask, deleteTask, deleteCountdown, updateSettings } = useApp();
  const now = useNow(15000);
  const [sheet, setSheet] = useState(false);

  const today = dayKey(new Date(now));
  const todays = data.tasks
    .filter((t) => dayKey(new Date(t.dueAt)) === today)
    .sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt));
  const doneCount = todays.filter((t) => t.done).length;
  const progress = todays.length ? doneCount / todays.length : 0;

  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const upcoming = data.tasks
    .filter((t) => !t.done && +new Date(t.dueAt) > +endOfToday)
    .sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt))
    .slice(0, 3);

  const countdowns = data.countdowns
    .filter((c) => +new Date(c.targetAt) > now - 3600000)
    .sort((a, b) => +new Date(a.targetAt) - +new Date(b.targetAt));
  const hero = countdowns[0];
  const rest = countdowns.slice(1);

  const onToggle = (id: string, done: boolean) => {
    if (done) Haptics.selectionAsync().catch(() => {});
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    toggleTask(id);
  };

  const confirmDelete = (label: string, fn: () => void) =>
    Alert.alert('Delete?', label, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: fn },
    ]);

  return (
    <Screen fab={<Fab onPress={() => setSheet(true)} />}>
      <Header
        subtitle={fmtDate(new Date(now))}
        title={`${greeting(new Date(now))}, ${data.settings.name}`}
        right={
          <IconButton
            icon={isDark ? 'sunny' : 'moon'}
            onPress={() => updateSettings({ themeMode: isDark ? 'light' : 'dark' })}
          />
        }
      />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <ProgressRing size={104} stroke={11} progress={progress} track={theme.cardAlt} gid="todayRing">
          <Txt w="bold" size={22}>{Math.round(progress * 100)}%</Txt>
        </ProgressRing>
        <View style={{ flex: 1 }}>
          <Txt w="semibold" size={17}>Today&apos;s progress</Txt>
          <Txt size={13} color={theme.sub} style={{ marginTop: 2 }}>
            {todays.length === 0
              ? 'Nothing planned yet. Tap + to add a task.'
              : `${doneCount} of ${todays.length} tasks done`}
          </Txt>
          {todays.length > 0 && doneCount === todays.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
              <Ionicons name="sparkles" size={14} color={theme.accent} />
              <Txt w="medium" size={12} color={theme.accent}>All clear. Nice work!</Txt>
            </View>
          ) : null}
        </View>
      </Card>

      {hero ? (
        <>
          <SectionTitle>Next up</SectionTitle>
          <CountdownCard
            item={hero}
            now={now}
            hero
            onLongPress={() => confirmDelete(hero.title, () => deleteCountdown(hero.id))}
          />
          {rest.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {rest.map((c) => (
                <CountdownCard key={c.id} item={c} now={now} onLongPress={() => confirmDelete(c.title, () => deleteCountdown(c.id))} />
              ))}
            </ScrollView>
          ) : null}
        </>
      ) : null}

      <SectionTitle>Today&apos;s schedule</SectionTitle>
      {todays.length === 0 ? (
        <Card><Txt color={theme.sub} size={13}>No tasks for today. Add a study block or a design to-do.</Txt></Card>
      ) : (
        todays.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            onToggle={() => onToggle(t.id, t.done)}
            onLongPress={() => confirmDelete(t.title, () => deleteTask(t.id))}
          />
        ))
      )}

      {upcoming.length > 0 ? (
        <>
          <SectionTitle>Coming up</SectionTitle>
          {upcoming.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              showDate
              onToggle={() => onToggle(t.id, t.done)}
              onLongPress={() => confirmDelete(t.title, () => deleteTask(t.id))}
            />
          ))}
        </>
      ) : null}

      <AddSheet visible={sheet} onClose={() => setSheet(false)} />
    </Screen>
  );
}
