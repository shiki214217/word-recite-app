import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReminderTimes,
  parseReminderTime,
  REMINDER_WINDOW_DAYS,
  REMINDER_BASE_ID,
  REMINDER_CHANNEL_ID,
} from '../src/native.js';

test('parseReminderTime 解析合法时间并回退非法值', () => {
  assert.deepEqual(parseReminderTime('08:05'), { hour: 8, minute: 5 });
  assert.deepEqual(parseReminderTime('23:59'), { hour: 23, minute: 59 });
  assert.deepEqual(parseReminderTime(''), { hour: 20, minute: 0 });
  assert.deepEqual(parseReminderTime('bad'), { hour: 20, minute: 0 });
  assert.deepEqual(parseReminderTime('25:99'), { hour: 23, minute: 59 });
});

test('buildReminderTimes 从下一个未来时刻开始生成连续每日提醒', () => {
  // 今天 21:00，提醒 08:30：第一条应该是明天 08:30
  const now = new Date(2026, 0, 10, 21, 0, 0).getTime();
  const times = buildReminderTimes(8, 30, 3, now);
  assert.equal(times.length, 3);
  assert.deepEqual(
    times.map((d) => [d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()]),
    [
      [1, 11, 8, 30, 0],
      [1, 12, 8, 30, 0],
      [1, 13, 8, 30, 0],
    ],
  );
});

test('buildReminderTimes 今天还没到点则从今天开始', () => {
  const now = new Date(2026, 4, 1, 6, 0, 0).getTime();
  const times = buildReminderTimes(7, 45, 2, now);
  assert.equal(times.length, 2);
  assert.equal(times[0].getDate(), 1);
  assert.equal(times[0].getHours(), 7);
  assert.equal(times[0].getMinutes(), 45);
  assert.equal(times[1].getDate(), 2);
});

test('提醒窗口与 id 范围保持匹配', () => {
  assert.equal(REMINDER_WINDOW_DAYS, 60);
  assert.equal(REMINDER_BASE_ID + REMINDER_WINDOW_DAYS - 1, 9159);
  assert.ok(REMINDER_CHANNEL_ID && REMINDER_CHANNEL_ID !== 'default');
});
