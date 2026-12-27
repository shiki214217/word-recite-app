import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS, MIN_RETRY_MS, startOfDay } from '../src/srs.js';
import {
  continueStudy, nextStudyGroup, recallStats,
  advanceStudyDay,
  advanceReviews,
  answerCard, undoAnswer,
  deckStatusCounts,
  dropPendingRetries,
  ensureToday,
  forecast7,
  groupComplete,
  groupSizeOf,
  nextRetryAt,
  pickNextItem,
  rebuildQueue,
  restartAllProgress,
  restartDeckProgress,
  restartToday,
  resetToday,
  shuffleWithSeed,
  startExtraRound,
} from '../src/queue.js';
import { normalizeState, addWord, createDeck, createDefaultState } from '../src/store.js';

const base = new Date(2026, 11, 16, 10, 0, 0).getTime();

function makeState({ dailyNew = 20, dailyReview = 80, words = 5 } = {}) {
  const state = createDefaultState();
  state.settings.onboarded = true;
  state.settings.dailyNew = dailyNew;
  state.settings.dailyReview = dailyReview;
  const deck = createDeck(state, '测试词库');
  for (let i = 0; i < words; i++) {
    addWord(state, deck.id, { word: `word${i}`, meaning: `释义${i}` });
  }
  ensureToday(state, base);
  rebuildQueue(state, base);
  return state;
}

const wordIdOf = (state, name) => state.words.find((w) => w.word === name).id;
const itemWord = (state, item) => state.words.find((w) => w.id === item.wordId);

test('今日队列：新词按当天固定随机序抽取，受每日新词数与复习数限制', () => {
  const state = makeState({ dailyNew: 2, dailyReview: 3, words: 5 });
  const t = state.today;
  assert.equal(t.queue.length, 2);
  assert.deepEqual(t.queue.map((it) => it.type), ['new', 'new']);
  const names = t.queue.map((it) => itemWord(state, it).word);
  assert.equal(new Set(names).size, 2, '抽出的新词不重复');
  assert.ok(names.every((n) => /^word[0-4]$/.test(n)), '只从词库中未学过的词里抽');
  assert.equal(t.totalNew, 2);
  assert.equal(t.totalReview, 0);
  // 同一天重建队列，顺序保持稳定
  rebuildQueue(state, base);
  assert.deepEqual(state.today.queue.map((it) => itemWord(state, it).word), names);
});

test('随机洗牌：同一随机种子顺序稳定，是原列表的排列，不总等于加入顺序', () => {
  const list = Array.from({ length: 12 }, (_, i) => `w${i}`);
  const a = shuffleWithSeed(list, 'seed-a');
  assert.deepEqual(a, shuffleWithSeed(list, 'seed-a'));
  assert.deepEqual(a.slice().sort(), list.slice().sort());
  assert.ok(a.some((x, i) => x !== list[i]), '洗牌应打乱至少一个位置');
  const orders = Array.from({ length: 7 }, (_, d) => shuffleWithSeed(list, `2026-12-1${d}|deck|new`));
  assert.ok(orders.some((o) => o.some((x, i) => x !== list[i]) && o !== orders[0]));
});

test('我认识：计入今日新词，进度推进，下一天到期', () => {
  const state = makeState({ dailyNew: 2, words: 5 });
  let item = pickNextItem(state.today, base);
  const firstQid = item.qid;
  assert.match(itemWord(state, item).word, /^word[0-4]$/);
  const res = answerCard(state, item.qid, 'know', base);
  assert.equal(res.ok, true);
  assert.equal(state.today.doneNew, 1);
  assert.equal(state.today.totalNew, 2);
  const p = state.progress[item.wordId];
  assert.equal(p.interval, 1);
  assert.equal(p.due, startOfDay(base) + DAY_MS);
  assert.equal(state.stats.totalAnswered, 1);
  assert.equal(state.stats.streakDays, 1);
  // 下一张是同批抽出的另一个新词
  item = pickNextItem(state.today, base);
  assert.ok(item);
  assert.notEqual(item.qid, firstQid);
});

test('修改每日数量后重排：已学进度保留、只补差额', () => {
  const state = makeState({ dailyNew: 2, words: 5 });
  const first = pickNextItem(state.today, base);
  answerCard(state, first.qid, 'know', base); // word0 done
  const firstWordId = first.wordId;
  state.settings.dailyNew = 4;
  rebuildQueue(state, base);
  const t = state.today;
  assert.equal(t.doneNew, 1);
  assert.equal(t.totalNew, 4);
  const remaining = t.queue.filter((it) => !it.done);
  assert.equal(remaining.length, 3);
  assert.ok(remaining.every((it) => it.type === 'new'));
  const names = remaining.map((it) => itemWord(state, it).word);
  assert.equal(new Set(names).size, 3, '补进来的新词不重复');
  assert.ok(names.every((n) => n !== itemWord(state, first).word), '已学词不再出现');
  assert.ok(remaining.every((it) => it.wordId !== firstWordId));
  // 调小到 1（已学 1）：不再补新词
  state.settings.dailyNew = 1;
  rebuildQueue(state, base);
  assert.equal(state.today.totalNew, 1);
  assert.equal(state.today.queue.filter((it) => !it.done).length, 0);
  // 设为 0
  state.settings.dailyNew = 0;
  rebuildQueue(state, base);
  assert.equal(state.today.queue.length, 0);
});

