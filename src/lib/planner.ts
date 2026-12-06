import type { Countdown, Task } from './types';

export function buildTodayPlan(tasks: readonly Task[], now: number) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const tomorrow = new Date(start);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const today: Task[] = [];
  const earlier: Task[] = [];
  const upcoming: Task[] = [];
  let next: Task | undefined;
  let doneCount = 0;
  const sorted = tasks
    .map((task) => ({ task, due: Date.parse(task.dueAt) }))
    .filter(({ due }) => Number.isFinite(due))
    .sort((a, b) => a.due - b.due);

  for (const { task, due } of sorted) {
    if (due < start.getTime()) {
      if (!task.done) earlier.push(task);
    } else if (due < tomorrow.getTime()) {
      today.push(task);
      if (task.done) doneCount++;
      else next ??= task;
    } else if (!task.done) {
      upcoming.push(task);
    }
  }

  return { today, earlier, upcoming, next, doneCount };
}

export function upcomingCountdowns(countdowns: readonly Countdown[], now: number) {
  return countdowns
    .map((item) => ({ item, target: Date.parse(item.targetAt) }))
    .filter(({ target }) => target > now - 3600000)
    .sort((a, b) => Number(a.target <= now) - Number(b.target <= now) || a.target - b.target)
    .map(({ item }) => item);
}
