// 本地状态、词库/单词增删改、备份导出与恢复
import { DAY_MS, EASE_DEFAULT, MIN_RETRY_MS, dayStr, newProgress, startOfDay } from './srs.js';
import translations from './example-zh.json' with { type: 'json' };
import { freshToday, makeItem, resumeDay } from './queue.js';

// 译文按完整原句索引，旧版存档无须重写。自定义译文优先。
export function exampleZh(word) {
  const en = String(word.example || '').trim();
  if (!en) return '';
  const custom = String(word.exampleZh || '').trim();
  return custom || (Object.hasOwn(translations, en) ? translations[en] : '');
}

export const STORAGE_KEY = 'wordReciter.v1';
export const BACKUP_APP = 'word-reciter';
export const BACKUP_VERSION = 1;
export const DECK_SHARE_FORMAT = 'word-reciter-deck';
export const DECK_SHARE_VERSION = 1;

let idCounter = 0;
export function uid(prefix = 'id') {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function defaultSettings() {
  return {
    dailyNew: 20,
    dailyNewUnlimited: false,
    dailyReview: 80,
    dailyReviewUnlimited: false,
    groupSize: 10,
    activeDeckId: null,
    reminderTime: '20:00',
    reminderOn: true,
    theme: 'light',
    onboarded: false,
    synonymsVersion: 2,
  };
}

export function defaultStats() {
  return { totalAnswered: 0, streakDays: 0, lastStudyDate: null };
}

export function createDefaultState() {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    decks: [],
    words: [],
    progress: {},
    settings: defaultSettings(),
    stats: defaultStats(),
    today: null,
    otherDays: [],
  };
}

export function activeDeck(state) {
  return state.decks.find((d) => d.id === state.settings.activeDeckId) || null;
}

/** 生成示例词库（仅在没有词库时） */
export function seedSampleDeck(state, sample) {
  if (state.decks.length || !sample || !Array.isArray(sample.words)) return null;
  const now = Date.now();
  const deck = { id: 'deck_sample', name: sample.name || '示例词库', createdAt: now };
  state.decks.push(deck);
  for (const w of sample.words) {
    state.words.push({
      id: uid('w'),
      deckId: deck.id,
      word: String(w.word || '').trim(),
      phonetic: String(w.phonetic || '').trim(),
      meaning: String(w.meaning || '').trim(),
      example: String(w.example || '').trim(),
      ...(w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {}),
      forms: String(w.forms || '').trim(),
      synonyms: String(w.synonyms || '').trim(),
      starred: false,
      createdAt: now,
    });
  }
  state.settings.activeDeckId = deck.id;
  return deck;
}

/**
 * 升级时给已有的示例词库补齐新增的示例单词（按单词去重，保留已有词条、id 与学习进度）。
 * 返回新增的词条数量。
 */
export function syncSampleDeck(state, sample) {
  if (!state || !sample || !Array.isArray(sample.words)) return 0;
  const deck = state.decks.find((d) => d.id === 'deck_sample');
  if (!deck) return 0;
  const existing = new Map(
    state.words
      .filter((w) => w.deckId === deck.id)
      .map((w) => [String(w.word || '').trim().toLowerCase(), w]),
  );
  const now = Date.now();
  let added = 0;
  for (const w of sample.words) {
    const word = String(w.word || '').trim();
    if (!word) continue;
    const key = word.toLowerCase();
    const cur = existing.get(key);
    if (cur) {
      // 老版本词条没有近义词/词形：补上（不覆盖已有内容）
      if (!cur.forms && w.forms) cur.forms = String(w.forms).trim();
      if (!cur.synonyms && w.synonyms) cur.synonyms = String(w.synonyms).trim();
      continue;
    }
    const entry = {
      id: uid('w'),
      deckId: deck.id,
      word,
      phonetic: String(w.phonetic || '').trim(),
      meaning: String(w.meaning || '').trim(),
      example: String(w.example || '').trim(),
      ...(w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {}),
      forms: String(w.forms || '').trim(),
      synonyms: String(w.synonyms || '').trim(),
      starred: false,
      createdAt: now,
    };
    existing.set(key, entry);
    state.words.push(entry);
    added += 1;
  }
  return added;
}