test('不限模式：待办新词数为 0 时完成判定依赖不限标记（不出现死循环）', () => {
  const state = makeState({ dailyNew: 3, words: 3 });
  state.settings.dailyNewUnlimited = true;
  state.settings.dailyNew = 0;
  rebuildQueue(state, base);
  assert.equal(state.today.queue.length, 3);
  assert.equal(state.today.totalNew, 3);
});

test('第二天重排：已学词作为复习出现，新词继续', () => {
  const state = makeState({ dailyNew: 1, words: 3 });
  const it = pickNextItem(state.today, base);
  const firstWord = itemWord(state, it).word;
  answerCard(state, it.qid, 'know', base);
  const nextDay = base + DAY_MS;
  ensureToday(state, nextDay);
  rebuildQueue(state, nextDay);
  const t = state.today;
  assert.equal(t.date, new Date(nextDay).getFullYear() + '-12-17');
  assert.deepEqual(t.queue.map((q) => q.type), ['review', 'new']);
  assert.equal(itemWord(state, t.queue[0]).word, firstWord, '已学词作为复习出现');
  assert.notEqual(itemWord(state, t.queue[1]).word, firstWord, '新词是其他没学过的词');
  assert.equal(t.totalReview, 1);
  assert.equal(t.totalNew, 1);
});

test('复习优先于新词，到期复习限量生效', () => {
  const state = makeState({ dailyNew: 1, dailyReview: 2, words: 6 });
  const w = (n) => wordIdOf(state, n);
  // 手工构造到期复习：word0 最早，word1 次之，word2 今天刚学（未到期），word3 已毕业
  const today = startOfDay(base);
  state.progress[w('word0')] = { ...state.progress[w('word0')], answered: 5, reps: 1, interval: 1, ease: 2.5, due: today - DAY_MS, lastReviewAt: today - 5 * DAY_MS, graduated: false };
  state.progress[w('word1')] = { ...state.progress[w('word1')], answered: 5, reps: 1, interval: 1, ease: 2.5, due: today - DAY_MS + 3600000, lastReviewAt: today - 3 * DAY_MS, graduated: false };
  state.progress[w('word2')] = { ...state.progress[w('word2')], answered: 5, reps: 1, interval: 1, ease: 2.5, due: today + DAY_MS, lastReviewAt: today - 2 * DAY_MS, graduated: false };
  state.progress[w('word3')] = { ...state.progress[w('word3')], answered: 5, reps: 1, interval: 35, ease: 2.5, due: null, lastReviewAt: today - 4 * DAY_MS, graduated: true };
  rebuildQueue(state, base);
  const t = state.today;
  assert.equal(t.totalReview, 2);
  assert.equal(t.totalNew, 1);
  assert.deepEqual(t.queue.map((q) => q.type), ['review', 'review', 'new']);
  const reviewNames = t.queue.filter((q) => q.type === 'review').map((q) => itemWord(state, q).word);
  assert.deepEqual(reviewNames.slice().sort(), ['word0', 'word1']);
  assert.ok(['word4', 'word5'].includes(itemWord(state, t.queue[2]).word));
});

test('复习排序：最近学/复习的占多数名额，最早学过的保底出现', () => {
  const state = makeState({ dailyNew: 0, dailyReview: 4, words: 6 });
  const w = (n) => wordIdOf(state, n);
  const today = startOfDay(base);
  // 6 个词全部到期；lastReviewAt 越接近今天表示最近学/复习过
  const gaps = [30, 20, 1, 2, 3, 4];
  gaps.forEach((d, i) => {
    state.progress[w(`word${i}`)] = {
      ...state.progress[w(`word${i}`)],
      answered: 5,
      reps: 1,
      interval: 1,
      ease: 2.5,
      due: today, // 保证全部到期，排队先后只由最近程度决定
      lastReviewAt: today - d * DAY_MS,
      graduated: false,
    };
  });
  rebuildQueue(state, base);
  const t = state.today;
  const names = t.queue.map((q) => itemWord(state, q).word);
  assert.equal(names.length, 4);
  // 4 个名额：3 个最近 + 1 个保底最早（word0 离今天最远）
  assert.ok(names.includes('word0'), '最开始学习的单词必须出现');
  // 最近学过的 word2/3/4（1~3 天前）应排在前面并占多数
  assert.deepEqual(names.slice(0, 3).sort(), ['word2', 'word3', 'word4']);
  assert.equal(names[3], 'word0');
  // 不限复习：全部出现，按 lastReviewAt 离今天由近到远排
  state.settings.dailyReviewUnlimited = true;
  rebuildQueue(state, base);
  const all = state.today.queue.map((q) => itemWord(state, q).word);
  assert.deepEqual(all.slice(0, 4), ['word2', 'word3', 'word4', 'word5']);
  // 只有 1 个名额时给最早学过的词
  state.settings.dailyReviewUnlimited = false;
  state.settings.dailyReview = 1;
  rebuildQueue(state, base);
  assert.deepEqual(state.today.queue.map((q) => itemWord(state, q).word), ['word0']);
});

