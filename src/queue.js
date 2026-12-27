// 今日队列、作答处理、统计（对 state 做受控修改）。
import {
  DAY_MS,
  MIN_RETRY_MS,
  applyAnswer,
  dayStr,
  endOfDay,
  startOfDay,
  wordStatus,
} from './srs.js';

export const LIMIT_UNLIMITED = Infinity;

export function freshToday(date) {
  return {
    date,
    queue: [],
    answers: 0,
    drill: null,
    totalReview: 0,
    totalNew: 0,
    doneReview: 0,
    doneNew: 0,
    seconds: 0,
    studied: [],
    seq: 1,
    extraRound: false,
    summaryGroup: null,
    // 重新开始今日学习用的快照：第一次作答前的单词进度与累计统计
    progressBefore: {},
    statsBefore: null,
  };
}

export function ensureToday(state, now) {
  const ds = dayStr(now);
  const id = state.settings.activeDeckId;
  state.otherDays ??= [];
  if (state.today?.date !== ds || state.today.deckId !== id) {
    state.otherDays = state.otherDays.filter(t => t.date === ds);
    if (state.today?.date === ds && state.today.deckId && state.decks.some(d => d.id === state.today.deckId)) {
      undoLog.delete(state.today);
      state.otherDays.push(state.today);
    }
    const index = state.otherDays.findIndex(t => t.deckId === id);
    state.today = index < 0 ? freshToday(ds) : state.otherDays.splice(index, 1)[0];
    state.today.deckId = id;
  }
  const t = state.today;
  t.queue = Array.isArray(t.queue) ? t.queue : [];
  t.studied = Array.isArray(t.studied) ? t.studied : [];
  t.totalReview = t.totalReview || 0;
  t.totalNew = t.totalNew || 0;
  t.doneReview = t.doneReview || 0;
  t.doneNew = t.doneNew || 0;
  t.seconds = t.seconds || 0;
  t.seq = t.seq || 1;
  t.summaryGroup = Number.isFinite(t.summaryGroup) ? t.summaryGroup : null;
  if (!t.progressBefore || typeof t.progressBefore !== 'object' || Array.isArray(t.progressBefore)) {
    t.progressBefore = {};
  }
  if (!t.statsBefore || typeof t.statsBefore !== 'object') t.statsBefore = null;
  return t;
}

export function makeItem(today, fields) {
  return {
    qid: today.seq++,
    wordId: fields.wordId,
    type: fields.type,
    added: !!fields.added,
    retry: !!fields.retry,
    verify: !!fields.verify,
    early: !!fields.early,
    counted: fields.counted !== false,
    done: false,
    dueAt: fields.dueAt == null ? null : fields.dueAt,
    group: Number.isFinite(fields.group) ? fields.group : 0,
  };
}

export function activeDeckWords(state) {
  const id = state.settings.activeDeckId;
  if (!id) return [];
  return state.words.filter((w) => w.deckId === id);
}

export function limitOf(value, unlimited) {
  if (unlimited) return LIMIT_UNLIMITED;
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.floor(n));
}

export function groupSizeOf(state) {
  const n = Number(state.settings.groupSize);
  return Number.isFinite(n) && n >= 1 ? Math.max(1, Math.floor(n)) : 10;
}

