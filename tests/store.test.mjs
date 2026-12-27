import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_APP,
  DECK_SHARE_FORMAT,
  DECK_SHARE_VERSION,
  addWord,
  buildBackup,
  buildDeckExport,
  createDeck,
  createDefaultState,
  deleteDeck,
  deleteWord,
  exportBackupText,
  exportDeckText,
  findWordByText,
  importDeck,
  isDeckShareObject,
  normalizeState,
  readSnapshot,
  restoreFromBackup,
  seedSampleDeck,
  syncSampleDeck,
} from '../src/store.js';
import sample from '../src/sample-deck.json' with { type: 'json' };

test('示例词库：一次播种，词数正确、激活该词库', () => {
  const state = createDefaultState();
  const deck = seedSampleDeck(state, sample);
  assert.ok(deck);
  assert.equal(state.decks.length, 1);
  assert.equal(state.words.length, sample.words.length);
  assert.equal(state.settings.activeDeckId, deck.id);
  assert.equal(seedSampleDeck(state, sample), null);
});

test('示例词库 JSON 字段完整（word/phonetic/meaning/example 非空，含近义词与词形）', () => {
  assert.ok(Array.isArray(sample.words));
  assert.equal(sample.words.length, 200);
  assert.equal(new Set(sample.words.map((w) => w.word.toLowerCase())).size, 200);
  for (const w of sample.words) {
    assert.ok(w.word && w.phonetic && w.meaning && w.example, `词条不完整: ${JSON.stringify(w)}`);
    assert.ok(w.synonyms && w.synonyms.length > 0, `缺少近义词: ${w.word}`);
    assert.equal(typeof w.forms, 'string');
  }
  assert.ok(sample.words.filter((w) => w.forms && w.forms.length > 0).length >= 170, '大部分词应有词形');
});

test('示例词库升级补齐：已有示例词库只追加缺失单词，保留原词条与进度', () => {
  const state = createDefaultState();
  // 模拟老版本：示例词库只有前 38 个词
  seedSampleDeck(state, { name: sample.name, words: sample.words.slice(0, 38) });
  const first = state.words[0];
  const firstId = first.id;
  first.forms = '';
  first.synonyms = '';
  state.progress[firstId] = { due: 1, interval: 1, ease: 2.5, reps: 1, lapses: 0, lastReviewAt: 1, graduated: false, answered: 1 };
  assert.equal(state.words.length, 38);
  assert.equal(syncSampleDeck(state, sample), 162);
  assert.equal(state.words.length, 200);
  assert.equal(state.words.find((w) => w.word === first.word).id, firstId);
  assert.ok(state.progress[firstId]);
  // 老词条补齐近义词与词形字段，不覆盖已有词条与进度
  assert.ok(first.synonyms && first.forms);
  assert.equal(syncSampleDeck(state, sample), 0);
  const other = createDefaultState();
  assert.equal(syncSampleDeck(other, sample), 0);
});

test('词库 / 单词增删改与进度清理', () => {
  const state = createDefaultState();
  const d1 = createDeck(state, 'D1');
  const d2 = createDeck(state, 'D2');
  assert.equal(state.settings.activeDeckId, d1.id);
  const a = addWord(state, d1.id, { word: 'Apple', meaning: '苹果' });
  const b = addWord(state, d1.id, { word: 'banana' });
  const c = addWord(state, d2.id, { word: 'cherry' });
  assert.equal(a.ok, true);
  assert.equal(addWord(state, d1.id, { word: '   ' }).ok, false);
  assert.equal(findWordByText(state, d1.id, 'apple').id, a.word.id);
  assert.equal(findWordByText(state, d2.id, 'apple'), null);
  state.progress[a.word.id] = { answered: 1, due: 1 };
  state.progress[c.word.id] = { answered: 1, due: 1 };
  state.today = { date: 'x', queue: [{ wordId: a.word.id }, { wordId: c.word.id }], studied: [a.word.id, c.word.id] };
  deleteWord(state, a.word.id);
  assert.equal(state.words.some((w) => w.id === a.word.id), false);
  assert.equal(state.progress[a.word.id], undefined);
  assert.equal(state.today.queue.length, 1);
  // 删除非激活词库：d1 仍激活，d2 的词被清清
  deleteDeck(state, d2.id);
  assert.equal(state.settings.activeDeckId, d1.id);
  assert.equal(state.words.some((w) => w.id === c.word.id), false);
  assert.equal(state.progress[c.word.id], undefined);
  // 删除激活词库：切换到剩余词库
  deleteDeck(state, d1.id);
  assert.equal(state.decks.length, 0);
  assert.equal(state.settings.activeDeckId, null);
});

