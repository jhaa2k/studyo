import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useTimer } from '../../context/TimerContext';
import { ReminderPanel } from '../../components/ReminderPanel';
import { useApp } from '../../context/AppContext';
import { Card, Fab, GhostButton, Header, IconButton, PrimaryButton, Screen, SectionTitle, Sheet, Txt } from '../../components/ui';
import { ProgressRing } from '../../components/ProgressRing';
import { TaskRow } from '../../components/TaskRow';
import { CountdownCard } from '../../components/CountdownCard';
import { AddSheet } from '../../components/AddSheet';
import { useNow } from '../../lib/hooks';
import { dayKey, fmtDate, fmtTime } from '../../lib/time';
import { buildTodayPlan, upcomingCountdowns } from '../../lib/planner';
import type { Task } from '../../lib/types';
import { paperStyle } from '../../theme/pastels';
import { categoryMeta } from '../../theme/theme';

export default function Today() {
  const { data, theme, isDark, toggleTask, deleteTask, deleteCountdown } = useApp();
  const now = useNow(15000);
  const router = useRouter();
  const timer = useTimer();
  const [reminderOpen, setReminderOpen] = useState(false);
  const [sheet, setSheet] = useState<'new' | Task | null>(null);

  const [showEarlier, setShowEarlier] = useState(false);
  const [showUpcoming, setShowUpcoming] = useState(false);

  const plan = React.useMemo(() => buildTodayPlan(data.tasks, now), [data.tasks, now]);
  const { today: todays, earlier, upcoming, next, doneCount } = plan;
  const progress = todays.length ? doneCount / todays.length : 0;
  const countdowns = React.useMemo(() => upcomingCountdowns(data.countdowns, now), [data.countdowns, now]);
  const hero = countdowns[0];
  const rest = countdowns.slice(1);
  const date = new Date(now);
  const mint = paperStyle('mint', isDark, true);
  const sky = paperStyle('sky', isDark);
  const todayKey = dayKey(date);
  const studyMinutes = data.sessions
    .filter((session) => dayKey(new Date(session.endedAt)) === todayKey)
    .reduce((total, session) => total + session.minutes, 0);

  const openFocus = () => {
    if (timer.status === 'idle') {
      if (timer.kind === 'break') timer.selectPreset('pomodoro');
      if (next) timer.setLabel(next.title);
    }
    router.navigate('/focus');
  };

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
    <Screen fab={<Fab label="Add a study task or countdown" onPress={() => setSheet('new')} />}>
      <Header title="Study space" subtitle={fmtDate(date)} right={
        <IconButton icon="notifications-outline" label="Study reminders" size={48} onPress={() => setReminderOpen(true)} />
      } />

      <Card tone="mint" prominent style={{ overflow: 'hidden', padding: 18, gap: 10 }}>
        <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -56, top: -62, width: 180, height: 180, borderWidth: 20, borderRadius: 90, borderColor: mint.border }} />
        <Txt w="semibold" size={12} color={mint.accent} style={{ letterSpacing: 1.2 }}>
          {next ? 'NEXT STUDY TASK' : 'FOCUS BLOCK'}
        </Txt>
        <Txt w="bold" size={22} color={mint.ink}>{next?.title ?? 'Make time to study'}</Txt>
        <Txt size={13} color={mint.accent}>
          {next ? `${categoryMeta[next.category].label} · ${Date.parse(next.dueAt) <= now ? 'Due earlier' : fmtTime(new Date(next.dueAt))}` : 'Pick one topic and give it your full attention.'}
        </Txt>
        <PrimaryButton label={timer.status === 'idle' ? 'Open focus timer' : 'Back to focus timer'} icon="timer-outline" color={mint.action} onPress={openFocus} />
      </Card>

      <Card tone="sky" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 }}>
        <ProgressRing size={68} stroke={7} progress={progress} track={sky.border} colors={[sky.accent, paperStyle('lilac', isDark).accent]} gid="todayRing">
          <Txt w="bold" size={18}>{Math.round(progress * 100)}%</Txt>
        </ProgressRing>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w="semibold" size={15}>Today&apos;s progress</Txt>
          <Txt size={13} color={theme.sub}>{doneCount} of {todays.length} tasks done</Txt>
          <Txt size={13} color={theme.sub}>{studyMinutes} / {data.settings.dailyGoalMinutes} focus min</Txt>
        </View>
      </Card>

      <SectionTitle>Today&apos;s schedule</SectionTitle>
      {todays.length === 0 ? (
        <Card tone="lemon" style={{ gap: 12 }}>
          <Txt color={theme.sub} size={13}>Plan your first study block, revision session or exam prep task.</Txt>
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

      {hero ? (
        <>
          <SectionTitle>Exams & assignments</SectionTitle>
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

      {reminderOpen ? <Sheet visible title="Study reminders" onClose={() => setReminderOpen(false)}><ReminderPanel /></Sheet> : null}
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
