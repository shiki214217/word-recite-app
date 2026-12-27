// 应用入口：状态、事件、计时与渲染协调
import sampleDeck from './sample-deck.json';
import { dayStr } from './srs.js';
import {
  addSeconds,
  advanceReviews,
  answerCard,
  startDrill,
  answerDrill,
  continueStudy,
  undoAnswer,
  dropPendingRetries,
  ensureToday,
  groupComplete,
  nextRetryAt,
  pickNextItem,
  rebuildQueue,
  resumeDay,
  restartAllProgress,
  restartDeckProgress,
  restartToday,
  resetToday,
} from './queue.js';
import {
  addWord,
  createDeck,
  createDefaultState,
  deleteDeck,
  deleteWord,
  exportBackupText,
  exportDeckText,
  findWordByText,
  importDeck,
  renameDeck,
  restoreFromBackup,
  seedSampleDeck,
  syncSampleDeck,
  updateWord,
} from './store.js';
import {
  buildWordsFromTable,
  FIELD_LABELS,
  parseImportText,
  parseJSONImport,
  parseTextTable,
} from './importer.js';
import { lookupExample, lookupOffline, lookupSynonyms, lookupWord } from './lookup.js';
import {
  exportBackupFile,
  isNative,
  requestNotificationPermission,
  speak,
  syncStatusBar,
  syncDailyReminder,
} from './native.js';
import { fmtCountdown, showToast } from './dom.js';
import { swipeIntent } from './gestures.js';
import { resolveTheme } from './theme.js';
import { openSnapshots } from './persistence.js';
import { showRecovery } from './recovery.js';
import * as views from './views.js';

let state = null;
let systemThemeMedia = null;
let appliedTheme = null;
// 渲染缓存：内容没变就不重写 innerHTML，避免列表页/学习页无谓的 DOM 重建与掉帧
let lastViewHtml = '';
let lastTabbarHtml = '';
let lastModalHtml = null;
let wordListFrame = 0;
let searchFrame = 0;

const ui = {
  screen: 'learn',
  deckQuery: '',
  deckStatus: 'all',
  starOnly: false,
  addTab: 'manual',
  manualDeckId: null,
  manualDraft: { word: '', phonetic: '', meaning: '', example: '', exampleZh: '' },
  manualLookup: { status: '', word: '', source: '' },
  pasteText: '',
  importPreview: null,
  importDeckName: '',
  importFileName: '',
  modal: null,
  searchQuery: '',
  reminderStatus: '',
  lastReminderSyncAt: 0,
  currentQid: null,
  flipped: false,
  reveal: null,
  lookupTimer: null,
  lookupSeq: 0,
  lastScreen: 'learn',
  hold: null,
  summaryMasked: false,
  deckLimit: 60,
  history: [],
  peek: null,
};

/* ============================== 初始化与渲染 ============================== */

let snapshots;
let saveTicket = 0;
let beforeAnswer = null;
let restoring = false;

async function saveState(current, catalogChanged = true) {
  if (restoring) return false;
  const ticket = ++saveTicket;
  const warning = document.getElementById('save-warning');
  try {
    await snapshots.save(current, catalogChanged);
    if (ticket === saveTicket) warning.hidden = true;
    return true;
  } catch (error) {
    console.error('保存失败', error);
    if (ticket === saveTicket) warning.hidden = false;
    return false;
  }
}

async function boot() {
  let loaded;
  try {
    snapshots = await openSnapshots();
    loaded = await snapshots.load();
  } catch (error) {
    showRecovery({ error });
    return;
  }
  if (loaded.error) return showRecovery(loaded, snapshots);
  state = loaded.state;
  if (!state) {
    state = createDefaultState();
    seedSampleDeck(state, sampleDeck);
  } else {
    // 老用户：给已有的示例词库补齐新增词条（保留原词条与学习进度）
    syncSampleDeck(state, sampleDeck);
  }
  const now = Date.now();
  resumeDay(state, now);
  saveState(state);
  systemThemeMedia =
    typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (systemThemeMedia) {
    const onSystemTheme = () => {
      if (state.settings.theme === 'system') applyTheme();
    };
    if (typeof systemThemeMedia.addEventListener === 'function') systemThemeMedia.addEventListener('change', onSystemTheme);
    else if (typeof systemThemeMedia.addListener === 'function') systemThemeMedia.addListener(onSystemTheme);
  }
  applyTheme();
  if (!state.settings.onboarded) ui.modal = { type: 'onboarding' };
  render();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', onVisibility);
  // 启动时续期每日提醒窗口（已存在的窗口会重排为从下一个提醒时刻开始的未来 60 天）
  void initReminders({ silent: true });
}

/** 应用主题：把设置解析为 light/dark 写到 <html>，并同步主题色、状态栏 */
function applyTheme() {
  if (!state) return;
  const sysDark = !!(systemThemeMedia && systemThemeMedia.matches);
  const theme = resolveTheme(state.settings.theme, sysDark);
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0c140f' : '#e9f5ec');
  if (theme !== appliedTheme) {
    appliedTheme = theme;
    syncStatusBar(theme === 'dark');
  }
}

function syncCurrentItem(now) {
  if (ui.screen !== 'learn') return null;
  const item = pickNextItem(state.today, now, ui.currentQid);
  if (item && item.qid !== ui.currentQid) {
    ui.currentQid = item.qid;
    if (!ui.hold) {
      ui.flipped = false;
      ui.reveal = null;
    }
  }
  return item;
}