/**
 * 重建今日队列（保留已完成计数、已学单词与未完成的 10 分钟重试项）。
 * 修改设置（每日新词数/复习数）、切换词库、词库内容变化后都应调用。
 * earlyIds：可选，提前复习的单词 id 集合；未到原定日期的词也会排入，并标记 early。
 */
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 用固定种子洗牌：同一天（同一词库）重建队列时顺序保持稳定
export function shuffleWithSeed(list, seedStr) {
  const rng = mulberry32(hashSeed(seedStr));
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function planKey(state) {
  const s = state.settings;
  return [s.dailyNew, s.dailyNewUnlimited, s.dailyReview, s.dailyReviewUnlimited, s.groupSize].join('|');
}

// 同日恢复原卡片顺序，包括提前复习、加学、组末重学和延迟复测。
export function resumeDay(state, now) {
  const day = ensureToday(state, now);
  return day.planKey === planKey(state) ? day : rebuildQueue(state, now);
}

export function rebuildQueue(state, now, earlyIds = null) {
  const today = ensureToday(state, now);
  const deckWords = activeDeckWords(state);
  const deckWordIds = new Set(deckWords.map((w) => w.id));
  const studied = new Set(today.studied);

  const limNew = limitOf(state.settings.dailyNew, state.settings.dailyNewUnlimited);
  const limReview = limitOf(state.settings.dailyReview, state.settings.dailyReviewUnlimited);
  const remainNew = Math.max(0, (limNew === LIMIT_UNLIMITED ? Infinity : limNew) - today.doneNew);
  const remainReview = Math.max(0, (limReview === LIMIT_UNLIMITED ? Infinity : limReview) - today.doneReview);

  undoLog.delete(today);
  today.planKey = planKey(state);
  today.summaryGroup = null;
  const pending = today.queue.filter(it => it && (it.retry || it.added) && !it.done && deckWordIds.has(it.wordId));
  const pendingRetries = pending.filter(it => it.retry);
  const added = pending.filter(it => it.added && !it.retry);
  const addedReviews = added.filter(it => it.counted && it.type === 'review').length;
  const addedNew = added.filter(it => it.counted && it.type === 'new').length;

  if (!deckWords.length) {
    today.queue = [];
    today.totalReview = today.doneReview;
    today.totalNew = today.doneNew;
    return today;
  }

  const reserved = new Set(pending.map((it) => it.wordId));

  // 到期复习：今天之前/现在到期的、已学未毕业的、今天还没学过的词
  const reviewCandidates = deckWords
    .filter((w) => {
      if (studied.has(w.id) || reserved.has(w.id)) return false;
      const p = state.progress[w.id];
      if (!p || !p.answered || p.graduated) return false;
      return p.due != null && (p.due <= now || Boolean(earlyIds && earlyIds.has(w.id)));
    });

  const reviewLimit =
    remainReview === LIMIT_UNLIMITED
      ? reviewCandidates.length
      : Math.min(reviewCandidates.length, Math.max(0, remainReview - addedReviews));
  let reviewSelected;
  if (reviewLimit <= 0) {
    reviewSelected = [];
  } else {
    const recentFirst = reviewCandidates.slice().sort((a, b) => {
      const pa = state.progress[a.id] || {};
      const pb = state.progress[b.id] || {};
      return (pb.lastReviewAt || 0) - (pa.lastReviewAt || 0) || (pa.due || 0) - (pb.due || 0);
    });
    if (reviewLimit >= reviewCandidates.length) {
      reviewSelected = recentFirst;
    } else {
      const earliestFirst = reviewCandidates.slice().sort((a, b) => {
        const pa = state.progress[a.id] || {};
        const pb = state.progress[b.id] || {};
        return (pa.lastReviewAt || 0) - (pb.lastReviewAt || 0) || (pa.due || 0) - (pb.due || 0);
      });
      // 离今天越近（最近学/复习的）占多数名额；最早学过的保底约 25%（至少 1 个）
      const reserve =
        reviewLimit === 1
          ? 1
          : Math.min(Math.max(1, Math.floor(reviewLimit / 4)), reviewLimit - 1);
      const chosen = [];
      const chosenIds = new Set();
      for (const w of recentFirst) {
        if (chosen.length >= reviewLimit - reserve) break;
        chosen.push(w);
        chosenIds.add(w.id);
      }
      for (const w of earliestFirst) {
        if (chosen.length >= reviewLimit) break;
        if (chosenIds.has(w.id)) continue;
        chosen.push(w);
        chosenIds.add(w.id);
      }
      for (const w of recentFirst) {
        if (chosen.length >= reviewLimit) break;
        if (chosenIds.has(w.id)) continue;
        chosen.push(w);
        chosenIds.add(w.id);
      }
      reviewSelected = chosen;
    }
  }

  const reviewItems = reviewSelected
    .map((w) => {
      const p = state.progress[w.id];
      const early = Boolean(earlyIds && earlyIds.has(w.id) && p && p.due != null && p.due > now);
      return makeItem(today, {
        wordId: w.id,
        type: 'review',
        counted: true,
        early,
        dueAt: !early && p && p.due != null && p.due > now ? p.due : null,
      });
    });

  // 新词：从未作答过的词，按当天固定的随机序抽取
  const newCandidates = deckWords.filter((w) => {
    if (studied.has(w.id) || reserved.has(w.id)) return false;
    const p = state.progress[w.id];
    return !p || !p.answered;
  });
  const newOrdered = shuffleWithSeed(
    newCandidates,
    `${today.date}|${state.settings.activeDeckId || ''}|new`,
  );
  const newItems = newOrdered
    .slice(0, remainNew === LIMIT_UNLIMITED ? newOrdered.length : Math.max(0, remainNew - addedNew))
    .map((w) => makeItem(today, { wordId: w.id, type: 'new', counted: true, dueAt: null }));

  // 把本次要学的单词按“每组 N 个”分组：复习在前、新词在后，组号从 0 递增
  const groupSize = groupSizeOf(state);
  let groupIdx = 0;
  let inGroup = 0;
  const assignGroup = (it) => {
    if (inGroup >= groupSize) {
      groupIdx += 1;
      inGroup = 0;
    }
    it.group = groupIdx;
    inGroup += 1;
  };
  added.forEach(assignGroup);
  reviewItems.forEach(assignGroup);
  newItems.forEach(assignGroup);
  const lastGroup = Math.max(0, groupIdx);
  for (const it of pendingRetries) {
    if (it.verify) continue;
    it.dueAt = null;
    it.group = Number.isFinite(it.group) ? Math.min(Math.max(0, it.group), lastGroup) : lastGroup;
  }

  // 先复习、后新词；不认识的重试项仍放在队列末尾，
  // 选卡时按“组号优先、组内队列顺序”取出，所以重试会在本组最后出现，直到学会。
  today.queue = [...added, ...reviewItems, ...newItems, ...pendingRetries];
  today.totalReview = today.doneReview + addedReviews + reviewItems.length;
  today.totalNew = today.doneNew + addedNew + newItems.length;
  today.summaryGroup = null;
  return today;
}

export function pickNextItem(today, now, currentQid = null) {
  if (!today) return null;
  let best = null;
  let bestGroup = Infinity;
  let bestIdx = Infinity;
  today.queue.forEach((it, idx) => {
    if (!it || it.done) return;
    if (it.dueAt != null && it.dueAt > now) return;
    // 已展示的卡片保持到作答结束。到期复测优先于下一张普通卡片。
    const g = it.qid === currentQid ? -2 : it.verify ? -1 : (Number.isFinite(it.group) ? it.group : 0);
    if (g < bestGroup || (g === bestGroup && idx < bestIdx)) {
      best = it;
      bestGroup = g;
      bestIdx = idx;
    }
  });
  return best;
}

/** 某一组是否已经没有未完成的卡片（含该组的不认识重试卡） */
export function groupComplete(today, group) {
  if (!today) return true;
  return !today.queue.some((it) => it && !it.done && it.group === group);
}

export function pendingItems(today) {
  if (!today) return [];
  return today.queue.filter((it) => it && !it.done);
}

export function nextRetryAt(today) {
  let min = null;
  for (const it of pendingItems(today)) {
    if (it.dueAt != null && it.dueAt > 0) {
      if (min == null || it.dueAt < min) min = it.dueAt;
    }
  }
  return min;
}

// 把某一天记为“学习日”：连续天数按自然日衔接累加（同一天不重复计数）
export function advanceStudyDay(state, now) {
  const stats = state.stats;
  const ds = dayStr(now);
  if (stats.lastStudyDate !== ds) {
    const yesterday = dayStr(startOfDay(now) - DAY_MS);
    stats.streakDays = stats.lastStudyDate === yesterday ? (stats.streakDays || 0) + 1 : 1;
    stats.lastStudyDate = ds;
  }
  if (!stats.streakDays) stats.streakDays = 1;
}

function markStudy(state) {
  // 连续学习天数按设备自然日计算。
  advanceStudyDay(state, Date.now());
}

/** 在第一次真正改动记忆进度 / 累计统计之前，记录今天开始时的快照 */
function snapshotToday(state, today, wordId) {
  if (wordId) {
    if (!today.progressBefore || typeof today.progressBefore !== 'object') today.progressBefore = {};
    if (!Object.prototype.hasOwnProperty.call(today.progressBefore, wordId)) {
      const prev = state.progress[wordId];
      today.progressBefore[wordId] = prev && typeof prev === 'object' ? JSON.parse(JSON.stringify(prev)) : null;
    }
  }
  if (!today.statsBefore) {
    const first = state.otherDays.find(t => t.statsBefore)?.statsBefore;
    today.statsBefore = first ? { ...first } : {
      totalAnswered: state.stats.totalAnswered || 0,
      streakDays: state.stats.streakDays || 0,
      lastStudyDate: state.stats.lastStudyDate || null,
    };
  }
}

// 只保留本次会话最后一笔变更，不复制词库，也不撤销学习时长或收藏。
const undoLog = new WeakMap();

export function canUndo(state) {
  const t = state.today;
  const log = undoLog.get(t);
  return !!log && log.queue === t.queue && log.deck === state.settings.activeDeckId;
}

export function undoAnswer(state, now) {
  const t = state.today;
  if (!canUndo(state) || t.date !== dayStr(now)) return false;
  const log = undoLog.get(t);
  const id = log.item.wordId;
  t.queue.length = log.length;
  t.queue[log.index] = log.item;
  t.studied.length = log.studied;
  Object.assign(t, log.counters);
  if (!log.hadSnapshot) delete t.progressBefore[id];
  if (log.progress) state.progress[id] = log.progress;
  else delete state.progress[id];
  state.stats = log.stats;
  undoLog.delete(t);
  return true;
}

/**
 * 作答一张卡片。
 * action: 'know' | 'unknown' | 'easy'
 */
export function answerCard(state, qid, action, now) {
  const today = ensureToday(state, now);
  const item = today.queue.find((it) => it && it.qid === qid && !it.done);
  if (!item) return { ok: false, error: '卡片已处理或不存在' };
  if (!['know', 'unknown', 'easy'].includes(action)) return { ok: false, error: '未知操作' };

  const word = state.words.find((w) => w.id === item.wordId);
  if (!word || (item.dueAt != null && item.dueAt > now)) return { ok: false, error: '暂不可作答' };
  const { seq, doneNew, doneReview, totalNew, totalReview, summaryGroup, statsBefore } = today;
  undoLog.set(today, {
    deck: state.settings.activeDeckId, queue: today.queue, length: today.queue.length,
    index: today.queue.indexOf(item), item: { ...item }, studied: today.studied.length,
    counters: { seq, doneNew, doneReview, totalNew, totalReview, summaryGroup, statsBefore, answers: today.answers },
    hadSnapshot: Object.prototype.hasOwnProperty.call(today.progressBefore, word.id),
    progress: state.progress[word.id], stats: { ...state.stats },
  });
  item.done = true;
  item.doneAt = now;

  if (item.counted && !item.retry) {
    if (item.type === 'new') {
      today.doneNew += 1;
      today.totalNew = Math.max(today.totalNew, today.doneNew);
    } else {
      today.doneReview += 1;
      today.totalReview = Math.max(today.totalReview, today.doneReview);
    }
  }
  if (item.counted && !today.studied.includes(item.wordId)) today.studied.push(item.wordId);

  // 再来一轮属于纯练习：不改变记忆进度，也不增加统计（重试卡仍需正常更新进度）
  if (!item.counted && !item.retry) {
    if (item.added && action === 'unknown') {
      today.queue.push(makeItem(today, item));
    }
    return { ok: true, item, word, progress: state.progress[item.wordId] || null, retryAt: null };
  }
  today.answers++;
  // 提前答对只累计作答次数，避免在同一天反复推迟到期日。
  if (item.early && action !== 'unknown') {
    snapshotToday(state, today, word.id);
    const prev = state.progress[word.id];
    const progress = { ...prev, answered: (prev.answered || 0) + 1 };
    state.progress[word.id] = progress;
    state.stats.totalAnswered++;
    markStudy(state);
    return { ok: true, item, word, progress, retryAt: null };
  }

  let progress = null;
  let retryAt = null;
  if (word) {
    snapshotToday(state, today, item.wordId);
    const prev = state.progress[item.wordId];
    // 复测通过不再跳一档。组内连续答错也只算一次遗忘。
    if (item.verify && action !== 'unknown') {
      progress = { ...prev, answered: prev.answered + 1, lastReviewAt: now };
    } else if (item.retry && !item.verify && action === 'unknown' && prev) {
      progress = { ...prev, answered: prev.answered + 1, lastReviewAt: now, due: now + MIN_RETRY_MS };
    } else {
      progress = applyAnswer(prev, item.retry && action === 'easy' ? 'know' : action, now);
    }
    // 每词每天只记录第一次正式作答。只对到期复习累计遗忘天数。
    if (item.counted && !item.retry && !item.early && prev?.recall?.date !== today.date) {
      const last = prev?.recall;
      const correct = action !== 'unknown';
      const kind = item.type === 'new' ? 'new' : 'review';
      const category = last?.[kind];
      progress.recall = {
        ...last, date: today.date, correct, kind,
        [kind]: {
          attempts: (category?.attempts || 0) + 1,
          hits: (category?.hits || 0) + Number(correct),
        },
        attempts: (last?.attempts || 0) + 1,
        hits: (last?.hits || 0) + Number(correct),
        forgotten: (last?.forgotten || 0) + Number(!correct && item.type === 'review'),
      };
    }
    state.progress[item.wordId] = progress;
    state.stats.totalAnswered = (state.stats.totalAnswered || 0) + 1;
    markStudy(state);
    // 不认识：放到本组最后重学，直到答“我认识”为止（重试卡再答错也继续重排）
    if (action === 'unknown') {
      const retry = makeItem(today, {
        wordId: item.wordId,
        type: 'review',
        retry: true,
        counted: false,
        dueAt: null,
        group: item.group,
      });
      today.queue.push(retry);
    } else if (item.retry && !item.verify && dayStr(now + MIN_RETRY_MS) === today.date) {
      // 单独分组，避免阻塞普通小结。跨午夜由次日正常复习接手。
      retryAt = now + MIN_RETRY_MS;
      today.queue.push(makeItem(today, {
        wordId: item.wordId, type: 'review', retry: true, verify: true,
        counted: false, dueAt: retryAt, group: Number.MAX_SAFE_INTEGER,
      }));
    }
  }
  return { ok: true, item, word, progress, retryAt };
}

/** 再来一轮：把今天学过的词再排一轮，不重复计入今日复习/新词计数 */
export function startExtraRound(state, now) {
  const today = ensureToday(state, now);
  if (today.queue.some(it => it.retry && !it.done)) return false;
  const deckIds = new Set(activeDeckWords(state).map((w) => w.id));
  const ids = [...new Set(today.studied)].filter(
    (id) => deckIds.has(id) && state.words.some((w) => w.id === id),
  );
  if (!ids.length) return false;
  const groupSize = groupSizeOf(state);
  today.queue = ids.map((id, i) =>
    makeItem(today, {
      wordId: id,
      type: 'review',
      retry: false,
      counted: false,
      dueAt: null,
      group: Math.floor(i / groupSize),
    }),
  );
  today.summaryGroup = null;
  today.extraRound = true;
  return true;
}

/** 放弃等待中的 10 分钟重试项 */
export function dropPendingRetries(state, now) {
  const today = ensureToday(state, now);
  undoLog.delete(today);
  for (const it of today.queue) {
    if (it && !it.done && it.retry) {
      it.done = true;
      it.doneAt = now;
      it.dropped = true;
    }
  }
}

/**
 * 提前复习：把当前词库中所有已学未毕业的单词（含今天刚学过、已复习过的词）
 * 重新排入今日复习队列，不改动原定到期日与间隔；提前到场且未到原定日期的词
 * 标记 early，作答“我认识”时不会推进间隔（避免同一天反复提前复习把词越推越远）。
 * 返回排入的单词数量（0 表示没有已学词）。
 */
export function advanceReviews(state, now) {
  const today = ensureToday(state, now);
  const deckIds = new Set(activeDeckWords(state).map((w) => w.id));
  const eligible = new Set();
  const early = new Set();
  for (const w of state.words) {
    if (!deckIds.has(w.id)) continue;
    const p = state.progress[w.id];
    if (!p || !p.answered || p.graduated) continue;
    eligible.add(w.id);
    if (p.due == null || p.due > now) early.add(w.id);
  }
  if (!eligible.size) return 0;
  // 今天学过的词原本不再出现在今日队列；提前复习时全部放行，以“复习”身份重排
  today.studied = today.studied.filter((id) => !eligible.has(id));
  rebuildQueue(state, now, early);
  return eligible.size;
}

/** 清空并重建今日队列（会重置今日计数；学习进度保留） */
export function resetToday(state, now) {
  state.today = freshToday(dayStr(now));
  return rebuildQueue(state, now);
}

/**
 * 重新开始今天的学习：撤回今天作答对记忆进度和累计统计的影响，
 * 然后按今天开始时的状态重新排好今日队列。
 */
export function restartToday(state, now) {
  const today = ensureToday(state, now);
  const before = today.progressBefore && typeof today.progressBefore === 'object' ? today.progressBefore : {};
  for (const [wordId, prev] of Object.entries(before)) {
    if (!state.words.some((w) => w.id === wordId)) continue;
    if (prev && typeof prev === 'object') state.progress[wordId] = { ...prev };
    else delete state.progress[wordId];
  }
  removeDayAnswers(state, today, today.answers);
  state.today = freshToday(dayStr(now));
  return rebuildQueue(state, now);
}

/** 清空全部学习进度，从头开始（词库、单词、收藏与设置保留） */
export function restartAllProgress(state, now) {
  state.progress = {};
  state.otherDays = [];
  state.stats = { totalAnswered: 0, streakDays: 0, lastStudyDate: null };
  state.today = freshToday(dayStr(now));
  return rebuildQueue(state, now);
}

/**
 * 清空单个词库的学习进度（词库、单词、收藏与设置保留）。
 * 累计作答同步扣除该词库的作答次数；如果清空的是当前激活词库，
 * 今日队列一并从该词库第一个词重新排起。
 */
export function restartDeckProgress(state, deckId, now) {
  const deck = state.decks.find((d) => d.id === deckId);
  if (!deck) return { ok: false, error: '词库不存在' };
  const ids = new Set(state.words.filter((w) => w.deckId === deckId).map((w) => w.id));
  let removedAnswered = 0;
  for (const id of ids) {
    const p = state.progress[id];
    if (p && typeof p === 'object') {
      removedAnswered += Number.isFinite(p.answered) ? Math.max(0, p.answered) : 0;
    }
    delete state.progress[id];
  }
  const today = ensureToday(state, now);
  const day = today.deckId === deckId ? today : state.otherDays.find(t => t.deckId === deckId);
  removeDayAnswers(state, day, removedAnswered);
  state.otherDays = state.otherDays.filter(t => t.deckId !== deckId);
  if (today.deckId === deckId) resetToday(state, now);
  return { ok: true, deck, words: ids.size };
}

function removeDayAnswers(state, day, count) {
  const remaining = Math.max(0, state.stats.totalAnswered - count);
  if (day?.statsBefore && ![state.today, ...state.otherDays].some(t => t !== day && t.answers)) {
    state.stats = { ...day.statsBefore };
  }
  state.stats.totalAnswered = remaining;
}

export function addSeconds(state, now, seconds) {
  const today = ensureToday(state, now);
  today.seconds = Math.max(0, (today.seconds || 0) + seconds);
}

/** 词库统计（新词/学习中/已掌握/太简单标记/总数） */
export function deckStatusCounts(state, deckId) {
  const words = state.words.filter((w) => w.deckId === deckId);
  const res = { total: words.length, new: 0, learning: 0, mastered: 0, easy: 0 };
  for (const w of words) {
    res[wordStatus(state.progress[w.id])] += 1;
    if (state.progress[w.id] && state.progress[w.id].easy) res.easy += 1;
  }
  return res;
}

/** 未来 7 天待复习量：下标 0 为今天（含逾期），1..6 为后续日期 */
export function forecast7(state, now) {
  const words = activeDeckWords(state);
  const base = startOfDay(now);
  const result = [];
  for (let i = 0; i < 7; i++) {
    const dayStart = base + i * DAY_MS;
    const from = i === 0 ? -Infinity : dayStart;
    const to = i === 0 ? endOfDay(now) : dayStart + DAY_MS - 1;
    let count = 0;
    for (const w of words) {
      const p = state.progress[w.id];
      if (!p || !p.answered || p.graduated || p.due == null) continue;
      if (p.due >= from && p.due <= to) count += 1;
    }
    result.push({
      offset: i,
      start: dayStart,
      label: i === 0 ? '今天' : i === 1 ? '明天' : `${new Date(dayStart).getMonth() + 1}/${new Date(dayStart).getDate()}`,
      count,
    });
  }
  return result;
}

// 当天额外一组。先清到期积压，再补新词。没有可排任务时做纯练习。
export function nextStudyGroup(state, now) {
  const today = state.today;
  const excluded = new Set(today.studied);
  const waiting = new Set(pendingItems(today).map(it => it.wordId));
  const reviews = [], fresh = [], practice = [];
  for (const word of activeDeckWords(state)) {
    if (waiting.has(word.id)) continue;
    const p = state.progress[word.id];
    if (p?.answered) practice.push(word.id);
    if (excluded.has(word.id)) continue;
    if (!p?.answered) fresh.push(word.id);
    else if (!p.graduated && p.due != null && p.due <= now) reviews.push(word.id);
  }
  const size = groupSizeOf(state);
  const seed = today.date + '|' + state.settings.activeDeckId + '|' + today.seq;
  reviews.sort((a,b) => state.progress[a].due - state.progress[b].due);
  const result = reviews.slice(0, size).map(wordId => ({ wordId, type: 'review', counted: true }));
  if (result.length < size) {
    for (const wordId of shuffleWithSeed(fresh, seed).slice(0, size - result.length)) {
      result.push({ wordId, type: 'new', counted: true });
    }
  }
  if (result.length) return result;
  return shuffleWithSeed(practice, seed).slice(0, size)
    .map(wordId => ({ wordId, type: 'review', counted: false }));
}

export function continueStudy(state, now) {
  if (state.today?.date !== dayStr(now)) {
    rebuildQueue(state, now);
    return false;
  }
  const today = state.today;
  if (pickNextItem(today, now) || today.summaryGroup != null) return false;
  const group = nextStudyGroup(state, now);
  if (!group.length) return false;
  undoLog.delete(today);
  const waiting = pendingItems(today);
  today.queue = group.map(item => makeItem(today, { ...item, added: true })).concat(waiting);
  today.totalReview = today.doneReview + group.filter(it => it.counted && it.type === 'review').length;
  today.totalNew = today.doneNew + group.filter(it => it.type === 'new').length;
  return true;
}

export function recallStats(state, now) {
  const date = dayStr(now);
  const today = { hits: 0, attempts: 0 };
  const total = { hits: 0, attempts: 0 };
  const split = () => ({ today: { hits: 0, attempts: 0 }, total: { hits: 0, attempts: 0 } });
  const categories = { new: split(), review: split() };
  const frequent = [];
  for (const word of activeDeckWords(state)) {
    const recall = state.progress[word.id]?.recall;
    if (!recall) continue;
    total.hits += recall.hits;
    total.attempts += recall.attempts;
    if (recall.date === date) {
      today.attempts++;
      today.hits += Number(recall.correct);
    }
    for (const kind of ['new', 'review']) {
      const category = categories[kind];
      category.total.attempts += recall[kind]?.attempts || 0;
      category.total.hits += recall[kind]?.hits || 0;
      if (recall.date === date && recall.kind === kind) {
        category.today.attempts++;
        category.today.hits += Number(recall.correct);
      }
    }
    if (recall.forgotten >= 2) frequent.push({ word, days: recall.forgotten });
  }
  frequent.sort((a, b) => b.days - a.days || a.word.word.localeCompare(b.word.word));
  return { today, total, frequent, categories };
}

// 专项练习仅维护待背名单，不触碰正常卡片、作答计数或到期日。
export function startDrill(state, now) {
  const day = ensureToday(state, now);
  if (day.drill?.ids.length) return true;
  const ids = recallStats(state, now).frequent.map(({word}) => word.id);
  if (!ids.length) return false;
  day.drill = { ids, total: ids.length };
  return true;
}

export function answerDrill(state, id, correct, now) {
  const day = state.today;
  if (day?.date !== dayStr(now) || day.deckId !== state.settings.activeDeckId ||
      day.drill?.ids[0] !== id || !id) return false;
  const ids = day.drill.ids.slice(1);
  if (!correct) ids.push(id);
  day.drill = ids.length ? { ...day.drill, ids } : null;
  return true;
}
