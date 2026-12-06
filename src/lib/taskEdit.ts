import type { Category, Task } from './types';

export type TaskInput = { title: string; category: Category; dueAt: Date; remind: boolean };
type TaskAlarm = {
  schedule: (input: TaskInput) => Promise<string | null>;
  cancel: (id: string) => Promise<void>;
};

export function moveTaskToDay(due: Date, dayOffset: number, now = new Date()) {
  const result = new Date(now);
  result.setDate(result.getDate() + dayOffset);
  result.setHours(due.getHours(), due.getMinutes(), 0, 0);
  return result;
}

export async function applyTaskEdit(current: Task, input: TaskInput, alarm: TaskAlarm) {
  const { title, category, dueAt: date, remind } = input;
  const dueAt = date.toISOString();
  const wantsAlarm = !current.done && remind;
  const oldId = current.notificationId;
  const sameAlarm = wantsAlarm && oldId &&
    current.title === title && current.category === category && current.dueAt === dueAt;

  let notificationId: string | null = null;
  if (sameAlarm) {
    notificationId = oldId;
  } else {
    // Cancel the obsolete alert first so an edited task never keeps the old reminder.
    if (oldId) await alarm.cancel(oldId);
    if (wantsAlarm) notificationId = await alarm.schedule(input);
  }

  return {
    task: { ...current, title, category, dueAt, notificationId },
    alarmFailed: wantsAlarm && !notificationId,
  };
}