test('不认识：计入一次，排到本组后面继续学直到认识，重试不重复计数', () => {
  const state = makeState({ dailyNew: 2, words: 2 });
  const t0 = pickNextItem(state.today, base);
  const res = answerCard(state, t0.qid, 'unknown', base);
  assert.equal(res.ok, true);
  assert.equal(state.today.doneNew, 1);
  assert.equal(state.today.totalNew, 2);
  const p = state.progress[t0.wordId];
  assert.equal(p.interval, 0);
  assert.equal(p.due, base + MIN_RETRY_MS);
  assert.equal(state.stats.totalAnswered, 1);
  const retry = state.today.queue.find((it) => it.retry && !it.done);
  assert.ok(retry);
  assert.equal(retry.wordId, t0.wordId);
  assert.equal(retry.counted, false);
  assert.equal(retry.dueAt, null);
  assert.equal(nextRetryAt(state.today), null);

  // 先继续同组后面的新词
  const t1 = pickNextItem(state.today, base + 1000);
  assert.ok(t1 && t1.qid !== t0.qid);
  answerCard(state, t1.qid, 'know', base + 1000);
  assert.equal(state.today.doneNew, 2);
  // 后面紧接着重试卡（不需要等待 10 分钟）
  const tr = pickNextItem(state.today, base + 2000);
  assert.ok(tr);
  assert.equal(tr.retry, true);
  const res2 = answerCard(state, tr.qid, 'know', base + 2000);
  assert.equal(res2.ok, true);
  assert.equal(state.today.doneNew, 2, '重试不重复计入新词');
  assert.equal(state.today.doneReview, 0, '重试不重复计入复习');
  const p2 = state.progress[t0.wordId];
  assert.equal(p2.interval, 1);
  assert.equal(p2.reps, 1);
  assert.equal(p2.due, startOfDay(base + 2000) + DAY_MS);
  assert.equal(state.stats.totalAnswered, 3);
});

test('重试卡再次答错会继续排到后面，直到认识为止', () => {
  const state = makeState({ dailyNew: 1, words: 1 });
  const t0 = pickNextItem(state.today, base);
  answerCard(state, t0.qid, 'unknown', base);
  const tr = pickNextItem(state.today, base + 1000);
  assert.equal(tr.retry, true);
  answerCard(state, tr.qid, 'unknown', base + 1000);
  assert.equal(state.today.queue.filter((it) => !it.done).length, 1);
  assert.equal(state.today.doneNew, 1);
  const tr2 = pickNextItem(state.today, base + 2000);
  assert.equal(tr2.retry, true);
  const res = answerCard(state, tr2.qid, 'know', base + 2000);
  assert.equal(res.ok, true);
  assert.equal(pickNextItem(state.today, base + 3000), null);
  assert.equal(nextRetryAt(state.today), base + 2000 + MIN_RETRY_MS);
  assert.equal(state.progress[t0.wordId].interval, 1);
});

test('分组：每组独立编号，本组全部学会（含重试）才算完成，完成后才进下一组', () => {
  const state = makeState({ dailyNew: 5, words: 5 });
  state.settings.groupSize = 2;
  rebuildQueue(state, base);
  assert.equal(groupSizeOf(state), 2);
  assert.deepEqual(state.today.queue.map((it) => it.group), [0, 0, 1, 1, 2]);
  const group0 = state.today.queue.filter((it) => it.group === 0);
  const first = pickNextItem(state.today, base);
  assert.equal(first.group, 0);
  answerCard(state, first.qid, 'unknown', base);
  assert.equal(groupComplete(state.today, 0), false);
  const second = pickNextItem(state.today, base + 1000);
  assert.equal(second.group, 0);
  assert.notEqual(second.qid, first.qid);
  answerCard(state, second.qid, 'know', base + 1000);
  assert.equal(groupComplete(state.today, 0), false, '还有不认识的重试卡');
  const retry = pickNextItem(state.today, base + 2000);
  assert.equal(retry.group, 0);
  assert.equal(retry.wordId, first.wordId);
  assert.equal(retry.retry, true);
  answerCard(state, retry.qid, 'know', base + 2000);
  assert.equal(groupComplete(state.today, 0), true);
  const next = pickNextItem(state.today, base + 3000);
  assert.equal(next.group, 1);
  assert.ok(group0.length === 2);
});

