import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY_MS,
  MIN_RETRY_MS,
  applyAnswer,
  isDue,
  newProgress,
  startOfDay,
  wordStatus,
} from '../src/srs.js';

const base = new Date(2026, 11, 16, 10, 0, 0).getTime();

test('我认识：间隔按 1→3→7→16→35 天推进，之后按 ease 累乘', () => {
  let p = newProgress();
  assert.equal(wordStatus(p), 'new');
  const expected = [1, 3, 7, 16, 35];
  for (let i = 0; i < expected.length; i++) {
    p = applyAnswer(p, 'know', base + i * DAY_MS);
    assert.equal(p.interval, expected[i], `第 ${i + 1} 次间隔`);
    assert.equal(p.reps, i + 1);
    assert.equal(p.due, startOfDay(base + i * DAY_MS) + expected[i] * DAY_MS);
  }
  assert.equal(wordStatus(p), 'mastered');
  p = applyAnswer(p, 'know', base + 5 * DAY_MS);
  assert.equal(p.interval, Math.round(35 * 2.5));
  assert.equal(isDue(p, p.due - 1), false);
  assert.equal(isDue(p, p.due), true);
});

test('不认识：间隔清零、10 分钟后重试、ease 下调并夹在 1.3', () => {
  let p = applyAnswer(newProgress(), 'know', base);
  p = applyAnswer(p, 'unknown', base + DAY_MS);
  assert.equal(p.interval, 0);
  assert.equal(p.reps, 0);
  assert.equal(p.lapses, 1);
  assert.equal(p.due, base + DAY_MS + MIN_RETRY_MS);
  assert.equal(p.ease, 2.3);
  // 连续答错，ease 不会低于 1.3
  let q = { ...newProgress(), ease: 1.4, answered: 2 };
  q = applyAnswer(q, 'unknown', base);
  assert.equal(q.ease, 1.3);
  assert.equal(wordStatus(q), 'learning');
});

test('太简单：不毕业、仍安排复习，但间隔比“我认识”更长', () => {
  const easy = applyAnswer(newProgress(), 'easy', base);
  const know = applyAnswer(newProgress(), 'know', base);
  assert.equal(easy.graduated, false);
  assert.equal(easy.interval, 3); // 新词“我认识”只排 1 天，太简单直接跳到 3 天
  assert.ok(easy.interval > know.interval);
  assert.equal(easy.easy, true, '标记为太简单时记录 easy 标记');
  assert.equal(easy.due, startOfDay(base) + 3 * DAY_MS);
  assert.equal(wordStatus(easy), 'learning');
  assert.equal(isDue(easy, base + 3 * DAY_MS), true);
  // 连续标记太简单：间隔继续跳档 3 → 7 天，永远不会毕业消失
  const later = applyAnswer(easy, 'easy', base + 3 * DAY_MS);
  assert.equal(later.graduated, false);
  assert.equal(later.interval, 7);
  assert.equal(later.due, startOfDay(base + 3 * DAY_MS) + 7 * DAY_MS);
});

test('太简单标记：我认识保留标记，答不认识后取消标记', () => {
  const easy = applyAnswer(newProgress(), 'easy', base);
  assert.equal(easy.easy, true);
  const know = applyAnswer(easy, 'know', base + DAY_MS);
  assert.equal(know.easy, true);
  const unknown = applyAnswer(easy, 'unknown', base + DAY_MS);
  assert.equal(unknown.easy, false);
});

test('重试认识后从 1 天重新开始并计入已掌握判定', () => {
  let p = applyAnswer(newProgress(), 'unknown', base);
  assert.equal(p.due, base + MIN_RETRY_MS);
  p = applyAnswer(p, 'know', base + MIN_RETRY_MS);
  assert.equal(p.interval, 1);
  assert.equal(p.due, startOfDay(base + MIN_RETRY_MS) + DAY_MS);
  assert.equal(wordStatus(p), 'learning');
});

test('不修改入参', () => {
  const p0 = newProgress();
  const snapshot = JSON.stringify(p0);
  applyAnswer(p0, 'know', base);
  assert.equal(JSON.stringify(p0), snapshot);
});