function render(force = false) {
  if (force) lastViewHtml = '';
  applyTheme();
  const now = Date.now();
  if (ui.screen !== 'learn') ui.reveal = null;
  const prevDate = state.today ? state.today.date : null;
  ensureToday(state, now);
  if (prevDate && prevDate !== state.today.date) {
    rebuildQueue(state, now);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
  }
  // 历史只保留当前词库仍然存在的单词（切词库、删词后自动失效）
  if (!Array.isArray(ui.history)) ui.history = [];
  const activeDeckId = state.settings.activeDeckId;
  ui.history = ui.history.filter((id) => {
    const w = state.words.find((x) => x.id === id);
    return !!w && w.deckId === activeDeckId;
  });
  if (ui.peek) {
    const idx = Number(ui.peek.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= ui.history.length) ui.peek = null;
  }
  if (ui.screen === 'drill' && ui.drillDay !== state.today) {
    ui.screen = 'stats';
    ui.drillUndo = null;
  }
  if (ui.screen === 'learn') syncCurrentItem(now);

  if (ui.screen === 'learn' && ui.hold && !state.words.some((w) => w.id === ui.hold.wordId)) {
    ui.hold = null;
  }
  const view = document.getElementById('view');
  const item = ui.screen === 'learn' ? pickNextItem(state.today, now, ui.currentQid) : null;
  if (ui.screen === 'learn') {
    if (ui.hold) ensureWordDetails(ui.hold.wordId);
    else if (state.today.summaryGroup == null && item) ensureWordDetails(item.wordId);
  }
  let html = '';
  if (ui.screen === 'learn') html = views.renderLearn(state, ui, { now, item, flipped: ui.flipped });
  else if (ui.screen === 'drill') {
    if (state.today.drill) ensureWordDetails(state.today.drill.ids[0]);
    html = views.renderDrill(state, ui, now);
  }
  else if (ui.screen === 'decks') html = views.renderDecks(state, ui);
  else if (ui.screen === 'add') html = views.renderAdd(state, ui);
  else if (ui.screen === 'stats') html = views.renderStats(state, ui, { now });
  else if (ui.screen === 'settings') html = views.renderSettings(state, ui);
  if (html !== lastViewHtml) {
    view.innerHTML = html;
    lastViewHtml = html;
  }
  if (ui.lastScreen !== ui.screen) {
    view.scrollTop = 0;
    window.scrollTo(0, 0);
    ui.lastScreen = ui.screen;
  }
  const tabbar = document.getElementById('tabbar');
  const tabHtml = views.renderTabbar(ui);
  if (tabHtml !== lastTabbarHtml) {
    tabbar.innerHTML = tabHtml;
    lastTabbarHtml = tabHtml;
  }
  tabbar.style.display = ui.screen === 'add' ? 'none' : '';
  renderModal();
}

function renderModal() {
  const root = document.getElementById('modal-root');
  const html = views.renderModal(state, ui);
  if (html !== lastModalHtml) {
    root.innerHTML = html;
    lastModalHtml = html;
  }
  if (ui.modal) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
}

function focusLater(id, select = false) {
  setTimeout(() => {
    const el = document.getElementById(id);
    if (!el) return;
    el.focus();
    if (select && el.select) el.select();
  }, 60);
}

function tick() {
  if (!state || restoring) return;
  const now = Date.now();
  if (!state.today || state.today.date !== dayStr(now)) {
    const prev = state.today ? state.today.date : null;
    ensureToday(state, now);
    rebuildQueue(state, now);
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    render();
    return;
  }
  if (ui.screen === 'learn' && document.visibilityState === 'visible' && state.today.summaryGroup == null && !ui.hold && !ui.modal) {
    const item = pickNextItem(state.today, now, ui.currentQid);
    if (item) {
      if (ui.currentQid !== item.qid) {
        ui.currentQid = item.qid;
        ui.flipped = false;
        render();
        return;
      }
      addSeconds(state, now, 1);
      const timeEl = document.getElementById('stat-time');
      if (timeEl) timeEl.textContent = `${Math.floor((state.today.seconds || 0) / 60)} min`;
      if (state.today.seconds % 15 === 0) saveState(state, false);
    } else {
      const waitEl = document.getElementById('wait-countdown');
      if (waitEl) {
        const nextAt = nextRetryAt(state.today);
        if (nextAt != null) {
          if (nextAt <= now) {
            ui.currentQid = null;
            render();
          } else {
            waitEl.textContent = fmtCountdown(nextAt - now);
          }
        }
      }
    }
  }
}

function onVisibility() {
  if (!state) return;
  if (document.visibilityState !== 'visible') {
    saveState(state, false);
    return;
  }
  const now = Date.now();
  const prev = state.today ? state.today.date : null;
  ensureToday(state, now);
  if (prev !== state.today.date) {
    rebuildQueue(state, now);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    saveState(state);
    render();
  }
  // 回到前台时段式续期通知窗口；用户可能刚在系统设置里改了通知/精确闹钟权限
  if (state.settings.reminderOn && isNative() && Date.now() - (ui.lastReminderSyncAt || 0) > 6 * 3600 * 1000) {
    void initReminders({ silent: true });
  }
}

/* ============================== 小工具 ============================== */

function defaultImportDeckName() {
  const d = new Date();
  return `导入词库 ${d.getMonth() + 1}-${d.getDate()}`;
}

function updateWordListDom() {
  const el = document.getElementById('word-list');
  if (el) el.innerHTML = views.renderWordList(state, ui);
}

function scheduleWordListUpdate() {
  if (wordListFrame) return;
  wordListFrame = requestAnimationFrame(() => {
    wordListFrame = 0;
    updateWordListDom();
  });
}

function scheduleSearchResultsUpdate() {
  if (searchFrame) return;
  searchFrame = requestAnimationFrame(() => {
    searchFrame = 0;
    const resEl = document.getElementById('search-results');
    if (resEl) resEl.innerHTML = views.renderSearchResults(state, ui);
  });
}

function updateLookupStatusDom() {
  const el = document.getElementById('lookup-status');
  if (!el) return;
  const s = ui.manualLookup.status || '';
  el.textContent = s;
  el.classList.toggle('show', !!s);
}

function updateReminderStatusDom() {
  const el = document.getElementById('reminder-status');
  if (el) el.textContent = ui.reminderStatus || '';
}

function focusWordInput() {
  setTimeout(() => {
    const el = document.getElementById('manual-word');
    if (el) el.focus();
  }, 40);
}

/* ============================== 学习页动作 ============================== */

function finishAnswer(action, qid) {
  const now = Date.now();
  const res = answerCard(state, Number(qid), action, now);
  if (!res.ok) {
    showToast(res.error || '操作失败');
    return;
  }
  beforeAnswer = { history: ui.history.slice(), qid: res.item.qid };
  if (!res.item.verify) maybeMarkGroupSummary(res.item.group);
  saveState(state, false);
  if (res.item.early && action === 'easy') showToast('已记录提前复习，原复习日期不变');
  else if (action === 'easy' && res.word) showToast(`「${res.word.word}」已标记为太简单，之后会降低复习频率`);
  pushHistory(res.item && res.item.wordId);
  ui.currentQid = null;
  ui.flipped = false;
  ui.reveal = null;
  ui.hold = null;
  render();
}

function maybeMarkGroupSummary(group) {
  if (!state || !state.today || !Number.isFinite(group)) return;
  if (groupComplete(state.today, group)) state.today.summaryGroup = group;
}