test('标记为太简单：不毕业，间隔更长，到期后仍进入复习队列', () => {
  const state = makeState({ dailyNew: 1, words: 2 });
  const t0 = pickNextItem(state.today, base);
  const other = state.words.find((w) => w.id !== t0.wordId).word;
  answerCard(state, t0.qid, 'easy', base);
  assert.equal(state.progress[t0.wordId].graduated, false);
  assert.equal(state.progress[t0.wordId].interval, 3);
  assert.equal(state.today.doneNew, 1);
  // 次日不在队列（间隔未到）
  const nextDay = base + DAY_MS;
  ensureToday(state, nextDay);
  rebuildQueue(state, nextDay);
  assert.deepEqual(
    state.today.queue.filter((it) => !it.done).map((it) => itemWord(state, it).word),
    [other],
  );
  // 第 3 天到期，以复习身份重新出现
  const day3 = base + 3 * DAY_MS;
  ensureToday(state, day3);
  rebuildQueue(state, day3);
  const rev = state.today.queue.find((it) => it.type === 'review' && !it.done);
  assert.ok(rev);
  assert.equal(rev.wordId, t0.wordId);
});

test('提前复习：把今天学过的词拉回今日复习队列，不改固定到期日与间隔', () => {
  const state = makeState({ dailyNew: 2, words: 3 });
  const t0 = pickNextItem(state.today, base);
  answerCard(state, t0.qid, 'know', base);
  const t1 = pickNextItem(state.today, base);
  answerCard(state, t1.qid, 'easy', base);
  assert.equal(state.today.doneNew, 2);
  // 今日新词额度用完，学过的词当天默认不再出现
  assert.equal(pickNextItem(state.today, base), null);
  const now = base + 1000;
  assert.equal(advanceReviews(state, now), 2);
  const p0 = state.progress[t0.wordId];
  const p1 = state.progress[t1.wordId];
  assert.ok(p0.due > now); // 原定到期日不变
  assert.ok(p1.due > now);
  assert.equal(p0.interval, 1);
  assert.equal(p1.interval, 3);
  const reviews = state.today.queue.filter((it) => it.type === 'review' && !it.done);
  assert.equal(reviews.length, 2);
  assert.ok(reviews.every((it) => it.early));
  assert.equal(state.today.doneNew, 2);
  assert.equal(state.today.totalNew, 2);
  // 提前复习答“我认识”：计入今日复习，但不推进间隔、不改到期日
  const r0 = reviews.find((it) => it.wordId === t0.wordId);
  answerCard(state, r0.qid, 'know', now + 100);
  assert.equal(state.today.doneReview, 1);
  assert.equal(p0.interval, 1);
  assert.equal(p0.due, startOfDay(base) + DAY_MS);
  // 第二天仍按原计划作为到期复习出现
  const nextDay = startOfDay(base) + DAY_MS + 1000;
  ensureToday(state, nextDay);
  rebuildQueue(state, nextDay);
  const due = state.today.queue.find((it) => !it.done && it.wordId === t0.wordId);
  assert.ok(due);
  assert.equal(due.type, 'review');
  assert.equal(due.early, false);
  // 没有已学单词时返回 0
  const empty = makeState({ dailyNew: 1, words: 1 });
  assert.equal(advanceReviews(empty, base), 0);
});

test('提前复习可重复触发：第一次学过的词第二次仍会出现', () => {
  const state = makeState({ dailyNew: 1, words: 2 });
  const t0 = pickNextItem(state.today, base);
  answerCard(state, t0.qid, 'know', base);
  advanceReviews(state, base + 1000);
  const r = state.today.queue.find((it) => it.type === 'review' && !it.done);
  answerCard(state, r.qid, 'know', base + 2000);
  assert.equal(state.progress[t0.wordId].interval, 1);
  // 同一天再次提前复习：第一批学过的词仍会被排入
  assert.equal(advanceReviews(state, base + 3000), 1);
  const again = state.today.queue.find(
    (it) => !it.done && it.type === 'review' && it.wordId === t0.wordId,
  );
  assert.ok(again);
  assert.equal(again.early, true);
});

test('再来一轮：排入今天学过的词，纯练习不改变进度与计数', () => {
  const state = makeState({ dailyNew: 2, words: 2 });
  const a = pickNextItem(state.today, base);
  answerCard(state, a.qid, 'know', base);
  const b = pickNextItem(state.today, base);
  answerCard(state, b.qid, 'know', base);
  assert.equal(pickNextItem(state.today, base), null);
  const before = JSON.stringify({
    doneNew: state.today.doneNew,
    doneReview: state.today.doneReview,
    totalAnswered: state.stats.totalAnswered,
    p0: state.progress[a.wordId],
  });
  assert.equal(startExtraRound(state, base), true);
  assert.equal(state.today.queue.length, 2);
  assert.ok(state.today.queue.every((it) => it.counted === false));
  const again = pickNextItem(state.today, base);
  answerCard(state, again.qid, 'unknown', base);
  const after = JSON.stringify({
    doneNew: state.today.doneNew,
    doneReview: state.today.doneReview,
    totalAnswered: state.stats.totalAnswered,
    p0: state.progress[a.wordId],
  });
  assert.equal(after, before);
  assert.equal(again.retry, false);
});