export function createDeck(state, name) {
  const clean = String(name || '').trim() || `新词库 ${state.decks.length + 1}`;
  const deck = { id: uid('deck'), name: clean, createdAt: Date.now() };
  state.decks.push(deck);
  if (!state.settings.activeDeckId) state.settings.activeDeckId = deck.id;
  return deck;
}

export function findWordByText(state, deckId, word) {
  const key = String(word || '').trim().toLowerCase();
  return state.words.find((w) => w.deckId === deckId && w.word.trim().toLowerCase() === key) || null;
}

export function addWord(state, deckId, fields) {
  const word = {
    id: uid('w'),
    deckId,
    word: String(fields.word || '').trim(),
    phonetic: String(fields.phonetic || '').trim(),
    meaning: String(fields.meaning || '').trim(),
    example: String(fields.example || '').trim(),
    exampleZh: String(fields.exampleZh || '').trim(),
    forms: String(fields.forms || '').trim(),
    synonyms: String(fields.synonyms || '').trim(),
    starred: !!fields.starred,
    createdAt: Date.now(),
  };
  if (!word.word) return { ok: false, error: '单词不能为空' };
  state.words.push(word);
  return { ok: true, word };
}

export function updateWord(state, wordId, patch) {
  const w = state.words.find((x) => x.id === wordId);
  if (!w) return null;
  if (patch.example != null && String(patch.example).trim() !== w.example &&
      (patch.exampleZh == null || patch.exampleZh.trim() === exampleZh(w))) {
    patch = { ...patch, exampleZh: '' };
  }
  for (const k of ['word', 'phonetic', 'meaning', 'example', 'exampleZh', 'forms', 'synonyms']) {
    if (patch[k] != null) w[k] = String(patch[k]).trim();
  }
  if (patch.starred != null) w.starred = !!patch.starred;
  return w;
}

export function deleteWord(state, wordId) {
  state.words = state.words.filter((w) => w.id !== wordId);
  delete state.progress[wordId];
  if (state.today) {
    if (state.today.drill) {
      state.today.drill.ids = state.today.drill.ids.filter(id => id !== wordId);
      if (!state.today.drill.ids.length) state.today.drill = null;
    }
    state.today.queue = state.today.queue.filter((it) => it.wordId !== wordId);
    state.today.studied = state.today.studied.filter((id) => id !== wordId);
  }
}

export function deleteDeck(state, deckId) {
  const removed = new Set(state.words.filter((w) => w.deckId === deckId).map((w) => w.id));
  state.decks = state.decks.filter((d) => d.id !== deckId);
  state.words = state.words.filter((w) => w.deckId !== deckId);
  for (const id of removed) delete state.progress[id];
  if (state.today) {
    state.otherDays = (state.otherDays || []).filter(day => day.deckId !== deckId);
    state.today.queue = state.today.queue.filter((it) => !removed.has(it.wordId));
    state.today.studied = state.today.studied.filter((id) => !removed.has(id));
  }
  if (state.today?.deckId === deckId) state.today = null;
  if (state.settings.activeDeckId === deckId || !state.decks.some((d) => d.id === state.settings.activeDeckId)) {
    state.settings.activeDeckId = state.decks[0]?.id || null;
  }
}

export function renameDeck(state, deckId, name) {
  const d = state.decks.find((x) => x.id === deckId);
  if (d) d.name = String(name || '').trim() || d.name;
  return d;
}

