// 间隔重复调度（纯函数，无 DOM 依赖，可在 Node 中单测）
export const DAY_MS = 24 * 60 * 60 * 1000;
export const MIN_RETRY_MS = 10 * 60 * 1000;
export const EASE_DEFAULT = 2.5;
export const EASE_MIN = 1.3;
export const EASE_MAX = 2.9;
// 前 5 次“我认识”的间隔（天）：1 → 3 → 7 → 16 → 35，之后按 ease 累乘
export const LADDER = [1, 3, 7, 16, 35];

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function endOfDay(ts) {
  return startOfDay(ts) + DAY_MS - 1;
}

export function dayStr(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function clampEase(e) {
  if (!Number.isFinite(e)) return EASE_DEFAULT;
  return Math.min(EASE_MAX, Math.max(EASE_MIN, e));
}

export function newProgress() {
  return {
    due: null,
    interval: 0,
    ease: EASE_DEFAULT,
    reps: 0,
    lapses: 0,
    lastReviewAt: null,
    graduated: false,
    answered: 0,
    easy: false,
  };
}

/**
 * 根据一次作答更新学习进度（不修改入参）。
 * action: 'know' | 'unknown' | 'easy'
 */
export function applyAnswer(prev, action, now) {
  const p = { ...newProgress(), ...(prev || {}) };
  p.answered = (p.answered || 0) + 1;
  p.lastReviewAt = now;
  p.ease = clampEase(p.ease);

  if (action === 'easy') {
    // 标记为太简单：不毕业、仍会复习，但 ease 提高且间隔跳过一档，降低复习频率
    p.graduated = false;
    p.easy = true;
    p.ease = clampEase((p.ease || EASE_DEFAULT) + 0.3);
    const reps = (p.reps || 0) + 1;
    let interval;
    if (reps < LADDER.length) {
      // 比“我认识”高一级：3 → 7 → 16 → 35 天
      interval = LADDER[reps];
    } else {
      const base = p.interval && p.interval > 0 ? p.interval : LADDER[LADDER.length - 1];
      interval = Math.max(base + 1, Math.round(base * p.ease));
    }
    interval = Math.min(interval, 3650);
    p.reps = reps;
    p.interval = interval;
    p.due = startOfDay(now) + interval * DAY_MS;
    return p;
  }

  if (action === 'unknown') {
    // 不认识：间隔清零，10 分钟后本轮重入一次；下次从 1 天重新开始
    p.easy = false;
    p.interval = 0;
    p.reps = 0;
    p.lapses = (p.lapses || 0) + 1;
    p.ease = clampEase(p.ease - 0.2);
    p.due = now + MIN_RETRY_MS;
    p.graduated = false;
    return p;
  }

  // 我认识
  p.graduated = false;
  const reps = (p.reps || 0) + 1;
  let interval;
  if (reps <= LADDER.length) {
    interval = LADDER[reps - 1];
  } else {
    const base = p.interval && p.interval > 0 ? p.interval : LADDER[LADDER.length - 1];
    interval = Math.max(base + 1, Math.round(base * p.ease));
  }
  interval = Math.min(interval, 3650);
  p.reps = reps;
  p.interval = interval;
  // 按“天”到期：当天 0 点起可复习（明天首次复习）
  p.due = startOfDay(now) + interval * DAY_MS;
  return p;
}

/** 单词状态：new 新词 / learning 学习中 / mastered 已掌握 */
export function wordStatus(progress) {
  if (!progress || !progress.answered) return 'new';
  if (progress.graduated || (progress.interval || 0) >= 21) return 'mastered';
  return 'learning';
}

export function isDue(progress, now) {
  if (!progress || !progress.answered || progress.graduated) return false;
  return progress.due != null && progress.due <= now;
}
