import { AppData } from './types';
import { dayKey, daysAgo, uid } from './time';

const at = (dayOffset: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

const pastDays = (offsets: number[]) => offsets.map((n) => dayKey(daysAgo(n)));

export function createSeed(): AppData {
  return {
    tasks: [
      { id: uid(), title: 'Revise Thermodynamics ch. 4', category: 'study', dueAt: at(0, 9), done: true, notificationId: null },
      { id: uid(), title: 'Brand moodboard for Lumen Café', category: 'design', dueAt: at(0, 11, 30), done: false, notificationId: null },
      { id: uid(), title: 'Organic Chem past paper (2023)', category: 'exam', dueAt: at(0, 15), done: false, notificationId: null },
      { id: uid(), title: 'Send logo v2 to client', category: 'design', dueAt: at(0, 18), done: false, notificationId: null },
      { id: uid(), title: 'Read Macroeconomics notes', category: 'study', dueAt: at(0, 20, 30), done: false, notificationId: null },
      { id: uid(), title: 'Flashcards: reaction mechanisms', category: 'exam', dueAt: at(1, 10), done: false, notificationId: null },
      { id: uid(), title: 'Poster layout for campus fest', category: 'design', dueAt: at(1, 16), done: false, notificationId: null },
    ],
    countdowns: [
      { id: uid(), title: 'Organic Chemistry Midterm', kind: 'exam', targetAt: at(6, 9), notificationId: null },
      { id: uid(), title: 'Lumen Café brand kit delivery', kind: 'deadline', targetAt: at(3, 17), notificationId: null },
      { id: uid(), title: 'Macroeconomics Final', kind: 'exam', targetAt: at(21, 10), notificationId: null },
    ],
    notes: [
      { id: uid(), kind: 'note', title: 'Client feedback', body: 'Bolder type, fewer gradients, keep the warm palette.', color: '#FDE68A', createdAt: at(0, 8) },
      { id: uid(), kind: 'note', title: 'Lecture idea', body: 'Entropy as "design clutter": systems drift toward disorder unless you spend energy organizing.', color: '#DDD6FE', createdAt: at(-1, 14) },
      { id: uid(), kind: 'link', title: 'Dribbble inspiration board', body: 'https://dribbble.com', color: '#BFDBFE', createdAt: at(-2, 10) },
      { id: uid(), kind: 'link', title: 'Coolors palette generator', body: 'https://coolors.co', color: '#BBF7D0', createdAt: at(-2, 11) },
      { id: uid(), kind: 'formula', title: 'Ideal gas law', body: 'PV = nRT', color: '#FBCFE8', createdAt: at(-3, 9) },
      { id: uid(), kind: 'formula', title: 'Kinetic energy', body: 'KE = ½ m v²', color: '#FED7AA', createdAt: at(-3, 9) },
      { id: uid(), kind: 'formula', title: 'Golden ratio for layouts', body: 'φ ≈ 1.618 → 16px body, 26px heading', color: '#FDE68A', createdAt: at(-4, 9) },
    ],
    habits: [
      { id: uid(), title: 'Revise 30m', icon: 'book', reminderTime: null, notificationId: null, completedDates: pastDays([1, 2, 3, 4, 6]) },
      { id: uid(), title: '2L Water', icon: 'water', reminderTime: null, notificationId: null, completedDates: pastDays([0, 1, 2, 4, 5]) },
      { id: uid(), title: 'No Reels', icon: 'phone-portrait', reminderTime: null, notificationId: null, completedDates: pastDays([1, 2, 5]) },
      { id: uid(), title: 'Sketch 15m', icon: 'brush', reminderTime: null, notificationId: null, completedDates: pastDays([0, 1, 2, 3, 4, 5, 6]) },
    ],
    sessions: [
      { id: uid(), label: 'Thermodynamics', minutes: 50, endedAt: at(0, 9, 50) },
      { id: uid(), label: 'Moodboard', minutes: 25, endedAt: at(-1, 17) },
      { id: uid(), label: 'Organic Chem', minutes: 75, endedAt: at(-1, 21) },
      { id: uid(), label: 'Macro notes', minutes: 50, endedAt: at(-2, 19) },
      { id: uid(), label: 'Logo sketches', minutes: 100, endedAt: at(-3, 15) },
      { id: uid(), label: 'Past paper', minutes: 50, endedAt: at(-4, 11) },
      { id: uid(), label: 'Flashcards', minutes: 25, endedAt: at(-5, 20) },
      { id: uid(), label: 'Deep work', minutes: 120, endedAt: at(-6, 13) },
    ],
    settings: { name: 'Alex', themeMode: 'system', dailyGoalMinutes: 120, scratchpad: 'a² + b² = c²\nσ = √(Σ(x − μ)² / N)\n' },
  };
}