/** 导入词库：新建一个词库并写入去重后的单词 */
export function importDeck(state, name, words) {
  const deck = createDeck(state, name);
  const seen = new Set();
  let added = 0;
  let skipped = 0;
  for (const w of words) {
    const key = String(w.word || '').trim().toLowerCase();
    if (!key) continue;
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    state.words.push({
      id: uid('w'),
      deckId: deck.id,
      word: String(w.word || '').trim(),
      phonetic: String(w.phonetic || '').trim(),
      meaning: String(w.meaning || '').trim(),
      example: String(w.example || '').trim(),
      ...(w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {}),
      forms: String(w.forms || '').trim(),
      synonyms: String(w.synonyms || '').trim(),
      starred: !!w.starred,
      createdAt: Date.now(),
    });
    added += 1;
  }
  state.settings.activeDeckId = deck.id;
  return { deck, added, skipped };
}

/**
 * 导出单个词库为可分享对象：只包含词库名与词条内容（不含本地 id、学习进度与星标）。
 * 接收方导入时会新建词库，不会影响双方已有的学习进度。
 */
export function buildDeckExport(state, deckId, now = Date.now()) {
  const deck = state.decks.find((d) => d.id === deckId);
  if (!deck) throw new Error('词库不存在');
  const words = state.words
    .filter((w) => w.deckId === deckId)
    .map((w) => ({
      word: String(w.word || '').trim(),
      phonetic: String(w.phonetic || '').trim(),
      meaning: String(w.meaning || '').trim(),
      example: String(w.example || '').trim(),
      ...(exampleZh(w) ? { exampleZh: exampleZh(w) } : {}),
      forms: String(w.forms || '').trim(),
      synonyms: String(w.synonyms || '').trim(),
    }))
    .filter((w) => w.word);
  return {
    format: DECK_SHARE_FORMAT,
    version: DECK_SHARE_VERSION,
    name: deck.name,
    exportedAt: new Date(now).toISOString(),
    wordCount: words.length,
    words,
  };
}

export function exportDeckText(state, deckId, now = Date.now()) {
  return JSON.stringify(buildDeckExport(state, deckId, now), null, 2);
}

export function isDeckShareObject(obj) {
  return !!(obj && typeof obj === 'object' && obj.format === DECK_SHARE_FORMAT && Array.isArray(obj.words));
}

function normalizeRecall(r) {
  if (!r || typeof r.date !== 'string' || typeof r.correct !== 'boolean' ||
      ![r.hits, r.attempts, r.forgotten].every(n => Number.isSafeInteger(n) && n >= 0) ||
      r.attempts < 1 || r.hits + r.forgotten > r.attempts) return {};
  const recall = { date: r.date, correct: r.correct, hits: r.hits, attempts: r.attempts, forgotten: r.forgotten };
  for (const kind of ['new', 'review']) {
    const counts = r[kind];
    if (!counts || !Number.isSafeInteger(counts.attempts) || !Number.isSafeInteger(counts.hits) ||
        counts.hits < 0 || counts.attempts < counts.hits || counts.attempts > r.attempts) continue;
    recall[kind] = { attempts: counts.attempts, hits: counts.hits };
    if (r.kind === kind) recall.kind = kind;
  }
  return { recall };
}

export function normalizeProgress(p) {
  const base = newProgress();
  if (!p || typeof p !== 'object') return base;
  const ease = Number.isFinite(p.ease) ? Math.min(2.9, Math.max(1.3, p.ease)) : EASE_DEFAULT;
  return {
    ...normalizeRecall(p.recall),
    due: typeof p.due === 'number' ? p.due : null,
    interval: Number.isFinite(p.interval) ? Math.max(0, p.interval) : 0,
    ease,
    reps: Number.isFinite(p.reps) ? p.reps : 0,
    lapses: Number.isFinite(p.lapses) ? p.lapses : 0,
    lastReviewAt: typeof p.lastReviewAt === 'number' ? p.lastReviewAt : null,
    graduated: !!p.graduated,
    answered: Number.isFinite(p.answered) ? p.answered : 0,
    // 旧存档没有 easy 字段：只有“太简单”会提高 ease，因此用 ease > 默认值 回填标记
    easy: typeof p.easy === 'boolean' ? p.easy : ease > EASE_DEFAULT + 0.0001,
  };
}

