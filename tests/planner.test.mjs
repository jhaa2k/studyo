import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTodayPlan, upcomingCountdowns } from '../src/lib/planner.ts';
import { applyTaskEdit, moveTaskToDay } from '../src/lib/taskEdit.ts';
import { createSeed } from '../src/lib/seed.ts';
import { paper, paperStyle, stablePaper } from '../src/theme/pastels.ts';

const date = (day, hour = 0, min = 0) => new Date(2026, 5, day, hour, min);
const task = (id, date, done = false) => ({
  id, dueAt: date.toISOString(), done, title: id, category: 'study', notificationId: null,
});
const ids = (tasks) => tasks.map(({ id }) => id);

test('unfinished tasks from prior days stay visible, without counting toward today', () => {
  const input = [
    task('tomorrow', date(15)), task('tonight', date(14, 23, 59)),
    task('earlier', date(13, 10)), task('old done', date(12, 10), true),
    task('today done', date(14), true), task('late today', date(14, 8)),
  ];
  const result = buildTodayPlan(input, +date(14, 12));
  assert.deepEqual(ids(result.earlier), ['earlier']);
  assert.deepEqual(ids(result.today), ['today done', 'late today', 'tonight']);
  assert.deepEqual(ids(result.upcoming), ['tomorrow']);
  assert.equal(result.doneCount, 1);
  assert.equal(result.next.id, 'late today');
  assert.equal(input[0].id, 'tomorrow');
});

test('all future unfinished tasks stay available beyond the compact preview', () => {
  const tasks = [16, 18, 15, 20, 17].map((day) => task(String(day), date(day)));
  tasks.push(task('future done', date(19), true));
  const result = buildTodayPlan(tasks, +date(14, 12));
  assert.deepEqual(ids(result.upcoming), ['15', '16', '17', '18', '20']);
  assert.equal(result.next, undefined);
});

test('the local midnight boundary moves unfinished tasks into earlier plans', () => {
  const tasks = [task('before midnight', date(14, 23, 59)), task('midnight', date(15))];
  const result = buildTodayPlan(tasks, +date(15));
  assert.deepEqual(ids(result.earlier), ['before midnight']);
  assert.equal(result.next.id, 'midnight');
});

test('next task skips completed rows and malformed saved dates', () => {
  const invalid = { ...task('invalid', date(14)), dueAt: 'invalid' };
  const complete = task('complete', date(14, 7), true);
  const next = task('study', date(14, 16));
  assert.equal(buildTodayPlan([invalid, complete, next], +date(14, 12)).next.id, 'study');
  assert.equal(buildTodayPlan([invalid, complete], +date(14, 12)).next, undefined);
});

test('an expired exam cannot crowd out the next active deadline', () => {
  const now = +date(14, 12);
  const items = [
    { id: 'later', targetAt: date(15).toISOString() },
    { id: 'expired', targetAt: date(14, 11, 50).toISOString() },
    { id: 'next', targetAt: date(14, 12, 1).toISOString() },
    { id: 'now', targetAt: date(14, 12).toISOString() },
  ];
  assert.deepEqual(ids(upcomingCountdowns(items, now)), ['next', 'later', 'expired', 'now']);
});

test('today uses local calendar boundaries even on daylight-saving transition dates', () => {
  const now = new Date(2026, 10, 1, 12);
  const endOfDay = new Date(2026, 10, 1, 23, 59);
  const midnight = new Date(2026, 10, 2);
  const result = buildTodayPlan([task('last minute', endOfDay), task('midnight', midnight)], +now);
  assert.deepEqual(ids(result.today), ['last minute']);
  assert.deepEqual(ids(result.upcoming), ['midnight']);
});

const editable = () => ({ ...task('study block', date(14, 9)), notificationId: 'old-alarm' });
const inputFor = (value) => ({
  title: value.title, category: value.category, dueAt: new Date(value.dueAt), remind: true,
});
const recordAlarm = (newId = 'new-alarm') => {
  const calls = [];
  return {
    calls,
    schedule: async (input) => { calls.push(['schedule', input.title, +input.dueAt]); return newId; },
    cancel: async (id) => { calls.push(['cancel', id]); },
  };
};