// 不认识：直接展示释义与例句，点“下一个”继续；该词已排到本组最后再学，直到认识
// 我认识：第一次点击先翻面显示释义确认，再点一次判定
function handleAnswer(action, qid) {
  const q = Number(qid);
  if (action === 'unknown') {
    const now = Date.now();
    const res = answerCard(state, q, 'unknown', now);
    if (!res.ok) {
      showToast(res.error || '操作失败');
      return;
    }
    beforeAnswer = { history: ui.history.slice(), qid: res.item.qid };
    saveState(state, false);
    ui.hold = { wordId: res.item.wordId, group: res.item.group, practice: res.item.added && !res.item.counted };
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    render();
    return;
  }
  if (!ui.reveal || ui.reveal.qid !== q) {
    ui.reveal = { qid: q, choice: action };
    ui.flipped = true;
    render();
    return;
  }
  finishAnswer(action, q);
}

function handleNextCard() {
  const hold = ui.hold;
  ui.hold = null;
  ui.flipped = false;
  ui.reveal = null;
  if (hold) {
    pushHistory(hold.wordId);
    maybeMarkGroupSummary(hold.group);
  }
  saveState(state, false);
  ui.currentQid = null;
  render();
}

/* ============================== 滑动回看单词 ============================== */

function pushHistory(wordId) {
  if (!wordId) return;
  if (!Array.isArray(ui.history)) ui.history = [];
  if (ui.history[ui.history.length - 1] === wordId) return;
  ui.history.push(wordId);
  if (ui.history.length > 100) ui.history.splice(0, ui.history.length - 100);
}

function clearLearnHistory() {
  ui.history = [];
  ui.peek = null;
}

function showPreviousWord() {
  if (!Array.isArray(ui.history) || !ui.history.length) {
    showToast('还没有上一个单词');
    return;
  }
  if (ui.peek) {
    if (ui.peek.index > 0) {
      ui.peek = { index: ui.peek.index - 1 };
      render();
    } else {
      showToast('已经是最早的单词了');
    }
    return;
  }
  ui.peek = { index: ui.history.length - 1 };
  render();
}

function movePeekForward() {
  if (!ui.peek) return;
  if (ui.peek.index < ui.history.length - 1) {
    ui.peek = { index: ui.peek.index + 1 };
  } else {
    ui.peek = null;
  }
  render();
}

function backToLearning() {
  if (!ui.peek) return;
  ui.peek = null;
  render();
}

/**
 * 学习页横向滑动：
 * - 向右滑：查看上一个（更早的）单词，已在回看则继续往前翻；
 * - 向左滑：回到下一个（更近的）单词，最多回到当前正在学习的单词，不能超过它。
 */
function handleLearnSwipe(intent) {
  if (intent === 'right') {
    showPreviousWord();
  } else if (intent === 'left') {
    if (ui.peek) movePeekForward();
    else showToast('已经是当前单词了');
  }
}

// 近义词 / 词形：懒加载补全（词形来自离线词表；近义词来自在线词典，成功后缓存进单词）
const formsTried = new Set();
const synTried = new Set();
const exampleTried = new Set();
function ensureWordDetails(wordId) {
  if (!state) return;
  const word = state.words.find((w) => w.id === wordId);
  if (!word) return;
  const key = String(word.word || '').trim().toLowerCase();
  if (!key) return;
  if (!word.forms && !formsTried.has(key)) {
    formsTried.add(key);
    lookupOffline(word.word)
      .then((hit) => {
        if (!hit || !hit.forms) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.forms) return;
        target.forms = hit.forms;
        saveState(state);
        if (ui.screen === 'learn') render();
      })
      .catch(() => {});
  }
  if (!word.synonyms && !synTried.has(key)) {
    synTried.add(key);
    lookupSynonyms(word.word, word.meaning)
      .then((syns) => {
        if (!syns) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.synonyms) return;
        target.synonyms = syns;
        saveState(state);
        if (ui.screen === 'learn') render();
      })
      .catch(() => {});
  }
  if (!word.example && !exampleTried.has(wordId)) {
    exampleTried.add(wordId);
    lookupExample(word.word, word.meaning)
      .then((ex) => {
        if (!ex) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.example || target.word.trim().toLowerCase() !== key) return;
        target.example = ex;
        saveState(state);
        if (ui.screen === 'learn') render();
      })
      .catch(() => {});
  }
}

function handleEasy(qid) {
  finishAnswer('easy', qid);
}

/* ============================== 今日计划 / 设置 ============================== */

function readLimitInputs(newId, newUnlimId, reviewId, reviewUnlimId) {
  const newUnlim = !!document.getElementById(newUnlimId)?.checked;
  const reviewUnlim = !!document.getElementById(reviewUnlimId)?.checked;
  const rawNew = String(document.getElementById(newId)?.value ?? '').trim();
  const rawReview = String(document.getElementById(reviewId)?.value ?? '').trim();
  const parse = (raw) => {
    if (raw === '') return 0;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) return NaN;
    return n;
  };
  const dailyNew = parse(rawNew);
  const dailyReview = parse(rawReview);
  if (Number.isNaN(dailyNew) || Number.isNaN(dailyReview)) {
    showToast('请输入 0 或正整数');
    return null;
  }
  return { dailyNew, dailyNewUnlimited: newUnlim, dailyReview, dailyReviewUnlimited: reviewUnlim };
}

function applyPlan(values, { closeModal = true, message = '已按新计划重排今日队列' } = {}) {
  Object.assign(state.settings, values);
  rebuildQueue(state, Date.now());
  saveState(state);
  ui.currentQid = null;
  ui.flipped = false;
  ui.reveal = null;
  ui.hold = null;
  clearLearnHistory();
  if (closeModal) {
    ui.modal = null;
    renderModal();
  }
  render();
  showToast(message);
}

function handleOnboardingConfirm() {
  const vals = readLimitInputs('ob-new', 'ob-new-unlimited', 'ob-review', 'ob-review-unlimited');
  if (!vals) return;
  const groupSize = readGroupSizeValue('ob-group');
  if (groupSize == null) {
    showToast('每组单词数请输入 1–100 的整数');
    return;
  }
  state.settings.dailyNew = vals.dailyNew;
  state.settings.dailyNewUnlimited = vals.dailyNewUnlimited;
  state.settings.dailyReview = vals.dailyReview;
  state.settings.dailyReviewUnlimited = vals.dailyReviewUnlimited;
  state.settings.groupSize = groupSize;
  state.settings.onboarded = true;
  rebuildQueue(state, Date.now());
  saveState(state);
  ui.modal = null;
  clearLearnHistory();
  renderModal();
  render();
  initReminders();
}