export function normalizeState(raw) {
  const state = createDefaultState();
  if (!raw || typeof raw !== 'object') return state;

  const decks = Array.isArray(raw.decks) ? raw.decks : [];
  const words = Array.isArray(raw.words) ? raw.words : [];
  state.decks = decks
    .filter((d) => d && typeof d === 'object')
    .map((d, i) => ({
      id: String(d.id || `deck_${i}`),
      name: String(d.name || `词库 ${i + 1}`).trim() || `词库 ${i + 1}`,
      createdAt: Number.isFinite(d.createdAt) ? d.createdAt : Date.now(),
    }));
  const deckIds = new Set(state.decks.map((d) => d.id));
  state.words = words
    .filter((w) => w && typeof w === 'object' && w.word && deckIds.has(String(w.deckId)))
    .map((w, i) => ({
      id: String(w.id || `w_${i}`),
      deckId: String(w.deckId),
      word: String(w.word).trim(),
      phonetic: String(w.phonetic || '').trim(),
      meaning: String(w.meaning || '').trim(),
      example: String(w.example || '').trim(),
      ...(w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {}),
      forms: String(w.forms || '').trim(),
      synonyms: String(w.synonyms || '').trim(),
      starred: !!w.starred,
      createdAt: Number.isFinite(w.createdAt) ? w.createdAt : Date.now(),
    }));

  const wordIds = new Set(state.words.map((w) => w.id));
  const progress = {};
  if (raw.progress && typeof raw.progress === 'object') {
    for (const [id, p] of Object.entries(raw.progress)) {
      if (wordIds.has(id)) progress[id] = normalizeProgress(p);
    }
  }
  state.progress = progress;
  // 迁移旧数据：旧版“太简单”会永久毕业（graduated=true, due=null）；新版改为仍按间隔复习
  const now = Date.now();
  for (const p of Object.values(progress)) {
    if (!p.graduated) continue;
    p.graduated = false;
    if (p.due == null) {
      // 迁移后立即到期：升级后马上重新出现在复习队列里，而不是再等一个间隔
      p.due = startOfDay(now);
    }
  }

  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  // 近义词来源升级（v1.7.2）：旧版 Datamuse 原始结果会混入跨义项/罕见近义词
  // （如 lover → buff）。清掉非示例词库里旧缓存的近义词，学习时按新的过滤规则重新抓取。
  const synVer = Number.isFinite(Number(s.synonymsVersion)) ? Number(s.synonymsVersion) : 0;
  if (synVer < 2) {
    for (const w of state.words) {
      if (w.deckId !== 'deck_sample') w.synonyms = '';
    }
  }
  const normLimit = (v, def) => {
    if (v == null || String(v).trim() === '') return def;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : def;
  };
  const validTime = (v) => {
    const m = /^(\d{2}):(\d{2})$/.exec(String(v || ''));
    return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
  };
  state.settings = {
    ...defaultSettings(),
    dailyNew: normLimit(s.dailyNew, 20),
    dailyNewUnlimited: !!s.dailyNewUnlimited,
    dailyReview: normLimit(s.dailyReview, 80),
    dailyReviewUnlimited: !!s.dailyReviewUnlimited,
    groupSize: Math.min(100, Math.max(1, normLimit(s.groupSize, 10) || 10)),
    activeDeckId: deckIds.has(s.activeDeckId) ? s.activeDeckId : state.decks[0]?.id || null,
    reminderTime: validTime(s.reminderTime) ? s.reminderTime : '20:00',
    reminderOn: s.reminderOn !== false,
    theme: s.theme === 'dark' || s.theme === 'system' || s.theme === 'light' ? s.theme : 'light',
    onboarded: !!s.onboarded,
    synonymsVersion: 2,
  };

  const st = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  state.stats = {
    totalAnswered: Number.isFinite(st.totalAnswered) ? Math.max(0, st.totalAnswered) : 0,
    streakDays: Number.isFinite(st.streakDays) ? Math.max(0, st.streakDays) : 0,
    lastStudyDate: typeof st.lastStudyDate === 'string' ? st.lastStudyDate : null,
  };

  const owners = new Map(state.words.map(w => [w.id, w.deckId]));
  function readDay(saved, deckId, legacy = false) {
    const belongs = id => legacy ? wordIds.has(id) : owners.get(id) === deckId;
    const t = freshToday(String(saved.date || dayStr(Date.now())));
    t.totalReview = Number(saved.totalReview) || 0;
    t.totalNew = Number(saved.totalNew) || 0;
    t.doneReview = Number(saved.doneReview) || 0;
    t.doneNew = Number(saved.doneNew) || 0;
    t.seconds = Number(saved.seconds) || 0;
    t.studied = Array.isArray(saved.studied) ? saved.studied.filter((id) => belongs(id)) : [];
    t.seq = Number(saved.seq) || 1;
    t.extraRound = !!saved.extraRound;
    t.progressBefore = {};
    const rawBefore = saved.progressBefore;
    if (rawBefore && typeof rawBefore === 'object' && !Array.isArray(rawBefore)) {
      for (const [wid, prev] of Object.entries(rawBefore)) {
        if (!belongs(wid)) continue;
        t.progressBefore[wid] = prev && typeof prev === 'object' ? { ...prev } : null;
      }
    }
    const rawStatsBefore = saved.statsBefore;
    t.statsBefore =
      rawStatsBefore && typeof rawStatsBefore === 'object'
        ? {
            totalAnswered: Number.isFinite(rawStatsBefore.totalAnswered) ? Math.max(0, rawStatsBefore.totalAnswered) : 0,
            streakDays: Number.isFinite(rawStatsBefore.streakDays) ? Math.max(0, rawStatsBefore.streakDays) : 0,
            lastStudyDate: typeof rawStatsBefore.lastStudyDate === 'string' ? rawStatsBefore.lastStudyDate : null,
          }
        : null;
    const readItems = items => (Array.isArray(items) ? items : [])
      .filter((it) => it && belongs(it.wordId))
      .map((it) => ({
        qid: Number.isFinite(it.qid) ? it.qid : t.seq++,
        wordId: it.wordId,
        type: it.type === 'new' ? 'new' : 'review',
        added: !!it.added,
        retry: !!it.retry,
        counted: it.counted !== false,
        done: !!it.done,
        early: !!it.early,
        verify: !!it.verify,
        dueAt: it.retry && !it.verify ? null : Number.isFinite(it.dueAt) ? it.dueAt : null,
        doneAt: typeof it.doneAt === 'number' ? it.doneAt : null,
        dropped: !!it.dropped,
        group: Number.isFinite(it.group) ? it.group : 0,
      }));
    t.queue = readItems(saved.queue);
    if (legacy) t.parked = readItems(saved.parked).filter(it => (it.retry || it.added) && !it.done);
    for (const item of t.queue) t.seq = Math.max(t.seq, item.qid + 1);
    // 旧版存档没有今日快照：按今日队列里的作答记录补一份快照，
    // 让升级后「重新开始今天的学习」仍能回到今天第一个词
    const hasSnapshot = Object.prototype.hasOwnProperty.call(saved, 'progressBefore');
    if (!hasSnapshot && t.studied.length) {
      const todayStart = new Date(`${t.date}T00:00:00`).getTime();
      const dueToday = Number.isFinite(todayStart) ? todayStart - 1000 : 0;
      for (const wid of t.studied) {
        const p = state.progress[wid];
        const item = t.queue.find((it) => it.wordId === wid && !it.retry) || null;
        if (item && item.early) {
          // 提前复习答“我认识”不改进度，原样保留即可
          t.progressBefore[wid] = p && typeof p === 'object' ? { ...p } : null;
        } else if (item && item.type === 'new') {
          t.progressBefore[wid] = null;
        } else if (item && item.type === 'review') {
          t.progressBefore[wid] = p && typeof p === 'object' ? { ...p, due: dueToday, graduated: false } : null;
        } else {
          // 当天重建过队列、原项已不在队列中：按作答次数推断新词 / 复习词
          const isReview = p && typeof p === 'object' && (p.answered || 0) >= 2;
          t.progressBefore[wid] = isReview ? { ...p, due: dueToday, graduated: false } : null;
        }
      }
      const answeredToday = t.queue.filter((it) => it.done && (it.counted || it.retry)).length;
      t.statsBefore = {
        totalAnswered: Math.max(0, (state.stats.totalAnswered || 0) - answeredToday),
        streakDays: state.stats.streakDays || 0,
        lastStudyDate: state.stats.lastStudyDate || null,
      };
    }
    t.deckId = deckId;
    t.answers = Number.isSafeInteger(saved.answers) ? Math.max(0, saved.answers) : t.doneNew + t.doneReview;
    t.planKey = typeof saved.planKey === 'string' ? saved.planKey : null;
    if (Number.isInteger(saved.summaryGroup) && t.queue.some(it => it.group === saved.summaryGroup && it.done)) {
      t.summaryGroup = saved.summaryGroup;
    }
    if (Array.isArray(saved.drill?.ids)) {
      const ids = [...new Set(saved.drill.ids.filter(belongs))];
      const total = Math.max(ids.length, Number(saved.drill.total) || 0);
      if (ids.length) t.drill = { ids, total };
    }
    return t;
  }

  const active = state.settings.activeDeckId;
  if (raw.today && typeof raw.today === 'object') {
    const legacy = !raw.today.deckId;
    state.today = readDay(raw.today, active, legacy);
    if (legacy) splitLegacyDay(state, owners);
    const seen = new Set([active]);
    for (const day of Array.isArray(raw.otherDays) ? raw.otherDays : []) {
      if (!deckIds.has(day?.deckId) || seen.has(day.deckId) || day.date !== state.today.date) continue;
      state.otherDays.push(readDay(day, day.deckId));
      seen.add(day.deckId);
    }
  }
  // 旧版按偏移后的钟表写入到期时间。恢复真实时间时保留原来的剩余等待时长。
  if (Number.isFinite(s.shiftDays) && s.shiftDays >= 1) {
    const offset = Math.min(3650, Math.floor(s.shiftDays)) * DAY_MS;
    const moveBack = (record, key) => {
      if (Number.isFinite(record?.[key])) record[key] -= offset;
    };
    for (const p of Object.values(progress)) {
      moveBack(p, 'due');
      moveBack(p, 'lastReviewAt');
    }
    for (const t of [state.today, ...state.otherDays].filter(Boolean)) {
      for (const p of Object.values(t.progressBefore)) {
        moveBack(p, 'due');
        moveBack(p, 'lastReviewAt');
      }
      const oldDate = Date.parse(t.date + 'T12:00:00');
      if (Number.isFinite(oldDate)) t.date = dayStr(oldDate - offset);
      for (const item of t.queue) {
        moveBack(item, 'dueAt');
        moveBack(item, 'doneAt');
      }
    }
  }
  return state;
}