test('放弃重试等待与重建今日队列', () => {
  const state = makeState({ dailyNew: 1, words: 2 });
  const t0 = pickNextItem(state.today, base);
  answerCard(state, t0.qid, 'unknown', base);
  assert.ok(state.today.queue.some((it) => it.retry && !it.done));
  dropPendingRetries(state, base + 1000);
  assert.equal(state.today.queue.filter((it) => !it.done).length, 0);
  assert.equal(pickNextItem(state.today, base + MIN_RETRY_MS), null);

  resetToday(state, base + 2000);
  assert.equal(state.today.doneNew, 0);
  assert.equal(state.today.doneReview, 0);
  assert.equal(state.today.queue.length, 1);
  assert.notEqual(state.today.queue[0].wordId, t0.wordId, '重建后先排未学过的新词');
  assert.equal(state.today.queue[0].type, 'new');
  // 到点后，未掌握的 word0 以复习身份重新进入今日队列
  rebuildQueue(state, base + MIN_RETRY_MS);
  assert.ok(state.today.queue.some((it) => it.wordId === t0.wordId && it.type === 'review'));
  assert.equal(state.progress[t0.wordId].answered, 1, '学习进度保留');
});

test('未来 7 天待复习量：今天含逾期，毕业词不计', () => {
  const state = makeState({ dailyNew: 0, dailyReview: 0, words: 5 });
  const w = (n) => wordIdOf(state, n);
  const today = startOfDay(base);
  const mk = (due, graduated = false) => ({ answered: 3, reps: 1, interval: 1, ease: 2.5, due, lastReviewAt: today - DAY_MS, graduated });
  state.progress[w('word0')] = mk(today - 3 * DAY_MS); // 逾期 → 今天
  state.progress[w('word1')] = mk(today + 4000); // 今天
  state.progress[w('word2')] = mk(today + DAY_MS); // 明天
  state.progress[w('word3')] = mk(today + 3 * DAY_MS); // 3 天后
  state.progress[w('word4')] = mk(null, true); // 毕业
  const f = forecast7(state, base);
  assert.equal(f.length, 7);
  assert.deepEqual(f.map((x) => x.count), [2, 1, 0, 1, 0, 0, 0]);
  assert.equal(f[0].label, '今天');
  assert.equal(f[1].label, '明天');
});

test('连续学习天数：按自然日衔接，同一天不重复加，断一天重置为 1', () => {
  const state = makeState({ dailyNew: 1, words: 2 });
  const t0 = pickNextItem(state.today, base);
  answerCard(state, t0.qid, 'know', base);
  assert.equal(state.stats.streakDays, 1);
  // 模拟“下一天”作答：连续学习天数按系统真实时间计算，不随模拟日期增加
  const nextDay = base + DAY_MS;
  ensureToday(state, nextDay);
  const t1 = pickNextItem(state.today, nextDay);
  if (t1) answerCard(state, t1.qid, 'know', nextDay);
  assert.equal(state.stats.streakDays, 1);
  // 纯函数：真实跨天时衔接 +1
  const realNextDay = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 1, 10, 0, 0).getTime();
  advanceStudyDay(state, realNextDay);
  assert.equal(state.stats.streakDays, 2);
  // 隔了两天再学重置为 1
  const later = realNextDay + 2 * DAY_MS;
  advanceStudyDay(state, later);
  assert.equal(state.stats.streakDays, 1);
});

test('重新开始今天的学习：撤回今天的进度与统计，从今天第一个词重新学', () => {
  const state = makeState({ dailyNew: 2, words: 5 });
  state.stats = { totalAnswered: 3, streakDays: 2, lastStudyDate: '2026-12-15' };
  const baseline = { ...state.stats };
  const orderBefore = state.today.queue.map((it) => it.wordId);
  const first = pickNextItem(state.today, base);
  answerCard(state, first.qid, 'know', base);
  assert.ok(state.progress[first.wordId]);
  assert.equal(state.today.doneNew, 1);
  assert.equal(state.stats.totalAnswered, 4);
  const second = pickNextItem(state.today, base);
  answerCard(state, second.qid, 'unknown', base);
  assert.ok(state.progress[second.wordId]);
  assert.ok(state.today.queue.some((it) => it.retry && it.wordId === second.wordId));

  restartToday(state, base);
  assert.equal(state.progress[first.wordId], undefined, '今天新学的词变回新词');
  assert.equal(state.progress[second.wordId], undefined);
  assert.deepEqual(state.stats, baseline, '累计作答与连续天数恢复');
  assert.equal(state.today.doneNew, 0);
  assert.equal(state.today.doneReview, 0);
  assert.equal(state.today.studied.length, 0);
  assert.equal(state.today.seconds, 0);
  assert.equal(state.today.queue.some((it) => it.retry), false, '不认识重试项清空');
  assert.equal(state.today.queue.length, orderBefore.length);
  assert.deepEqual(state.today.queue.map((it) => it.wordId), orderBefore, '顺序与今天开始时一致');
  assert.equal(pickNextItem(state.today, base).wordId, orderBefore[0]);
  assert.deepEqual(state.today.progressBefore, {});
  assert.equal(state.today.statsBefore, null);
});