function handlePlanSave() {
  const vals = readLimitInputs('plan-new', 'plan-new-unlimited', 'plan-review', 'plan-review-unlimited');
  if (!vals) return;
  const groupSize = readGroupSizeValue('plan-group');
  if (groupSize == null) {
    showToast('每组单词数请输入 1–100 的整数');
    return;
  }
  vals.groupSize = groupSize;
  applyPlan(vals);
}

function readGroupSizeValue(id) {
  const raw = String(document.getElementById(id)?.value ?? '').trim();
  const n = raw === '' ? NaN : Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 100) return null;
  return n;
}

async function handleSettingChange(el) {
  const key = el.dataset.setting;
  const now = Date.now();
  if (key === 'dailyNew' || key === 'dailyReview') {
    const raw = String(el.value ?? '').trim();
    const n = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) {
      showToast('请输入 0 或正整数');
      render(true);
      return;
    }
    state.settings[key] = n;
    rebuildQueue(state, now);
    saveState(state);
    render();
    showToast('已按新数量重排今日队列');
  } else if (key === 'dailyNewUnlimited' || key === 'dailyReviewUnlimited') {
    state.settings[key] = !!el.checked;
    rebuildQueue(state, now);
    saveState(state);
    render();
    showToast('今日队列已重排');
  } else if (key === 'groupSize') {
    const raw = String(el.value ?? '').trim();
    const n = raw === '' ? NaN : Number(raw);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 100) {
      showToast('每组单词数请输入 1–100 的整数');
      render(true);
      return;
    }
    state.settings.groupSize = n;
    rebuildQueue(state, now);
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    render();
    showToast('已按新的每组数量重排今日队列');
  } else if (key === 'reminderOn') {
    state.settings.reminderOn = !!el.checked;
    saveState(state);
    render();
    const res = await syncDailyReminder(state.settings, { promptExact: true });
    ui.lastReminderSyncAt = Date.now();
    ui.reminderStatus = res.message;
    updateReminderStatusDom();
    if (!res.ok) showToast(res.message, 3400);
    else if (res.exact === false) showToast(res.message, 4200);
  } else if (key === 'reminderTime') {
    if (!/^\d{2}:\d{2}$/.test(el.value || '')) {
      render(true);
      return;
    }
    state.settings.reminderTime = el.value;
    saveState(state);
    const res = await syncDailyReminder(state.settings, { promptExact: true });
    ui.lastReminderSyncAt = Date.now();
    ui.reminderStatus = res.message;
    updateReminderStatusDom();
    if (!res.ok) showToast(res.message, 3400);
    else if (res.exact === false) showToast(res.message, 4200);
  }
}

async function initReminders(options = {}) {
  if (!state.settings.reminderOn) return;
  const res = await syncDailyReminder(state.settings, { promptExact: !!options.promptExact });
  ui.lastReminderSyncAt = Date.now();
  ui.reminderStatus = res.message;
  updateReminderStatusDom();
  if (!res.ok && isNative() && options.silent === false) showToast(res.message, 3200);
}

/* ============================== 词库 / 单词 ============================== */

function switchDeck(deckId) {
  if (!state.decks.some((d) => d.id === deckId)) return;
  if (state.settings.activeDeckId === deckId) return;
  state.settings.activeDeckId = deckId;
  resumeDay(state, Date.now());
  saveState(state);
  ui.currentQid = null;
  ui.flipped = false;
  ui.reveal = null;
  ui.hold = null;
  clearLearnHistory();
  ui.deckQuery = '';
  ui.deckStatus = 'all';
  ui.starOnly = false;
  ui.deckLimit = 60;
  render();
}

function handleDeckDelete(deckId) {
  const deck = state.decks.find((d) => d.id === deckId);
  if (!deck) return;
  const count = state.words.filter((w) => w.deckId === deckId).length;
  if (!window.confirm(`删除词库「${deck.name}」？\n其中的 ${count} 个单词及学习进度也会被删除。`)) return;
  deleteDeck(state, deckId);
  resumeDay(state, Date.now());
  saveState(state);
  ui.currentQid = null;
  ui.flipped = false;
  ui.reveal = null;
  ui.hold = null;
  clearLearnHistory();
  ui.deckLimit = 60;
  render();
  showToast('词库已删除');
}

function openDeckNameModal(mode, deckId) {
  const deck = deckId ? state.decks.find((d) => d.id === deckId) : null;
  ui.modal = { type: 'deck-name', mode, deckId: deckId || null, value: deck ? deck.name : '' };
  renderModal();
  focusLater('deck-name-input', mode === 'rename');
}

function handleDeckNameSave() {
  const m = ui.modal;
  if (!m || m.type !== 'deck-name') return;
  const name = String(document.getElementById('deck-name-input')?.value || '').trim();
  if (!name) {
    showToast('请输入词库名称');
    return;
  }
  if (m.mode === 'new') {
    if (state.decks.some((d) => d.name === name)) {
      showToast('已存在同名词库，请换一个名字');
      return;
    }
    const deck = createDeck(state, name);
    if (!state.settings.activeDeckId) state.settings.activeDeckId = deck.id;
    rebuildQueue(state, Date.now());
    saveState(state);
    ui.modal = null;
    renderModal();
    render();
    showToast(`已新建词库「${name}」`);
  } else {
    if (state.decks.some((d) => d.id !== m.deckId && d.name === name)) {
      showToast('已存在同名词库，请换一个名字');
      return;
    }
    renameDeck(state, m.deckId, name);
    saveState(state);
    ui.modal = null;
    renderModal();
    render();
    showToast('已重命名词库');
  }
}

function handleWordSave() {
  const m = ui.modal;
  if (!m || m.type !== 'word-edit') return;
  const word = state.words.find((w) => w.id === m.wordId);
  if (!word) return;
  const value = String(document.getElementById('we-word')?.value || '').trim();
  if (!value) {
    showToast('单词不能为空');
    return;
  }
  const dup = findWordByText(state, word.deckId, value);
  if (dup && dup.id !== word.id) {
    showToast(`词库中已存在「${value}」，请勿重复`);
    return;
  }
  updateWord(state, word.id, {
    word: value,
    phonetic: document.getElementById('we-phonetic')?.value || '',
    meaning: document.getElementById('we-meaning')?.value || '',
    example: document.getElementById('we-example')?.value || '',
    exampleZh: document.getElementById('we-example-zh')?.value || '',
    starred: !!document.getElementById('we-starred')?.checked,
  });
  saveState(state);
  ui.modal = null;
  renderModal();
  render();
  showToast('已保存');
}

