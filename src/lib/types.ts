import { Ionicons } from '@expo/vector-icons';

export type IconName = keyof typeof Ionicons.glyphMap;
export type Category = 'study' | 'revision' | 'exam' | 'design';
export type NoteKind = 'note' | 'link' | 'formula';
export type ThemeMode = 'system' | 'light' | 'dark';

export interface Task {
  id: string;
  title: string;
  category: Category;
  dueAt: string;
  done: boolean;
  notificationId: string | null;
}
export interface Countdown {
  id: string;
  title: string;
  kind: 'exam' | 'deadline';
  targetAt: string;
  notificationId: string | null;
}
export interface Note {
  id: string;
  title: string;
  body: string;
  color: string;
  kind: NoteKind;
  createdAt: string;
}
export interface Habit {
  id: string;
  title: string;
  icon: IconName;
  reminderTime: string | null;
  notificationId: string | null;
  completedDates: string[];
}
export interface FocusSession {
  id: string;
  label: string;
  minutes: number;
  endedAt: string;
}
export interface Settings {
  name: string;
  themeMode: ThemeMode;
  dailyGoalMinutes: number;
  scratchpad: string;
}
export interface AppData {
  tasks: Task[];
  countdowns: Countdown[];
  notes: Note[];
  habits: Habit[];
  sessions: FocusSession[];
  settings: Settings;
}