test('重新开始今天的学习：今天复习过的词恢复原进度与原到期日', () => {
  const state = makeState({ dailyNew: 0, dailyReview: 5, words: 3 });
  const wid = state.words[0].id;
  const original = {
    answered: 2,
    reps: 1,
    interval: 2,
    ease: 2.5,
    due: base - 1000,
    lastReviewAt: base - 3 * DAY_MS,
    graduated: false,
    lapses: 0,
  };
  state.progress[wid] = { ...original };
  rebuildQueue(state, base);
  const item = pickNextItem(state.today, base);
  assert.equal(item.wordId, wid);
  answerCard(state, item.qid, 'know', base);
  assert.notEqual(state.progress[wid].due, original.due);
  restartToday(state, base);
  assert.deepEqual(state.progress[wid], original);
  assert.equal(pickNextItem(state.today, base).wordId, wid, '复习词重新出现在今日队列');
});

test('清空全部学习进度：进度与统计归零，词库和单词保留', () => {
  const state = makeState({ dailyNew: 2, words: 4 });
  const first = pickNextItem(state.today, base);
  answerCard(state, first.qid, 'know', base);
  const deckCount = state.decks.length;
  const wordCount = state.words.length;
  restartAllProgress(state, base);
  assert.deepEqual(state.progress, {});
  assert.deepEqual(state.stats, { totalAnswered: 0, streakDays: 0, lastStudyDate: null });
  assert.equal(state.decks.length, deckCount);
  assert.equal(state.words.length, wordCount);
  assert.equal(state.today.doneNew, 0);
  assert.equal(state.today.doneReview, 0);
  assert.equal(state.today.studied.length, 0);
  assert.equal(state.today.queue.length, 2);
  assert.ok(state.today.queue.every((it) => it.type === 'new' && !it.done));
});

test('清空单个词库进度（当前词库）：只重置该词库并重排今日队列', () => {
  const state = makeState({ dailyNew: 2, dailyReview: 5, words: 3 });
  const deckA = state.decks[0];
  const deckB = createDeck(state, '另一个词库');
  addWord(state, deckB.id, { word: 'beta', meaning: '贝塔' });
  const bId = state.words.find((w) => w.deckId === deckB.id).id;
  state.progress[bId] = {
    answered: 2,
    reps: 1,
    interval: 1,
    ease: 2.5,
    due: base - 1000,
    lastReviewAt: base - DAY_MS,
    graduated: false,
    lapses: 0,
  };
  const first = pickNextItem(state.today, base);
  answerCard(state, first.qid, 'know', base);
  assert.equal(state.today.doneNew, 1);
  const totalBefore = state.stats.totalAnswered;
  const res = restartDeckProgress(state, deckA.id, base);
  assert.equal(res.ok, true);
  assert.equal(res.words, 3);
  assert.equal(state.decks.length, 2);
  assert.equal(state.words.length, 4);
  assert.ok(state.words.filter((w) => w.deckId === deckA.id).every((w) => !state.progress[w.id]), '当前词库进度清空');
  assert.ok(state.progress[bId], '其他词库进度保留');
  assert.equal(state.stats.totalAnswered, totalBefore - 1, '扣除该词库的累计作答');
  assert.equal(state.today.doneNew, 0);
  assert.equal(state.today.studied.length, 0);
  assert.equal(state.today.queue.length, 2);
  assert.ok(state.today.queue.every((it) => it.type === 'new' && !it.done), '今日队列从该词库重新开始');
});

test('清空单个词库进度（非当前词库）：当前词库进度与今日队列不受影响', () => {
  const state = makeState({ dailyNew: 2, words: 3 });
  const deckA = state.decks[0];
  const deckB = createDeck(state, '另一个词库');
  addWord(state, deckB.id, { word: 'beta', meaning: '贝塔' });
  const bId = state.words.find((w) => w.deckId === deckB.id).id;
  state.progress[bId] = {
    answered: 4,
    reps: 2,
    interval: 3,
    ease: 2.5,
    due: base - DAY_MS,
    lastReviewAt: base - DAY_MS,
    graduated: false,
    lapses: 0,
  };
  state.stats.totalAnswered = 10;
  const first = pickNextItem(state.today, base);
  answerCard(state, first.qid, 'know', base);
  const doneBefore = state.today.doneNew;
  const queueBefore = state.today.queue.map((it) => it.qid);
  const aProgress = { ...state.progress[first.wordId] };
  const totalBefore = state.stats.totalAnswered;
  const res = restartDeckProgress(state, deckB.id, base);
  assert.equal(res.ok, true);
  assert.equal(state.progress[bId], undefined);
  assert.deepEqual(state.progress[first.wordId], aProgress);
  assert.equal(state.today.doneNew, doneBefore);
  assert.deepEqual(state.today.queue.map((it) => it.qid), queueBefore);
  assert.equal(state.stats.totalAnswered, totalBefore - 4, '扣除被清空词库的累计作答');
  assert.equal(state.decks.length, 2);
  assert.equal(state.words.length, 4);
  assert.equal(restartDeckProgress(state, 'no-such-deck', base).ok, false);
  assert.equal(deckA.id, state.settings.activeDeckId);
});