function handleWordDelete(wordId) {
  const w = state.words.find((x) => x.id === wordId);
  if (!w) return;
  if (!window.confirm(`删除单词「${w.word}」及其学习进度？`)) return;
  deleteWord(state, wordId);
  rebuildQueue(state, Date.now());
  saveState(state);
  ui.currentQid = null;
  ui.flipped = false;
  ui.reveal = null;
  ui.hold = null;
  clearLearnHistory();
  render();
  showToast('已删除单词');
}

function handleToggleStar(wordId) {
  const w = state.words.find((x) => x.id === wordId);
  if (!w) return;
  w.starred = !w.starred;
  saveState(state);
  updateWordListDom();
}

/* ============================== 手动添加与查词 ============================== */

function updateManualDraftFromDom() {
  const get = (id) => document.getElementById(id);
  if (get('manual-word')) ui.manualDraft.word = get('manual-word').value;
  if (get('manual-phonetic')) ui.manualDraft.phonetic = get('manual-phonetic').value;
  if (get('manual-meaning')) ui.manualDraft.meaning = get('manual-meaning').value;
  if (get('manual-example-zh')) ui.manualDraft.exampleZh = get('manual-example-zh').value;
  if (get('manual-example')) ui.manualDraft.example = get('manual-example').value;
}

function scheduleLookup() {
  clearTimeout(ui.lookupTimer);
  const word = ui.manualDraft.word.trim();
  if (word.length < 2) return;
  ui.lookupTimer = setTimeout(() => runLookup(), 550);
}

async function runLookup() {
  updateManualDraftFromDom();
  const word = ui.manualDraft.word.trim();
  if (!word) return;
  const seq = ++ui.lookupSeq;
  ui.manualLookup = { status: '🔍 正在查词…', word, source: '' };
  updateLookupStatusDom();
  const res = await lookupWord(word);
  if (seq !== ui.lookupSeq) return;
  if (ui.manualDraft.word.trim() !== word) return;
  if (res) {
    const filled = [];
    if (!ui.manualDraft.phonetic && res.phonetic) {
      ui.manualDraft.phonetic = res.phonetic;
      const el = document.getElementById('manual-phonetic');
      if (el) el.value = res.phonetic;
      filled.push('音标');
    }
    if (!ui.manualDraft.meaning && res.meaning) {
      ui.manualDraft.meaning = res.meaning;
      const el = document.getElementById('manual-meaning');
      if (el) el.value = res.meaning;
      filled.push('释义');
    }
    const srcLabel = res.source === 'offline' ? '离线词表' : '在线词典（英英）';
    ui.manualLookup = {
      status: filled.length ? `已从${srcLabel}补全${filled.join('、')}` : `已查词（${srcLabel}），已有内容未覆盖`,
      word,
      source: res.source,
    };
  } else {
    ui.manualLookup = { status: '未找到释义，请手动填写', word, source: '' };
  }
  updateLookupStatusDom();
}

function handleManualSave() {
  updateManualDraftFromDom();
  const now = Date.now();
  const deckId =
    document.getElementById('manual-deck')?.value || ui.manualDeckId || state.settings.activeDeckId;
  const deck = state.decks.find((d) => d.id === deckId);
  if (!deck) {
    showToast('请先新建一个词库');
    return;
  }
  const word = ui.manualDraft.word.trim();
  if (!word) {
    showToast('请输入单词');
    focusWordInput();
    return;
  }
  if (findWordByText(state, deckId, word)) {
    showToast(`「${word}」已存在于该词库，已跳过`);
    return;
  }
  const res = addWord(state, deckId, ui.manualDraft);
  if (!res.ok) {
    showToast(res.error || '添加失败');
    return;
  }
  rebuildQueue(state, now);
  saveState(state);
  clearTimeout(ui.lookupTimer);
  ui.lookupSeq += 1;
  ui.manualDraft = { word: '', phonetic: '', meaning: '', example: '', exampleZh: '' };
  ui.manualLookup = { status: '', word: '', source: '' };
  ui.manualDeckId = deckId;
  showToast(`已添加「${word}」到「${deck.name}」`);
  render();
  focusWordInput();
}

/* ============================== 导入 ============================== */

function handlePasteParse() {
  const text = ui.pasteText || '';
  if (!text.trim()) {
    showToast('请先粘贴词表内容');
    return;
  }
  try {
    const res = parseImportText(text);
    if (res.type === 'backup') {
      ui.importPreview = { source: 'paste', backup: true, data: res.data };
    } else {
      ui.importPreview = {
        source: 'paste',
        format: res.format,
        sharedDeck: !!res.sharedDeck,
        parsed: res.parsed,
        words: res.words,
        duplicates: res.duplicates,
        emptySkipped: res.emptySkipped,
        totalRows: res.totalRows,
        backup: false,
      };
      if (!ui.importDeckName) ui.importDeckName = res.deckName || defaultImportDeckName();
    }
    render();
  } catch (e) {
    showToast('解析失败：' + e.message, 3500);
  }
}

async function handleImportFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const isJson = /\.json$/i.test(file.name);
    let res;
    if (isJson) res = parseJSONImport(text);
    else res = parseImportText(text);
    if (res.type === 'backup') {
      ui.importPreview = { source: 'file', backup: true, data: res.data };
      ui.importDeckName = '';
      ui.importFileName = file.name;
    } else {
      const baseName = file.name.replace(/\.[^.]+$/, '');
      const totalRows =
        res.totalRows != null
          ? res.totalRows
          : res.words.length + (res.duplicates || 0) + (res.emptySkipped || 0);
      ui.importPreview = {
        source: 'file',
        format: res.format || 'json',
        sharedDeck: !!res.sharedDeck,
        parsed: res.parsed,
        words: res.words,
        duplicates: res.duplicates,
        emptySkipped: res.emptySkipped,
        totalRows,
        backup: false,
      };
      ui.importDeckName = res.name || res.deckName || baseName || defaultImportDeckName();
      ui.importFileName = file.name;
    }
    render();
  } catch (e) {
    showToast('解析失败：' + e.message, 3500);
  }
}