// 本机存档须先校验再迁移，避免把格式异常的数据静默归一化成空词库。
export function readSnapshot(raw) {
  if (typeof raw === 'string') raw = JSON.parse(raw);
  if (!raw || !Array.isArray(raw.words) || !Array.isArray(raw.decks) ||
      !raw.progress || typeof raw.progress !== 'object' || Array.isArray(raw.progress) ||
      Object.values(raw.progress).some(p => !p || typeof p !== 'object' || Array.isArray(p)) ||
      (raw.app && raw.app !== BACKUP_APP) || raw.version > BACKUP_VERSION) {
    throw new Error('无法识别存档格式');
  }
  const state = normalizeState(raw);
  if (state.words.length !== raw.words.length || state.decks.length !== raw.decks.length ||
      new Set(state.words.map(w => w.id)).size !== state.words.length ||
      new Set(state.decks.map(d => d.id)).size !== state.decks.length ||
      Object.keys(state.progress).length !== Object.keys(raw.progress).length) {
    throw new Error('存档中的词库或进度不完整');
  }
  return state;
}

/** 完整备份包含各词库当天的卡片、计数和重测时间。 */
export function buildBackup(state, now = Date.now()) {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date(now).toISOString(),
    decks: state.decks,
    words: state.words,
    progress: state.progress,
    settings: state.settings,
    stats: state.stats,
    today: state.today,
    otherDays: state.otherDays,
  };
}

