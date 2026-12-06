import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTodayPlan, upcomingCountdowns } from '../src/lib/planner.ts';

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