test('导入词库：大小写不敏感去重、缺失字段跳过、设为激活', () => {
  const state = createDefaultState();
  createDeck(state, '旧词库');
  const res = importDeck(state, '新词库', [
    { word: 'abandon', phonetic: '/x/', meaning: '放弃' },
    { word: 'Abandon', meaning: '抛弃' },
    { word: '  ' },
    { word: 'ability', meaning: '能力' },
  ]);
  assert.equal(res.added, 2);
  assert.equal(res.skipped, 1);
  assert.equal(res.deck.name, '新词库');
  assert.equal(state.settings.activeDeckId, res.deck.id);
  assert.equal(state.words.filter((w) => w.deckId === res.deck.id).length, 2);
});

test('导出词库：只含词条内容，不含本地进度/ID/星标，缺词库抛错', () => {
  const state = createDefaultState();
  const d1 = createDeck(state, '我的词库');
  const d2 = createDeck(state, '其他词库');
  const a = addWord(state, d1.id, {
    word: 'abandon',
    phonetic: '/x/',
    meaning: '放弃',
    example: 'example',
    forms: 'abandoned',
    synonyms: 'give up',
  });
  addWord(state, d1.id, { word: 'ability', meaning: '能力' });
  addWord(state, d2.id, { word: 'other', meaning: '其他' });
  state.progress[a.word.id] = { due: 1 };
  state.words.find((w) => w.id === a.word.id).starred = true;

  const obj = buildDeckExport(state, d1.id, 1234567890000);
  assert.equal(obj.format, DECK_SHARE_FORMAT);
  assert.equal(obj.version, DECK_SHARE_VERSION);
  assert.equal(obj.name, '我的词库');
  assert.equal(obj.wordCount, 2);
  assert.equal(obj.exportedAt, new Date(1234567890000).toISOString());
  assert.equal(obj.words.length, 2);
  assert.deepEqual(Object.keys(obj.words[0]).sort(), [
    'example',
    'forms',
    'meaning',
    'phonetic',
    'synonyms',
    'word',
  ]);
  assert.equal(obj.words[0].meaning, '放弃');
  assert.equal(obj.words.some((w) => w.word === 'other'), false);
  assert.equal(JSON.stringify(obj).includes('deckId'), false);
  assert.equal(JSON.stringify(obj).includes('progress'), false);
  assert.equal(isDeckShareObject(obj), true);
  assert.equal(isDeckShareObject({ name: 'x', words: [] }), false);
  assert.ok(exportDeckText(state, d1.id).includes('"wordCount": 2'));
  assert.throws(() => buildDeckExport(state, 'missing'), /词库不存在/);
});

test('备份：导出 → 解析 → 恢复，词库/进度/设置一致且今日队列重建', () => {
  const state = createDefaultState();
  seedSampleDeck(state, sample);
  const deck = state.decks[0];
  const w0 = state.words[0];
  const w1 = state.words[1];
  state.progress[w0.id] = { due: 123, interval: 3, ease: 2.5, reps: 2, lapses: 0, lastReviewAt: 100, graduated: false, answered: 2 };
  state.settings.dailyNew = 33;
  state.settings.reminderTime = '07:45';
  state.settings.activeDeckId = deck.id;
  state.stats.totalAnswered = 42;
  state.today = { date: 'old', queue: [{ wordId: w1.id }], studied: [w0.id] };
  const text = exportBackupText(state);
  const obj = JSON.parse(text);
  assert.equal(obj.app, BACKUP_APP);
  assert.ok(obj.decks && obj.words && obj.progress && obj.settings && obj.stats);
  assert.equal(obj.today.date, 'old');

  const restored = restoreFromBackup(obj);
  assert.equal(restored.decks.length, state.decks.length);
  assert.equal(restored.words.length, state.words.length);
  assert.equal(restored.progress[w0.id].interval, 3);
  assert.equal(restored.settings.dailyNew, 33);
  assert.equal(restored.settings.reminderTime, '07:45');
  assert.equal(restored.settings.reminderOn, true);
  assert.equal(restored.stats.totalAnswered, 42);
  assert.notEqual(restored.today.date, 'old');
  assert.equal(restored.today.doneNew, 0);

  assert.throws(() => restoreFromBackup({ foo: 1 }), /备份/);
});