async function applyBackupData(data) {
  let ns;
  try {
    ns = restoreFromBackup(data);
  } catch (e) {
    showToast(e.message);
    return;
  }
  if (!window.confirm('恢复备份会覆盖当前全部词库、学习进度和设置，确定继续吗？')) return;
  restoring = true;
  try {
    await snapshots.save(ns);
  } catch {
    showToast('恢复失败，原数据已保留，请检查存储空间');
    return;
  } finally {
    restoring = false;
  }
  state = ns;
  document.getElementById('save-warning').hidden = true;
  ui.modal = null;
  ui.screen = 'learn';
  ui.currentQid = null;
  ui.flipped = false;
  clearLearnHistory();
  ui.importPreview = null;
  ui.importDeckName = '';
  ui.importFileName = '';
  ui.pasteText = '';
  ui.deckQuery = '';
  ui.deckStatus = 'all';
  ui.starOnly = false;
  ui.hold = null;
  ui.reveal = null;
  ui.deckLimit = 60;
  ui.manualDraft = { word: '', phonetic: '', meaning: '', example: '', exampleZh: '' };
  ui.manualLookup = { status: '', word: '', source: '' };
  render();
  showToast('已恢复备份，词库与学习进度已覆盖');
}

async function handleRestoreFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      showToast('备份文件不是有效的 JSON', 3000);
      return;
    }
    applyBackupData(data);
  } catch (e) {
    showToast('读取备份失败：' + e.message, 3000);
  }
}

function handleImportConfirm() {
  const p = ui.importPreview;
  if (!p) return;
  if (p.backup) {
    applyBackupData(p.data);
    return;
  }
  if (!p.words || !p.words.length) {
    showToast('没有可导入的单词');
    return;
  }
  const input = document.getElementById('import-deck-name');
  const name = String((input ? input.value : ui.importDeckName) || '').trim() || defaultImportDeckName();
  const now = Date.now();
  const { deck, added, skipped } = importDeck(state, name, p.words);
  ensureToday(state, now);
  rebuildQueue(state, now);
  saveState(state);
  ui.importPreview = null;
  ui.importDeckName = '';
  ui.importFileName = '';
  ui.pasteText = '';
  ui.manualDeckId = deck.id;
  ui.deckQuery = '';
  ui.deckStatus = 'all';
  ui.starOnly = false;
  ui.deckLimit = 60;
  ui.screen = 'learn';
  ui.currentQid = null;
  ui.flipped = false;
  ui.reveal = null;
  ui.hold = null;
  showToast(`已创建「${deck.name}」，导入 ${added} 个单词${skipped ? `（重复 ${skipped} 条已跳过）` : ''}`);
  render();
}

function handleMappingChange(el) {
  const p = ui.importPreview;
  if (!p || !p.parsed) return;
  const field = el.dataset.field;
  if (!FIELD_LABELS[field]) return;
  const val = Number(el.value);
  if (field === 'word' && val === -1) return;
  p.parsed.mapping[field] = val;
  const built = buildWordsFromTable(p.parsed);
  p.words = built.words;
  p.duplicates = built.duplicates;
  p.emptySkipped = built.emptySkipped;
  const previewEl = document.getElementById('import-preview');
  if (previewEl) previewEl.innerHTML = views.renderImportPreview(state, ui);
}

async function handleExportBackup() {
  const text = exportBackupText(state);
  const fileName = `wordapp-backup-${dayStr(Date.now())}.json`;
  const res = await exportBackupFile(text, fileName);
  if (res.ok) showToast('备份已导出');
  else showToast(res.message || '导出失败', 3000);
}

