import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY_MS, MIN_RETRY_MS } from '../src/srs.js';
import {
  createDefaultState, createDeck, addWord, deleteDeck, readSnapshot,
  buildDeckExport, exportBackupText, restoreFromBackup,
} from '../src/store.js';
import {
  advanceReviews, answerCard, answerDrill, startDrill, recallStats, resumeDay,
  nextRetryAt, pickNextItem, restartDeckProgress, restartToday, undoAnswer,
} from '../src/queue.js';

const now = new Date(2026, 11, 26, 10).getTime();
function setup(count = 2) {
  const state = createDefaultState();
  const a = createDeck(state, 'A').id;
  const b = createDeck(state, 'B').id;
  for (const deckId of [a,b]) {
    for (let i = 0; i < count; i++) addWord(state, deckId, {word:'word' + i});
  }
  resumeDay(state, now);
  return { state, a, b };
}

function select(state, id) {
  state.settings.activeDeckId = id;
  resumeDay(state, now);
}

function answer(state, action, time = now) {
  const item = pickNextItem(state.today, time);
  assert.ok(item);
  const res = answerCard(state, item.qid, action, time);
  assert.ok(res.ok);
  return item.wordId;
}

test('提前连续点太简单和认识不会加速毕业，答错仍进入重学', () => {
  const {state} = setup(1);
  const id = answer(state, 'know');
  const original = structuredClone(state.progress[id]);
  for (const action of ['easy', 'easy', 'easy', 'easy', 'easy', 'know']) {
    advanceReviews(state, now);
    answer(state, action);
    assert.deepEqual({...state.progress[id], answered:1}, original);
  }
  assert.equal(state.stats.totalAnswered,7);
  advanceReviews(state, now);
  answer(state, 'unknown');
  assert.equal(state.progress[id].interval,0);
  assert.ok(pickNextItem(state.today, now).retry);
  assert.equal(recallStats(state, now).total.attempts,1);
});

test('完整备份按日期恢复顺序、时间、小结、复测和提前复习，兼容无队列的旧备份', () => {
  const {state,a,b} = setup(1);
  answer(state, 'unknown');
  answer(state, 'know');
  state.today.seconds = 91;
  state.today.summaryGroup = 0;
  select(state,b);
  answer(state,'know');
  advanceReviews(state,now);
  const backup = JSON.parse(exportBackupText(state,now));
  assert.equal(buildDeckExport(state,b).today,undefined);
  const restored = restoreFromBackup(backup, now + 1000);
  assert.ok(pickNextItem(restored.today,now).early);
  select(restored,a);
  assert.equal(restored.today.seconds,91);
  assert.equal(restored.today.doneNew,1);
  assert.equal(restored.today.summaryGroup,0);
  assert.equal(nextRetryAt(restored.today),now + MIN_RETRY_MS);
  assert.equal(pickNextItem(restored.today,now),null);
  assert.ok(pickNextItem(restored.today,now + MIN_RETRY_MS).verify);
  const tomorrow = restoreFromBackup(backup,now+DAY_MS);
  assert.equal(tomorrow.otherDays.length,0);
  assert.equal(tomorrow.today.doneNew,0);
  assert.equal(pickNextItem(tomorrow.today,now+DAY_MS).type,'review');
  delete backup.today;
  delete backup.otherDays;
  assert.equal(restoreFromBackup(backup,now).today.doneNew,0);
});

for (const operation of ['delete','restart','today']) {
  test('隔离词库：' + operation + ' B 不影响 A 的计数、未完成任务与时间', () => {
    const {state,a,b} = setup(1);
    const id = answer(state,'unknown');
    answer(state,'know');
    state.today.seconds=35;
    const saved=structuredClone(state.today);
    select(state,b);
    assert.equal(state.today.doneNew,0);
    answer(state,'know');
    if (operation === 'delete') deleteDeck(state,b);
    if (operation === 'restart') restartDeckProgress(state,b,now);
    if (operation === 'today') restartToday(state,now);
    select(state,a);
    assert.deepEqual(state.today,saved);
    assert.equal(state.progress[id].interval,1);
    if (operation !== 'delete') assert.equal(state.stats.totalAnswered,2);
  });
}

test('v2.0.4 旧版暂存的另一个词库的重试卡可找回', () => {
  const {state,a,b} = setup(1);
  const id=answer(state,'unknown');
  const retry=pickNextItem(state.today,now);
  state.settings.activeDeckId=b;
  delete state.today.deckId;
  delete state.today.planKey;
  state.today.queue=[];
  state.today.parked=[retry];
  const restored=readSnapshot(JSON.stringify(state));
  resumeDay(restored,now);
  assert.equal(restored.today.doneNew,0);
  select(restored,a);
  assert.equal(restored.today.doneNew,1);
  assert.equal(pickNextItem(restored.today,now).wordId,id);
});

test('首次新学、到期复习各自计算，撤销、重测和恢复不重复计入', () => {
  const {state}=setup(2);
  answer(state,'know');
  answer(state,'unknown');
  answer(state,'know');
  const tomorrow=now+DAY_MS;
  resumeDay(state,tomorrow);
  answer(state,'unknown',tomorrow);
  answer(state,'easy',tomorrow);
  assert.equal(recallStats(state,tomorrow).categories.review.today.hits,1);
  undoAnswer(state,tomorrow);
  answer(state,'unknown',tomorrow);
  const restored=restoreFromBackup(JSON.parse(exportBackupText(state,tomorrow)),tomorrow);
  const {categories,total}=recallStats(restored,tomorrow);
  assert.deepEqual(categories.new.total,{hits:1,attempts:2});
  assert.deepEqual(categories.new.today,{hits:0,attempts:0});
  assert.deepEqual(categories.review.total,{hits:0,attempts:2});
  assert.deepEqual(total,{hits:1,attempts:4});
});

test('专项按遗忘天数出题，答错重排，中途读档，不改正式队列和统计', () => {
  const {state}=setup(12);
  for (const [index,word] of state.words.slice(0,12).entries()) {
    state.progress[word.id]={answered:20,due:now,recall:{
      date:'2026-12-24',correct:false,hits:1,attempts:20,forgotten:index+2,
    }};
  }
  const initial=structuredClone(state);
  assert.ok(startDrill(state,now));
  assert.equal(state.today.drill.ids.length,12);
  const first=state.today.drill.ids[0];
  assert.equal(first,state.words[11].id);
  assert.ok(answerDrill(state,first,false,now));
  assert.equal(state.today.drill.ids.at(-1),first);
  assert.equal(answerDrill(state,first,true,now),false);
  const loaded=restoreFromBackup(JSON.parse(exportBackupText(state,now)),now);
  assert.deepEqual(loaded.today.drill,state.today.drill);
  assert.deepEqual(recallStats(loaded,now).categories.review.total,{attempts:0,hits:0});
  while (state.today.drill) answerDrill(state,state.today.drill.ids[0],true,now);
  assert.deepEqual(state,initial);
});