test('editing a task preserves its ID and replaces its obsolete alarm', async () => {
  const original = editable();
  const alarm = recordAlarm();
  const dueAt = date(15, 11, 35);
  const change = await applyTaskEdit(original, {
    ...inputFor(original), title: 'Revised', category: 'design', dueAt,
  }, alarm);
  assert.deepEqual(alarm.calls, [['cancel', 'old-alarm'], ['schedule', 'Revised', +dueAt]]);
  assert.deepEqual(change, {
    task: { ...original, title: 'Revised', category: 'design', dueAt: dueAt.toISOString(), notificationId: 'new-alarm' },
    alarmFailed: false,
  });
  assert.equal(original.title, 'study block');
});

test('an unchanged active alarm is not scheduled twice', async () => {
  const original = editable();
  const alarm = recordAlarm();
  const change = await applyTaskEdit(original, inputFor(original), alarm);
  assert.deepEqual(change, { task: original, alarmFailed: false });
  assert.deepEqual(alarm.calls, []);
});

test('a failed replacement still saves the edits and reports the missing alarm', async () => {
  const original = editable();
  const alarm = recordAlarm(null);
  const change = await applyTaskEdit(original, { ...inputFor(original), title: 'No stale alarm' }, alarm);
  assert.equal(change.task.title, 'No stale alarm');
  assert.equal(change.task.notificationId, null);
  assert.equal(change.alarmFailed, true);
  assert.deepEqual(alarm.calls.map(([action]) => action), ['cancel', 'schedule']);
});

test('editing a completed task or turning off its alarm cannot schedule a new one', async () => {
  for (const done of [true, false]) {
    const original = { ...editable(), done };
    const alarm = recordAlarm();
    const change = await applyTaskEdit(original, { ...inputFor(original), remind: done }, alarm);
    assert.equal(change.task.done, done);
    assert.equal(change.task.notificationId, null);
    assert.equal(change.alarmFailed, false);
    assert.deepEqual(alarm.calls, [['cancel', 'old-alarm']]);
  }
});

test('rescheduling to tomorrow preserves local time across a month boundary', () => {
  const due = new Date(2026, 0, 18, 16, 42);
  const now = new Date(2026, 0, 31, 23, 39);
  assert.equal(+moveTaskToDay(due, 1, now), +new Date(2026, 1, 1, 16, 42));
  assert.equal(+moveTaskToDay(due, 0, now), +new Date(2026, 0, 31, 16, 42));
  assert.equal(due.getDate(), 18);
});

test('fresh study space has no fake tasks, grades, or study time', () => {
  const starter = createSeed();
  assert.deepEqual(starter.tasks, []);
  assert.deepEqual(starter.countdowns, []);
  assert.deepEqual(starter.sessions, []);
  assert.deepEqual(starter.notes, []);
  assert.equal(starter.settings.dailyGoalMinutes, 60);
});

function contrast(a, b) {
  const luminance = (hex) => [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
  const first = luminance(a), second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test('pastel text, accents and action labels keep readable contrast in both themes', () => {
  for (const name of Object.keys(paper)) {
    for (const dark of [true, false]) {
      for (const prominent of [true, false]) {
        const p = paperStyle(name, dark, prominent);
        for (const [a, b] of [[p.ink, p.surface], [p.accent, p.surface], [p.actionText, p.action],
          [dark ? '#AFC5BA' : '#466154', p.surface]]) {
          assert.ok(contrast(a, b) >= 4.5, `${name} contrast ${a} on ${b}: ${contrast(a,b)}`);
        }
      }
    }
  }
});

test('habit colors are stable across renders and use the Notes palette', () => {
  assert.equal(stablePaper('revision-12'), stablePaper('revision-12'));
  const selected = Array.from({length: 12}, (_, i) => stablePaper(`revision-${i}`));
  assert.ok(new Set(selected).size >= 4);
  assert.ok(selected.every((tone) => tone in paper));
});