export function exportBackupText(state, now = Date.now()) {
  return JSON.stringify(buildBackup(state, now), null, 2);
}

export function isBackupObject(obj) {
  return !!(
    obj &&
    typeof obj === 'object' &&
    (obj.app === BACKUP_APP ||
      (Array.isArray(obj.decks) && Array.isArray(obj.words) && obj.progress && typeof obj.progress === 'object'))
  );
}

/** 当日恢复原队列，旧格式或跨日备份按当前日期重新排队。 */
export function restoreFromBackup(obj, now = Date.now()) {
  if (!isBackupObject(obj)) throw new Error('不是有效的备份文件');
  if (!Array.isArray(obj.decks) || !Array.isArray(obj.words)) throw new Error('备份缺少词库数据');
  const state = readSnapshot(obj);
  resumeDay(state, now);
  state.settings.onboarded = true;
  return state;
}

export function stripBom(text) {
  return String(text || '').replace(/^\uFEFF/, '');
}

// v2.0.4 共用当天计数。按单词归属拆出旧队列，无法拆分的时间留给当时的当前词库。
function splitLegacyDay(state, owners) {
  const active = state.today;
  const days = new Map([[active.deckId, active]]);
  function ownerDay(id) {
    const deckId = owners.get(id);
    if (!days.has(deckId)) {
      const day = { ...freshToday(active.date), deckId, seq: active.seq };
      days.set(deckId, day);
      state.otherDays.push(day);
    }
    return days.get(deckId);
  }
  const items = [...active.queue, ...active.parked];
  delete active.parked;
  active.queue = [];
  for (const item of items) {
    const day = ownerDay(item.wordId);
    day.queue.push(item);
    day.seq = Math.max(day.seq, item.qid + 1);
  }
  for (const [id, prev] of Object.entries(active.progressBefore)) {
    const day = ownerDay(id);
    if (day === active) continue;
    day.progressBefore[id] = prev;
    delete active.progressBefore[id];
  }
  active.studied = active.studied.filter(id => {
    const day = ownerDay(id);
    if (day === active) return true;
    day.studied.push(id);
    return false;
  });
  for (const day of state.otherDays) {
    day.statsBefore = active.statsBefore;
    for (const [id, prev] of Object.entries(day.progressBefore)) {
      const field = prev ? 'doneReview' : 'doneNew';
      if (active[field] > 0) {
        active[field]--;
        day[field]++;
      }
      day.answers += Math.max(0, (state.progress[id]?.answered || 0) - (prev?.answered || 0));
    }
  }
  const answered = active.statsBefore ? state.stats.totalAnswered - active.statsBefore.totalAnswered : active.answers;
  active.answers = Math.max(0, answered - state.otherDays.reduce((sum, day) => sum + day.answers, 0));
}