async function handleExportDeck(deckId) {
  const deck = state.decks.find((d) => d.id === deckId);
  if (!deck) {
    showToast('词库不存在');
    return;
  }
  const count = state.words.filter((w) => w.deckId === deck.id).length;
  if (!count) {
    showToast('词库是空的，没有可导出的单词');
    return;
  }
  let text;
  try {
    text = exportDeckText(state, deck.id, Date.now());
  } catch (e) {
    showToast(e.message || '导出失败', 3000);
    return;
  }
  const safe = String(deck.name || '词库')
    .replace(/[\\/:*?"<>|\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'deck';
  const fileName = `wordapp-deck-${safe}.json`;
  const res = await exportBackupFile(text, fileName, {
    title: `词库：${deck.name}`,
    text: `背单词词库「${deck.name}」（${count} 词）`,
    dialogTitle: '分享 / 导出词库',
  });
  if (res.ok) showToast('词库已导出，可发给朋友导入');
  else showToast(res.message || '导出失败', 3000);
}

/* ============================== 事件分发 ============================== */

function handleAction(actionEl, e) {
  const action = actionEl.dataset.action;
  const now = Date.now();
  switch (action) {
    case 'nav': {
      const screen = actionEl.dataset.screen;
      if (!['learn', 'decks', 'stats', 'settings', 'add'].includes(screen)) return;
      ui.drillDay = null;
      ui.drillUndo = null;
      ui.screen = screen;
      ui.modal = null;
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      ui.peek = null;
      if (screen === 'decks') ui.deckLimit = 60;
      if (screen === 'learn') {
        const prevDate = state.today ? state.today.date : null;
        ensureToday(state, now);
        if (prevDate !== state.today.date) rebuildQueue(state, now);
      }
      render();
      break;
    }
    case 'open-plan':
      ui.modal = { type: 'plan' };
      renderModal();
      break;
    case 'open-restart':
      ui.modal = { type: 'restart' };
      renderModal();
      break;
    case 'open-search':
      ui.modal = { type: 'search' };
      ui.searchQuery = '';
      renderModal();
      focusLater('search-input');
      break;
    case 'close-modal':
      ui.modal = null;
      renderModal();
      break;
    case 'close-modal-backdrop':
      if (e.target === actionEl) {
        ui.modal = null;
        renderModal();
      }
      break;
    case 'open-add':
      ui.screen = 'add';
      ui.modal = null;
      ui.currentQid = null;
      render();
      break;
    case 'open-import':
      ui.screen = 'add';
      ui.addTab = 'file';
      ui.modal = null;
      ui.currentQid = null;
      ui.importPreview = null;
      ui.importDeckName = '';
      ui.importFileName = '';
      render();
      break;
    case 'deck-export':
      handleExportDeck(actionEl.dataset.deckId || state.settings.activeDeckId);
      break;
    case 'start-drill':
      if (!startDrill(state, now)) { render(); break; }
      ui.drillDay = state.today;
      ui.drillUndo = null;
      ui.flipped = false;
      ui.screen = 'drill';
      saveState(state, false);
      render();
      break;
    case 'drill-flip':
      ui.flipped = !ui.flipped;
      render();
      break;
    case 'drill-known':
    case 'drill-again': {
      const before = state.today.drill;
      if (answerDrill(state, actionEl.dataset.id, action === 'drill-known', now)) {
        ui.drillUndo = before;
        ui.flipped = false;
        saveState(state, false);
      }
      render();
      break;
    }
    case 'drill-undo':
      if (ui.drillDay === state.today && ui.drillUndo) {
        state.today.drill = ui.drillUndo;
        ui.drillUndo = null;
        ui.flipped = false;
        saveState(state, false);
        render();
      }
      break;
    case 'retry-save':
      saveState(state).then(ok => { if (ok) showToast('已保存'); });
      break;
    case 'emergency-export':
      handleExportBackup();
      break;
    case 'undo-answer':
      if (!undoAnswer(state, now)) {
        showToast('已无法撤销这次作答');
        render();
        break;
      }
      ui.history = beforeAnswer.history;
      ui.currentQid = beforeAnswer.qid;
      ui.peek = ui.hold = ui.reveal = null;
      ui.flipped = false;
      saveState(state, false);
      render();
      showToast('已撤销上次作答');
      break;
    case 'answer':
      handleAnswer(actionEl.dataset.value, actionEl.dataset.qid);
      break;
    case 'next-card':
      handleNextCard();
      break;
    case 'back-to-learning':
      backToLearning();
      break;
    case 'next-group':
      state.today.summaryGroup = null;
      saveState(state, false);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      render();
      break;
    case 'toggle-summary-mask':
      ui.summaryMasked = !ui.summaryMasked;
      render();
      break;
    case 'set-theme': {
      const v = actionEl.dataset.themeValue;
      if (v !== 'light' && v !== 'dark' && v !== 'system') break;
      state.settings.theme = v;
      saveState(state);
      applyTheme();
      render();
      showToast(v === 'dark' ? '已切换为深色主题' : v === 'light' ? '已切换为浅色主题' : '主题已跟随系统');
      break;
    }
    case 'load-more-words':
      ui.deckLimit = (Number(ui.deckLimit) || 60) + 100;
      updateWordListDom();
      break;
    case 'easy':
      handleEasy(actionEl.dataset.qid);
      break;
    case 'speak': {
      const text = actionEl.dataset.text || '';
      speak(text).then((ok) => {
        if (!ok) showToast('当前设备不支持发音');
      });
      break;
    }
    case 'continue-study': {
      continueStudy(state, now);
      saveState(state, false);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      ui.peek = null;
      render();
      break;
    }
    case 'drop-retries':
      dropPendingRetries(state, now);
      saveState(state);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      render();
      showToast('好的，今天先到这里');
      break;
    case 'select-deck':
      switchDeck(actionEl.dataset.deckId);
      break;
    case 'deck-new':
      openDeckNameModal('new', null);
      break;
    case 'deck-rename':
      openDeckNameModal('rename', actionEl.dataset.deckId);
      break;
    case 'deck-delete':
      handleDeckDelete(actionEl.dataset.deckId);
      break;
    case 'deck-name-save':
      handleDeckNameSave();
      break;
    case 'deck-status':
      ui.deckStatus = actionEl.dataset.value || 'all';
      ui.deckLimit = 60;
      render();
      break;
    case 'filter-star':
      ui.starOnly = !ui.starOnly;
      ui.deckLimit = 60;
      render();
      break;
    case 'focus-deck-search':
      focusLater('deck-search');
      break;
    case 'toggle-star':
      handleToggleStar(actionEl.dataset.wordId);
      break;
    case 'word-edit':
      ui.modal = { type: 'word-edit', wordId: actionEl.dataset.wordId };
      renderModal();
      break;
    case 'word-save':
      handleWordSave();
      break;
    case 'word-delete':
      handleWordDelete(actionEl.dataset.wordId);
      break;
    case 'search-result':
      ui.modal = { type: 'word-edit', wordId: actionEl.dataset.wordId };
      renderModal();
      break;
    case 'manual-deck':
      ui.manualDeckId = actionEl.value;
      break;
    case 'manual-lookup':
      runLookup();
      break;
    case 'manual-save':
      handleManualSave();
      break;
    case 'add-tab':
      ui.addTab = actionEl.dataset.value || 'manual';
      ui.importPreview = null;
      ui.importFileName = '';
      render();
      break;
    case 'import-parse':
      handlePasteParse();
      break;
    case 'import-clear':
      ui.pasteText = '';
      ui.importPreview = null;
      ui.importDeckName = '';
      ui.importFileName = '';
      render();
      break;
    case 'import-confirm':
      handleImportConfirm();
      break;
    case 'import-cancel':
      ui.importPreview = null;
      ui.importFileName = '';
      render();
      break;
    case 'import-backup':
      if (ui.importPreview && ui.importPreview.backup) applyBackupData(ui.importPreview.data);
      break;
    case 'export-backup':
      handleExportBackup();
      break;
    case 'fix-reminder': {
      if (!state.settings.reminderOn) {
        showToast('请先开启每日提醒');
        break;
      }
      syncDailyReminder(state.settings, { promptExact: true }).then((res) => {
        ui.lastReminderSyncAt = Date.now();
        ui.reminderStatus = res.message;
        updateReminderStatusDom();
        showToast(res.message, res.ok && res.exact !== false ? 2400 : 4200);
      });
      break;
    }
    case 'restore-backup':
      document.getElementById('restore-file')?.click();
      break;
    case 'rebuild-today': {
      if (!window.confirm('重建今日队列会清空今日学习计数，并按当前计划重新排队。学习进度不受影响。继续吗？')) break;
      resetToday(state, now);
      saveState(state);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
      render();
      showToast('已重建今日队列');
      break;
    }
    case 'restart-today': {
      restartToday(state, now);
      saveState(state);
      ui.modal = null;
      ui.screen = 'learn';
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
      ui.summaryMasked = false;
      render();
      showToast('今天的学习已重新开始');
      break;
    }
    case 'restart-all': {
      if (!window.confirm('确定要清空全部学习进度吗？所有单词都会变回新词，累计作答和连续学习天数清零。词库、单词、收藏和设置会保留。')) break;
      restartAllProgress(state, now);
      saveState(state);
      ui.modal = null;
      ui.screen = 'learn';
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
      ui.summaryMasked = false;
      render();
      showToast('已清空学习进度，从头开始');
      break;
    }
    case 'restart-deck': {
      const sel = document.getElementById('restart-deck');
      const deckId = (sel && sel.value) || state.settings.activeDeckId;
      const deck = state.decks.find((d) => d.id === deckId);
      if (!deck) {
        showToast('请先选择要清空的词库');
        break;
      }
      if (!window.confirm(`确定要清空「${deck.name}」的学习进度吗？该词库的所有单词会变回新词，对应作答统计一并扣除；词库、单词和收藏会保留。`)) break;
      restartDeckProgress(state, deckId, now);
      saveState(state);
      ui.modal = null;
      ui.screen = 'learn';
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
      ui.summaryMasked = false;
      ui.deckLimit = 60;
      render();
      showToast(`已清空「${deck.name}」的学习进度`);
      break;
    }
    case 'advance-reviews': {
      const n = advanceReviews(state, now);
      if (!n) {
        showToast('还没有可提前复习的已学单词，先学几个新词吧');
        break;
      }
      saveState(state);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
      ui.deckLimit = 60;
      ui.modal = null;
      ui.screen = 'learn';
      const queued = state.today.queue.filter((it) => it && !it.done && it.type === 'review' && !it.retry).length;
      renderModal();
      render();
      showToast(queued ? `已提前排入 ${queued} 个复习词` : '今日复习名额已用完，请调高每日复习数');
      break;
    }
    case 'plan-save':
      handlePlanSave();
      break;
    case 'onboarding-confirm':
      handleOnboardingConfirm();
      break;
    default:
      break;
  }
}

document.addEventListener('click', (e) => {
  if (!state || restoring) return;
  const actionEl = e.target.closest ? e.target.closest('[data-action]') : null;
  if (actionEl) {
    handleAction(actionEl, e);
    return;
  }
  // 点击卡片空白处翻面
  const card = e.target.closest ? e.target.closest('#card') : null;
  if (
    card &&
    !card.classList.contains('peek-card') &&
    !e.target.closest('button') &&
    Date.now() >= suppressCardClickUntil
  ) {
    if (ui.screen === 'drill') {
      ui.flipped = !ui.flipped;
      render();
      return;
    }
    card.classList.toggle('flipped');
    ui.flipped = card.classList.contains('flipped');
  }
});

/* ============================== 横向滑动手势 ============================== */

let learnSwipe = null;
let suppressCardClickUntil = 0;
const SWIPE_IGNORE = 'button, a, input, textarea, select';

document.addEventListener(
  'touchstart',
  (e) => {
    learnSwipe = null;
    if (!state || ui.screen !== 'learn') return;
    if (ui.modal || (state.today && state.today.summaryGroup != null)) return;
    if (!e.touches || e.touches.length !== 1) return;
    const target = e.target;
    const view = document.getElementById('view');
    if (!target || !view || !view.contains(target)) return;
    if (target.closest && target.closest(SWIPE_IGNORE)) return;
    const p = e.touches[0];
    learnSwipe = { x: p.clientX, y: p.clientY, t: Date.now() };
  },
  { passive: true },
);

document.addEventListener(
  'touchend',
  (e) => {
    const start = learnSwipe;
    learnSwipe = null;
    if (!start || !state || ui.screen !== 'learn') return;
    const c = e.changedTouches && e.changedTouches[0];
    if (!c) return;
    const intent = swipeIntent(c.clientX - start.x, c.clientY - start.y, Date.now() - start.t);
    if (intent) suppressCardClickUntil = Date.now() + 400;
    if (intent) handleLearnSwipe(intent);
  },
  { passive: true },
);

document.addEventListener('touchcancel', () => {
  learnSwipe = null;
});

document.addEventListener('input', (e) => {
  if (!state) return;
  const el = e.target;
  if (el.id === 'deck-search') {
    ui.deckQuery = el.value;
    ui.deckLimit = 60;
    scheduleWordListUpdate();
  } else if (el.id === 'search-input') {
    ui.searchQuery = el.value;
    scheduleSearchResultsUpdate();
  } else if (el.id === 'manual-word') {
    ui.manualDraft.word = el.value;
    ui.manualLookup = { status: '', word: '', source: '' };
    updateLookupStatusDom();
    scheduleLookup();
  } else if (el.id === 'manual-phonetic') {
    ui.manualDraft.phonetic = el.value;
  } else if (el.id === 'manual-meaning') {
    ui.manualDraft.meaning = el.value;
  } else if (el.id === 'manual-example') {
    ui.manualDraft.example = el.value;
  } else if (el.id === 'manual-example-zh') {
    ui.manualDraft.exampleZh = el.value;
  } else if (el.id === 'paste-text') {
    ui.pasteText = el.value;
  } else if (el.id === 'import-deck-name') {
    ui.importDeckName = el.value;
  }
});

document.addEventListener('change', (e) => {
  if (!state) return;
  const el = e.target;
  if (el.id === 'import-file') {
    const file = el.files && el.files[0];
    el.value = '';
    handleImportFile(file);
    return;
  }
  if (el.id === 'restore-file') {
    const file = el.files && el.files[0];
    el.value = '';
    handleRestoreFile(file);
    return;
  }
  if (el.id === 'manual-deck') {
    ui.manualDeckId = el.value;
    return;
  }
  if (el.dataset.change === 'mapping') {
    handleMappingChange(el);
    return;
  }
  if (el.dataset.setting) {
    handleSettingChange(el);
  }
});

document.addEventListener('keydown', (e) => {
  if (!state) return;
  if (e.key === 'Enter') {
    if (e.target.id === 'manual-word') {
      e.preventDefault();
      runLookup();
    } else if (e.target.id === 'deck-name-input') {
      e.preventDefault();
      handleDeckNameSave();
    } else if (e.target.id === 'search-input') {
      e.preventDefault();
    }
  } else if (e.key === 'Escape' && ui.modal && ui.modal.type !== 'onboarding') {
    ui.modal = null;
    renderModal();
  }
});

// 供调试/测试使用（不影响页面逻辑）
globalThis.__wordApp = {
  getState: () => state,
  getUi: () => ui,
  rebuildQueue: () => rebuildQueue(state, Date.now()),
};

boot();