test('标记为太简单：词库统计包含太简单单词，作答记录 easy 标记', () => {
  const state = makeState({ dailyNew: 2, words: 3 });
  const first = pickNextItem(state.today, base);
  const res = answerCard(state, first.qid, 'easy', base);
  assert.equal(res.ok, true);
  assert.equal(state.progress[first.wordId].easy, true);
  const counts = deckStatusCounts(state, state.decks[0].id);
  assert.equal(counts.total, 3);
  assert.equal(counts.easy, 1);
  assert.equal(counts.new, 2);
  assert.equal(counts.learning + counts.mastered, 1);
});

test('切到空库再重启：保留组末重学、延迟复测与每日额度', () => {
  let s = makeState({ words: 1 });
  const a = s.settings.activeDeckId, b = createDeck(s, 'B').id;
  const first = pickNextItem(s.today, base);
  answerCard(s, first.qid, 'unknown', base);
  function roundTrip() {
    s.settings.activeDeckId = b;
    rebuildQueue(s, base);
    assert.equal(s.today.queue.length, 0);
    s = normalizeState(JSON.parse(JSON.stringify(s)));
    s.settings.activeDeckId = a;
    rebuildQueue(s, base);
    assert.equal(s.today.queue.length, 1);
  }
  roundTrip();
  const retry = pickNextItem(s.today, base);
  assert.equal(retry.wordId, first.wordId);
  answerCard(s, retry.qid, 'know', base);
  roundTrip();
  const due = base + MIN_RETRY_MS;
  assert.equal(pickNextItem(s.today, due-1), null);
  const verify = pickNextItem(s.today, due);
  assert.ok(verify.verify);
  assert.equal(answerCard(s, verify.qid, 'know', due-1).ok, false);
  answerCard(s, verify.qid, 'know', due);
  assert.equal(s.progress[first.wordId].interval, 1);
  assert.equal(s.today.doneNew, 1);
  assert.equal(s.today.doneReview, 0);
  assert.equal(pickNextItem(s.today, due), null);
  assert.ok(undoAnswer(s, due));
  assert.equal(pickNextItem(s.today, due).qid, verify.qid);
  answerCard(s, verify.qid, 'unknown', due);
  assert.ok(pickNextItem(s.today, due).retry);
});

for (const action of ['know','easy','unknown']) {
  test('单步撤销完整还原 ' + action, () => {
    const s = makeState();
    const before = structuredClone(s);
    answerCard(s, s.today.queue[0].qid, action, base);
    s.today.summaryGroup = 0;
    assert.ok(undoAnswer(s, base));
    assert.deepEqual(s, before);
    assert.equal(undoAnswer(s, base), false);
  });
}

test('撤销重学会移除复测，重排和跨日后不能撤销', () => {
  const s = makeState({words:1});
  answerCard(s, s.today.queue[0].qid, 'unknown', base);
  const before = structuredClone(s);
  const retry = pickNextItem(s.today, base);
  answerCard(s, retry.qid, 'know', base);
  assert.ok(undoAnswer(s, base));
  assert.deepEqual(s, before);
  answerCard(s, retry.qid, 'know', base);
  assert.equal(undoAnswer(s, base + DAY_MS), false);
  rebuildQueue(s, base);
  assert.equal(undoAnswer(s, base), false);
});

test('长队列：已到期的复测在当前卡答完后优先出现', () => {
  const s = makeState({ words: 5 });
  s.settings.groupSize = 1;
  rebuildQueue(s, base);
  const first = pickNextItem(s.today, base);
  answerCard(s, first.qid, 'unknown', base);
  answerCard(s, pickNextItem(s.today, base).qid, 'know', base);
  const current = pickNextItem(s.today, base);
  const later = base + MIN_RETRY_MS;
  assert.equal(pickNextItem(s.today, later, current.qid), current);
  answerCard(s, current.qid, 'know', later);
  const check = pickNextItem(s.today, later);
  assert.equal(check.wordId, first.wordId);
  assert.equal(check.verify, true);
  answerCard(s, check.qid, 'know', later);
  assert.equal(pickNextItem(s.today, later).type, 'new');
});

test('连续组内答错只记一次遗忘，临近午夜转入次日复习', () => {
  const s = makeState({words:1});
  const now = startOfDay(base) + DAY_MS - 60000;
  const id = s.words[0].id;
  for (const action of ['unknown', 'unknown', 'know']) {
    answerCard(s, pickNextItem(s.today, now).qid, action, now);
  }
  assert.equal(s.progress[id].lapses, 1);
  assert.equal(nextRetryAt(s.today), null);
  rebuildQueue(s, now + 60000);
  assert.equal(pickNextItem(s.today, now + 60000).wordId, id);
});