test('normalizeState：损坏数据容错、孤儿进度移除、时间校验', () => {
  const state = normalizeState({
    decks: [{ id: 'd1', name: '  ' }],
    words: [
      { id: 'w1', deckId: 'd1', word: ' apple ', phonetic: null, meaning: 123 },
      { id: 'w2', deckId: 'nope', word: 'orphan' },
      { id: 'w3', deckId: 'd1' },
    ],
    progress: { w1: { ease: 99, interval: -5, answered: 2, due: 10 }, w2: { answered: 1 }, w3: { answered: 1 } },
    settings: { dailyNew: -3, dailyReview: 'abc', reminderTime: '25:99', activeDeckId: 'nope' },
    stats: null,
  });
  assert.equal(state.decks.length, 1);
  assert.ok(state.decks[0].name);
  assert.equal(state.words.length, 1);
  assert.equal(state.words[0].word, 'apple');
  assert.equal(state.words[0].meaning, '123');
  assert.equal(state.progress.w2, undefined);
  assert.equal(state.progress.w3, undefined);
  assert.equal(state.progress.w1.ease, 2.9);
  assert.equal(state.progress.w1.interval, 0);
  assert.equal(state.settings.activeDeckId, 'd1');
  assert.equal(state.settings.dailyNew, 20);
  assert.equal(state.settings.dailyReview, 80);
  assert.equal(state.settings.reminderTime, '20:00');
  assert.equal(state.settings.reminderOn, true);
  assert.equal(state.stats.totalAnswered, 0);
  // 正常时间应保留
  const ok = normalizeState({ settings: { reminderTime: '08:05' } });
  assert.equal(ok.settings.reminderTime, '08:05');
});

test('buildBackup 保存今日队列', () => {
  const state = createDefaultState();
  state.today = { date: 'x', queue: [], studied: [] };
  const b = buildBackup(state, 0);
  assert.deepEqual(b.today, state.today);
  assert.equal(b.app, BACKUP_APP);
});

test('normalizeState：旧版“太简单”毕业数据迁移为立即回到复习队列', () => {
  const now = Date.now();
  const state = normalizeState({
    decks: [{ id: 'd1', name: '词库' }],
    words: [{ id: 'w1', deckId: 'd1', word: 'apple', meaning: '苹果' }],
    progress: { w1: { graduated: true, due: null, interval: 21, ease: 2.8, reps: 5, answered: 5 } },
  });
  const p = state.progress.w1;
  assert.equal(p.graduated, false);
  assert.ok(p.due != null && p.due <= now);
  assert.equal(p.interval, 21);
});

test('normalizeState：旧存档按 ease 回填“太简单”标记，显式标记优先', () => {
  const state = normalizeState({
    decks: [{ id: 'd1', name: '词库' }],
    words: [
      { id: 'w1', deckId: 'd1', word: 'easy' },
      { id: 'w2', deckId: 'd1', word: 'normal' },
      { id: 'w3', deckId: 'd1', word: 'unmarked' },
    ],
    progress: {
      w1: { ease: 2.8, answered: 1, interval: 3 },
      w2: { ease: 2.5, answered: 1, interval: 1 },
      w3: { ease: 2.6, answered: 1, interval: 1, easy: false },
    },
  });
  assert.equal(state.progress.w1.easy, true);
  assert.equal(state.progress.w2.easy, false);
  assert.equal(state.progress.w3.easy, false);
});

test('旧版模拟日期迁移只执行一次，并保留剩余等待及重开快照', () => {
  const state = createDefaultState();
  const deck = createDeck(state, 'A');
  const { word } = addWord(state, deck.id, { word: 'test' });
  state.settings.shiftDays = 3;
  const now = new Date(2026, 11, 26, 10).getTime();
  const offset = 3 * 86400000;
  state.progress[word.id] = { answered: 1, due: now + 600000, lastReviewAt: now };
  state.today = { date:'2026-12-26', doneNew:1, studied:[word.id],
    queue:[{wordId:word.id, retry:true, verify:true, dueAt:now + 600000}],
    progressBefore:{[word.id]:{due:now}},
  };
  const migrated = normalizeState(state);
  assert.equal(migrated.settings.shiftDays, undefined);
  assert.equal(migrated.today.date, '2026-12-23');
  assert.equal(migrated.today.doneNew, 1);
  assert.equal(migrated.progress[word.id].due, now + 600000 - offset);
  assert.equal(migrated.today.queue[0].dueAt, now + 600000 - offset);
  assert.equal(migrated.today.progressBefore[word.id].due, now - offset);
  assert.equal(normalizeState(migrated).progress[word.id].due, now + 600000 - offset);
});

test('normalizeState：主题设置缺省为浅色，非法值回退浅色，合法值保留', () => {
  assert.equal(normalizeState({}).settings.theme, 'light');
  assert.equal(normalizeState({ settings: { theme: 'pink' } }).settings.theme, 'light');
  assert.equal(normalizeState({ settings: { theme: 'dark' } }).settings.theme, 'dark');
  assert.equal(normalizeState({ settings: { theme: 'system' } }).settings.theme, 'system');
  assert.equal(normalizeState({ settings: { theme: 'light' } }).settings.theme, 'light');
});

