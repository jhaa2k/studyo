import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '../../context/AppContext';
import { Card, Fab, GhostButton, Header, IconButton, Screen, SectionTitle, Txt } from '../../components/ui';
import { ProgressRing } from '../../components/ProgressRing';
import { TaskRow } from '../../components/TaskRow';
import { CountdownCard } from '../../components/CountdownCard';
import { AddSheet } from '../../components/AddSheet';
import { useNow } from '../../lib/hooks';
import { fmtDate, fmtTime, greeting } from '../../lib/time';
import { buildTodayPlan, upcomingCountdowns } from '../../lib/planner';
import type { Task } from '../../lib/types';
import { categoryMeta } from '../../theme/theme';

export default function Today() {
  const { data, theme, isDark, toggleTask, deleteTask, deleteCountdown, updateSettings } = useApp();
  const now = useNow(15000);
  const [sheet, setSheet] = useState<'new' | Task | null>(null);

  const [showEarlier, setShowEarlier] = useState(false);
  const [showUpcoming, setShowUpcoming] = useState(false);

  const plan = React.useMemo(() => buildTodayPlan(data.tasks, now), [data.tasks, now]);
  const { today: todays, earlier, upcoming, next, doneCount } = plan;
  const progress = todays.length ? doneCount / todays.length : 0;
  const countdowns = React.useMemo(() => upcomingCountdowns(data.countdowns, now), [data.countdowns, now]);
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
    <Screen fab={<Fab label="Add a task or countdown" onPress={() => setSheet('new')} />}>
      <Header
        subtitle={fmtDate(new Date(now))}
        title={`${greeting(new Date(now))}, ${data.settings.name}`}
        right={
          <IconButton
            icon={isDark ? 'sunny' : 'moon'}
            label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onPress={() => updateSettings({ themeMode: isDark ? 'light' : 'dark' })}
          />
        }
      />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <ProgressRing size={76} stroke={8} progress={progress} track={theme.cardAlt} gid="todayRing">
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

      {next ? (
        <Card style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.cardAlt }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.card }}>
            <Ionicons name={categoryMeta[next.category].icon} color={theme.text} size={19} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt w="medium" size={12} color={theme.sub}>
              {Date.parse(next.dueAt) <= now ? 'Past due today' : 'Next task'} · {fmtTime(new Date(next.dueAt))}
            </Txt>
            <Txt w="semibold" size={16}>{next.title}</Txt>
          </View>
        </Card>
      ) : null}

      {hero ? (
        <>
          <SectionTitle>Exams & deadlines</SectionTitle>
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
        <Card style={{ gap: 12 }}>
          <Txt color={theme.sub} size={13}>No tasks for today. Add a study block or a design to-do.</Txt>
          <GhostButton label="Add a task" icon="add" onPress={() => setSheet('new')} />
        </Card>
      ) : (
        todays.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            onToggle={() => onToggle(t.id, t.done)}
            onEdit={() => setSheet(t)}
            onLongPress={() => confirmDelete(t.title, () => deleteTask(t.id))}
          />
        ))
      )}

      {earlier.length > 0 ? (
        <>
          <SectionTitle>Unfinished from earlier</SectionTitle>
          {(showEarlier ? earlier : earlier.slice(0, 3)).map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              showDate
              onToggle={() => onToggle(t.id, t.done)}
              onEdit={() => setSheet(t)}
              onLongPress={() => confirmDelete(t.title, () => deleteTask(t.id))}
            />
          ))}
          {earlier.length > 3 ? (
            <ExpandTasks expanded={showEarlier} count={earlier.length} onToggle={() => setShowEarlier(!showEarlier)} />
          ) : null}
        </>
      ) : null}

      {upcoming.length > 0 ? (
        <>
          <SectionTitle>Coming up</SectionTitle>
          {(showUpcoming ? upcoming : upcoming.slice(0, 3)).map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              showDate
              onToggle={() => onToggle(t.id, t.done)}
              onEdit={() => setSheet(t)}
              onLongPress={() => confirmDelete(t.title, () => deleteTask(t.id))}
            />
          ))}
          {upcoming.length > 3 ? (
            <ExpandTasks expanded={showUpcoming} count={upcoming.length} onToggle={() => setShowUpcoming(!showUpcoming)} />
          ) : null}
        </>
      ) : null}

      {sheet ? <AddSheet key={sheet === 'new' ? 'new' : sheet.id} task={sheet === 'new' ? undefined : sheet} onClose={() => setSheet(null)} /> : null}
    </Screen>
  );
}

function ExpandTasks({ expanded, count, onToggle }: { expanded: boolean; count: number; onToggle: () => void }) {
  const { theme } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={onToggle}
      style={({ pressed }) => ({
        minHeight: 48, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8,
        flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.cardAlt, opacity: pressed ? 0.8 : 1,
      })}
    >
      <Txt w="medium" style={{ flexShrink: 1 }}>{expanded ? 'Show fewer' : `Show all ${count} tasks`}</Txt>
      <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={theme.sub} />
    </Pressable>
  );
}
