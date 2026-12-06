export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fmtTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const fmtDate = (d: Date) =>
  d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

export const fmtDateTime = (d: Date) => `${fmtDate(d)} · ${fmtTime(d)}`;

export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};

export const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const parseHM = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return { h: h || 0, m: m || 0 };
};

export const dateFromHM = (s: string) => {
  const { h, m } = parseHM(s);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};

export const fmtHM = (s: string) => fmtTime(dateFromHM(s));

export const countdownParts = (target: number, now: number) => {
  const diff = target - now;
  if (diff <= 0) return { done: true, days: 0, hours: 0, minutes: 0 };
  const minutes = Math.floor(diff / 60000);
  return {
    done: false,
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    minutes: minutes % 60,
  };
};

export const greeting = (d: Date = new Date()) => {
  const h = d.getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

export const calcStreak = (dates: string[]) => {
  const set = new Set(dates);
  const cursor = new Date();
  if (!set.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(cursor))) {
    n++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
};

export const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};