test('撤销保留额外学习时长与收藏，复习词进度完整还原', () => {
  const s = makeState({words:1});
  answerCard(s, s.today.queue[0].qid, 'know', base);
  const tomorrow = base + DAY_MS;
  rebuildQueue(s, tomorrow);
  const prev = structuredClone(s.progress);
  answerCard(s, s.today.queue[0].qid, 'unknown', tomorrow);
  s.today.seconds = 20;
  s.words[0].starred = true;
  assert.ok(undoAnswer(s, tomorrow));
  assert.deepEqual(s.progress, prev);
  assert.equal(s.today.seconds, 20);
  assert.ok(s.words[0].starred);
  assert.equal(s.today.doneReview, 0);
});

test('继续学习按组追加到期词再补新词，跨词库和重启恢复剩余任务', () => {
  let s = makeState({dailyNew:1,dailyReview:0,words:6});
  s.settings.groupSize = 3;
  const original = s.today.date;
  const first = pickNextItem(s.today,base);
  assert.equal(continueStudy(s, base),false);
  answerCard(s,first.qid,'know',base);
  const overdue = s.words.find(w => w.id !== first.wordId);
  s.progress[overdue.id] = {answered:1,due:base-500};
  s.today.seconds = 35;
  assert.ok(continueStudy(s,base));
  assert.equal(s.today.date, original);
  assert.equal(s.today.seconds,35);
  assert.equal(s.settings.dailyNew,1);
  assert.equal(s.today.doneNew,1);
  assert.equal(s.today.totalNew,3);
  assert.equal(s.today.totalReview,1);
  assert.equal(pickNextItem(s.today,base).wordId,overdue.id);
  answerCard(s,pickNextItem(s.today,base).qid,'know',base);
  const ids = s.today.queue.filter(it => !it.done).map(it => it.wordId);
  const originalDeck = s.settings.activeDeckId;
  s.settings.activeDeckId = createDeck(s, 'empty').id;
  rebuildQueue(s,base);
  s = normalizeState(structuredClone(s));
  s.settings.activeDeckId = originalDeck;
  rebuildQueue(s,base);
  assert.deepEqual(s.today.queue.map(it => it.wordId),ids);
  assert.equal(s.today.doneReview,1);
  assert.equal(s.today.totalNew,3);
  rebuildQueue(s,base+DAY_MS);
  assert.equal(s.today.totalNew,1);
  assert.equal(s.today.doneNew,0);
});

test('首次答题按词按天去重，撤销、补学、复测和提前复习口径一致', () => {
  const s=makeState({words:2});
  const answer = (action, now=base) => answerCard(s,pickNextItem(s.today,now).qid,action,now);
  answer('unknown');
  answer('easy');
  assert.deepEqual(recallStats(s,base).today,{attempts:2,hits:1});
  undoAnswer(s,base);
  assert.deepEqual(recallStats(s,base).today,{attempts:1,hits:0});
  answer('know');
  answer('unknown');
  answer('know');
  answer('know',base+MIN_RETRY_MS);
  advanceReviews(s,base+MIN_RETRY_MS);
  answer('know',base+MIN_RETRY_MS);
  assert.deepEqual(recallStats(s,base).total,{attempts:2,hits:1});
  assert.deepEqual(recallStats(s,base+DAY_MS).today,{attempts:0,hits:0});
  restartToday(s,base);
  assert.equal(recallStats(s,base).total.attempts,0);
});

test('高频遗忘只累计不同日的到期首错，支持撤销、读档与清空词库进度', () => {
  let s = makeState({words:1});
  const answer = (action, now) => answerCard(s,pickNextItem(s.today,now).qid,action,now);
  answer('unknown',base);
  answer('know',base);
  for(let i=1;i<=2;i++) {
    const now=base+i*DAY_MS;
    rebuildQueue(s,now);
    answer('unknown',now);
    assert.equal(recallStats(s,now).frequent.length,i-1);
    assert.ok(undoAnswer(s,now));
    assert.equal(recallStats(s,now).frequent.length,0);
    answer('unknown',now);
    answer('unknown',now);
    answer('know',now);
    s=normalizeState(structuredClone(s));
  }
  const now=base+2*DAY_MS;
  assert.equal(recallStats(s,now).frequent[0].days,2);
  assert.deepEqual(recallStats(s,now).total,{attempts:3,hits:0});
  const deck=s.settings.activeDeckId;
  s.settings.activeDeckId=createDeck(s,'B').id;
  assert.equal(recallStats(s,now).total.attempts,0);
  s.settings.activeDeckId=deck;
  restartDeckProgress(s,deck,now);
  assert.equal(recallStats(s,now).frequent.length,0);
});

test('自由练习不动进度，答错可重练，不打断已有的延迟复测', () => {
  const s=makeState({words:2});
  const answer = (action, now=base) => answerCard(s,pickNextItem(s.today,now).qid,action,now);
  answer('unknown');
  answer('know');
  answer('know');
  const before=structuredClone(s.progress);
  assert.equal(nextStudyGroup(s,base).length,1);
  assert.ok(continueStudy(s,base));
  answer('unknown');
  answer('know');
  assert.deepEqual(s.progress,before);
  assert.equal(s.stats.totalAnswered,3);
  assert.equal(pickNextItem(s.today,base+MIN_RETRY_MS).verify,true);
});