test('normalizeState：旧版抓取的近义词缓存会清空以便按新数据源重抓，示例词库保留', () => {
  const state = normalizeState({
    decks: [
      { id: 'deck_sample', name: '示例' },
      { id: 'deck_import', name: '导入' },
    ],
    words: [
      { id: 'w1', deckId: 'deck_sample', word: 'lover', synonyms: 'afficionado, buff' },
      { id: 'w2', deckId: 'deck_import', word: 'love', synonyms: 'buff' },
    ],
  });
  assert.equal(state.settings.synonymsVersion, 2);
  assert.equal(state.words.find((w) => w.id === 'w1').synonyms, 'afficionado, buff');
  assert.equal(state.words.find((w) => w.id === 'w2').synonyms, '');
  const again = normalizeState({
    decks: [{ id: 'deck_import', name: '导入' }],
    words: [{ id: 'w2', deckId: 'deck_import', word: 'love', synonyms: 'beloved, darling' }],
    settings: { synonymsVersion: 2 },
  });
  assert.equal(again.words[0].synonyms, 'beloved, darling');
});

test('normalizeState：保留今日重新开始所需的进度与统计快照', () => {
  const snap = {
    answered: 1,
    reps: 1,
    interval: 1,
    ease: 2.5,
    due: 1000,
    lastReviewAt: 500,
    graduated: false,
    lapses: 0,
  };
  const state = normalizeState({
    decks: [{ id: 'd1', name: '测试' }],
    words: [
      { id: 'w1', deckId: 'd1', word: 'alpha', meaning: '阿尔法' },
      { id: 'w2', deckId: 'd1', word: 'beta', meaning: '贝塔' },
    ],
    today: {
      date: '2026-12-16',
      queue: [],
      progressBefore: { w1: snap, gone: snap, w2: null },
      statsBefore: { totalAnswered: 4, streakDays: 2, lastStudyDate: '2026-12-15' },
    },
  });
  assert.deepEqual(state.today.progressBefore, { w1: snap, w2: null });
  assert.notEqual(state.today.progressBefore.w1, snap, '快照是独立拷贝');
  assert.deepEqual(state.today.statsBefore, { totalAnswered: 4, streakDays: 2, lastStudyDate: '2026-12-15' });
});

test('normalizeState：旧版存档没有快照时按今日队列补齐（新词删除进度、复习词回到今天）', () => {
  const state = normalizeState({
    decks: [{ id: 'd1', name: '测试' }],
    words: [
      { id: 'w1', deckId: 'd1', word: 'alpha', meaning: '阿尔法' },
      { id: 'w2', deckId: 'd1', word: 'beta', meaning: '贝塔' },
    ],
    progress: {
      w1: { answered: 1, reps: 1, interval: 1, ease: 2.5, due: 2000, lastReviewAt: 1000, graduated: false, lapses: 0 },
      w2: { answered: 2, reps: 2, interval: 3, ease: 2.5, due: 4000, lastReviewAt: 1000, graduated: false, lapses: 0 },
    },
    stats: { totalAnswered: 5, streakDays: 2, lastStudyDate: '2026-12-15' },
    today: {
      date: '2026-12-16',
      studied: ['w1', 'w2'],
      queue: [
        { qid: 1, wordId: 'w1', type: 'new', done: true, counted: true },
        { qid: 2, wordId: 'w2', type: 'review', done: true, counted: true },
      ],
    },
  });
  assert.equal(state.today.progressBefore.w1, null, '今天新学的词变回新词');
  assert.equal(state.today.progressBefore.w2.answered, 2);
  assert.equal(state.today.progressBefore.w2.due, new Date('2026-12-16T00:00:00').getTime() - 1000);
  assert.equal(state.today.statsBefore.totalAnswered, 3, '按今日已作答项扣减累计作答');
  assert.equal(state.today.statsBefore.streakDays, 2);
});

test('读取本机快照时拒绝损坏、重复、缺失和高版本数据', () => {
  const s = createDefaultState();
  const deck = createDeck(s, 'A');
  const {word} = addWord(s, deck.id, {word:'hello'});
  assert.equal(readSnapshot(JSON.stringify(s)).words[0].word, 'hello');
  for (const raw of ['{broken', '{}', {...s,version:999}, {...s,progress:{[word.id]:null}},
    {...s,decks:[]}, {...s,words:[word,word]}]) {
    assert.throws(() => readSnapshot(raw));
  }
  assert.throws(() => restoreFromBackup({...s,decks:[]}));
});
