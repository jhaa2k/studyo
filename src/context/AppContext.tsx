import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppData, Habit, IconName, Note, Settings, Task, Countdown, FocusSession } from '../lib/types';
import { applyTaskEdit, type TaskInput } from '../lib/taskEdit';
import { createSeed } from '../lib/seed';
import { dayKey, fmtHM, fmtTime, parseHM, uid } from '../lib/time';
import { cancelNotification, scheduleAt, scheduleDaily } from '../lib/notifications';
import { categoryMeta, palette, Theme } from '../theme/theme';

const KEY = 'studyo:data:v1';
const scheduleTaskAlarm = ({ title, category, dueAt }: TaskInput) =>
  scheduleAt(`${categoryMeta[category].label} • ${title}`, `Scheduled for ${fmtTime(dueAt)}`, dueAt, 'reminders');

interface Ctx {
  data: AppData;
  ready: boolean;
  theme: Theme;
  isDark: boolean;
  addTask: (input: TaskInput) => Promise<boolean>;
  editTask: (id: string, input: TaskInput) => Promise<'saved' | 'without-alarm' | 'unavailable'>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addCountdown: (i: { title: string; kind: 'exam' | 'deadline'; targetAt: Date; remind: boolean }) => Promise<boolean>;
  deleteCountdown: (id: string) => Promise<void>;
  addNote: (n: Omit<Note, 'id' | 'createdAt'>) => void;
  deleteNote: (id: string) => void;
  toggleHabit: (id: string) => void;
  addHabit: (title: string, icon: IconName) => void;
  deleteHabit: (id: string) => Promise<void>;
  setHabitReminder: (id: string, time: string | null) => Promise<boolean>;
  logSession: (label: string, minutes: number) => void;
  updateSettings: (patch: Partial<Settings>) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [data, setData] = useState<AppData>(() => createSeed());
  const [ready, setReady] = useState(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  const taskChanges = useRef(new Set<string>());

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AppData;
          const seed = createSeed();
          setData({ ...seed, ...parsed, settings: { ...seed.settings, ...parsed.settings } });
        }
      } catch {
        // fall back to seed data
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [data, ready]);

  const isDark = data.settings.themeMode === 'system' ? scheme !== 'light' : data.settings.themeMode === 'dark';
  const theme = isDark ? palette.dark : palette.light;

  const addTask: Ctx['addTask'] = useCallback(async ({ title, category, dueAt, remind }) => {
    let notificationId: string | null = null;
    if (remind) {
      notificationId = await scheduleTaskAlarm({ title, category, dueAt, remind });
    }
    const task: Task = { id: uid(), title, category, dueAt: dueAt.toISOString(), done: false, notificationId };
    setData((p) => ({ ...p, tasks: [...p.tasks, task] }));
    return !remind || !!notificationId;
  }, []);

  const changeTask = useCallback(async <T,>(id: string, change: (task: Task) => Promise<{ task: Task | null; result: T }>) => {
    const current = dataRef.current.tasks.find((task) => task.id === id);
    if (!current || taskChanges.current.has(id)) return null;
    taskChanges.current.add(id);
    try {
      const { task, result } = await change(current);
      setData((p) => ({
        ...p,
        tasks: task ? p.tasks.map((x) => x.id === id ? task : x) : p.tasks.filter((x) => x.id !== id),
      }));
      return result;
    } finally {
      taskChanges.current.delete(id);
    }
  }, []);

  const editTask: Ctx['editTask'] = useCallback(async (id, input) => {
    const result = await changeTask(id, async (current) => {
      const { task, alarmFailed } = await applyTaskEdit(current, input, {
        schedule: scheduleTaskAlarm, cancel: cancelNotification,
      });
      return { task, result: alarmFailed ? 'without-alarm' as const : 'saved' as const };
    });
    return result ?? 'unavailable';
  }, [changeTask]);

  const toggleTask: Ctx['toggleTask'] = useCallback(async (id) => {
    await changeTask(id, async (task) => {
      await cancelNotification(task.notificationId);
      return { task: { ...task, done: !task.done, notificationId: null }, result: true };
    });
  }, [changeTask]);

  const deleteTask: Ctx['deleteTask'] = useCallback(async (id) => {
    await changeTask(id, async (task) => {
      await cancelNotification(task.notificationId);
      return { task: null, result: true };
    });
  }, [changeTask]);

  const addCountdown: Ctx['addCountdown'] = useCallback(async ({ title, kind, targetAt, remind }) => {
    let notificationId: string | null = null;
    if (remind) {
      notificationId = await scheduleAt(
        kind === 'exam' ? `Exam in 1 hour • ${title}` : `Deadline in 1 hour • ${title}`,
        `Due at ${fmtTime(targetAt)}`,
        new Date(targetAt.getTime() - 3600000),
        'reminders'
      );
    }
    const c: Countdown = { id: uid(), title, kind, targetAt: targetAt.toISOString(), notificationId };
    setData((p) => ({ ...p, countdowns: [...p.countdowns, c] }));
    return !remind || !!notificationId;
  }, []);

  const deleteCountdown: Ctx['deleteCountdown'] = useCallback(async (id) => {
    const c = dataRef.current.countdowns.find((x) => x.id === id);
    await cancelNotification(c?.notificationId);
    setData((p) => ({ ...p, countdowns: p.countdowns.filter((x) => x.id !== id) }));
  }, []);

  const addNote: Ctx['addNote'] = useCallback((n) => {
    const note: Note = { ...n, id: uid(), createdAt: new Date().toISOString() };
    setData((p) => ({ ...p, notes: [note, ...p.notes] }));
  }, []);

  const deleteNote: Ctx['deleteNote'] = useCallback((id) => {
    setData((p) => ({ ...p, notes: p.notes.filter((x) => x.id !== id) }));
  }, []);

  const toggleHabit: Ctx['toggleHabit'] = useCallback((id) => {
    const today = dayKey();
    setData((p) => ({
      ...p,
      habits: p.habits.map((h) => {
        if (h.id !== id) return h;
        const has = h.completedDates.includes(today);
        return { ...h, completedDates: has ? h.completedDates.filter((d) => d !== today) : [...h.completedDates, today] };
      }),
    }));
  }, []);

  const addHabit: Ctx['addHabit'] = useCallback((title, icon) => {
    const h: Habit = { id: uid(), title, icon, reminderTime: null, notificationId: null, completedDates: [] };
    setData((p) => ({ ...p, habits: [...p.habits, h] }));
  }, []);

  const deleteHabit: Ctx['deleteHabit'] = useCallback(async (id) => {
    const h = dataRef.current.habits.find((x) => x.id === id);
    await cancelNotification(h?.notificationId);
    setData((p) => ({ ...p, habits: p.habits.filter((x) => x.id !== id) }));
  }, []);

  const setHabitReminder: Ctx['setHabitReminder'] = useCallback(async (id, time) => {
    const h = dataRef.current.habits.find((x) => x.id === id);
    if (!h) return false;
    await cancelNotification(h.notificationId);
    let notificationId: string | null = null;
    if (time) {
      const { h: hour, m: minute } = parseHM(time);
      notificationId = await scheduleDaily(`Habit nudge • ${h.title}`, `Time for "${h.title}". Keep the streak alive 🔥`, hour, minute);
    }
    const ok = !time || !!notificationId;
    setData((p) => ({
      ...p,
      habits: p.habits.map((x) => (x.id === id ? { ...x, reminderTime: ok ? time : null, notificationId } : x)),
    }));
    return ok;
  }, []);

  const logSession: Ctx['logSession'] = useCallback((label, minutes) => {
    const s: FocusSession = { id: uid(), label, minutes, endedAt: new Date().toISOString() };
    setData((p) => ({ ...p, sessions: [...p.sessions, s] }));
  }, []);

  const updateSettings: Ctx['updateSettings'] = useCallback((patch) => {
    setData((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      data, ready, theme, isDark,
      addTask, editTask, toggleTask, deleteTask, addCountdown, deleteCountdown,
      addNote, deleteNote, toggleHabit, addHabit, deleteHabit, setHabitReminder,
      logSession, updateSettings,
    }),
    [data, ready, theme, isDark, addTask, editTask, toggleTask, deleteTask, addCountdown, deleteCountdown,
      addNote, deleteNote, toggleHabit, addHabit, deleteHabit, setHabitReminder, logSession, updateSettings]
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export { fmtHM };
