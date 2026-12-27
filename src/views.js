// 各页面 HTML 渲染（纯函数，输入 state/ui/ctx，输出字符串）
import { DAY_MS, startOfDay, wordStatus } from './srs.js';
import { nextStudyGroup, recallStats, canUndo, activeDeckWords, deckStatusCounts, forecast7, nextRetryAt, pendingItems } from './queue.js';
import { escapeHtml, icon, STATUS_LABEL, fmtCountdown } from './dom.js';
import { activeDeck, exampleZh } from './store.js';
import { FIELDS, FIELD_LABELS } from './importer.js';

function fmtTotal(today, kind, settings) {
  const unlimited = kind === 'new' ? settings.dailyNewUnlimited : settings.dailyReviewUnlimited;
  if (unlimited) return '不限';
  return kind === 'new' ? today.totalNew : today.totalReview;
}

function relativeTag(progress, now) {
  if (!progress || !progress.lastReviewAt) return '复习';
  const days = Math.round((startOfDay(now) - startOfDay(progress.lastReviewAt)) / DAY_MS);
  if (days <= 0) return '今天学过';
  if (days === 1) return '昨天学过';
  return `${days} 天前学过`;
}

export function renderTabbar(ui) {
  const tabs = [
    { screen: 'learn', icon: 'book', label: '学习' },
    { screen: 'decks', icon: 'layers', label: '词库' },
    { screen: 'stats', icon: 'chart', label: '统计' },
    { screen: 'settings', icon: 'settings', label: '设置' },
  ];
  return tabs
    .map(
      (t) => `<button class="tab ${ui.screen === t.screen ? 'active' : ''}" data-action="nav" data-screen="${t.screen}">
        ${icon(t.icon)}<span>${t.label}</span></button>`,
    )
    .join('');
}

/* ============================== 学习页 ============================== */

function renderExample(word) {
  if (!word.example) return '';
  const zh = exampleZh(word);
  return `<div class="example"><span class="example-tag">例句</span><span lang="en">${escapeHtml(word.example)}</span>
    ${zh ? `<div class="example-zh" lang="zh-CN">${escapeHtml(zh)}</div>` : ''}</div>`;
}

function learnCard(state, item, now, flipped) {
  const word = state.words.find((w) => w.id === item.wordId);
  if (!word) return '';
  const p = state.progress[word.id];
  const tag = item.drill ? '高频遗忘专项' : item.added && !item.counted ? '自由练习' : item.verify ? '延迟复测' : item.retry ? '组内重学' : item.type === 'new' ? '新词' : relativeTag(p, now);
  const meaning = word.meaning || '（暂无释义，可在词库中补全）';
  return `
  <div class="card-stage">
    <div id="card" class="card ${flipped ? 'flipped' : ''}">
      <div class="card-inner">
        <div class="card-face card-front">
          <div class="card-top">
            <span class="due-tag">${escapeHtml(tag)}</span>
            ${item.retry || !item.counted ? '' : `<button class="easy-btn" data-action="easy" data-qid="${item.qid}">标记为太简单</button>`}
          </div>
          <div class="front-main">
            <div class="word-main">${escapeHtml(word.word)}</div>
            <div class="phonetic-row">
              <span class="phonetic">${escapeHtml(word.phonetic || '—')}</span>
              <button class="speak-btn" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon('speaker')}</button>
            </div>
          </div>
          <div class="card-hint">
            <div class="hint-main">尝试回想释义</div>
            <div class="hint-sub">点击空白处查看提示</div>
          </div>
        </div>
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">${escapeHtml(tag)}</span>
            ${item.retry || !item.counted ? '' : `<button class="easy-btn" data-action="easy" data-qid="${item.qid}">标记为太简单</button>`}
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon('speaker')}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ''}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || '暂无')}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || '暂无')}</span></div>
            </div>
            ${renderExample(word)}
          </div>
          <div class="back-hint">点击空白处返回</div>
        </div>
      </div>
    </div>
  </div>`;
}

function learnStatsBar(state) {
  const t = state.today;
  const s = state.settings;
  return `
  <div class="stats-bar${canUndo(state) ? ' has-undo' : ''}">
    <div class="stat-cell"><span>今日复习</span><b>${t.doneReview}/${fmtTotal(t, 'review', s)}</b></div>
    <div class="stat-cell"><span>今日新词</span><b>${t.doneNew}/${fmtTotal(t, 'new', s)}</b></div>
    <div class="stat-cell"><span>学习时间</span><b id="stat-time">${Math.floor((t.seconds || 0) / 60)} min</b></div>
    ${canUndo(state) ? '<button class="undo-btn" type="button" data-action="undo-answer" aria-label="撤销上次作答">撤销</button>' : ''}
    <button class="stat-cell stat-reset" type="button" data-action="open-restart" aria-label="重新开始学习"><span>重新开始</span><b>${icon('restart')}</b></button>
  </div>`;
}

// 点击“不认识”后直接展示单词背面（释义、例句、近义词/词形），等用户点“下一个”
function holdCard(state, word) {
  const meaning = word.meaning || '（暂无释义，可在词库中补全）';
  return `
  <div class="card-stage">
    <div id="card" class="card flipped hold-card">
      <div class="card-inner">
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">不认识 · 稍后再学</span>
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon('speaker')}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ''}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || '暂无')}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || '暂无')}</span></div>
            </div>
            ${renderExample(word)}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// 回看历史单词（展示背面：释义、近义词、词形、例句）
function peekCard(word, idx, total) {
  const meaning = word.meaning || '（暂无释义，可在词库中补全）';
  const isLatest = idx === total - 1;
  return `
  <div class="card-stage">
    <div id="card" class="card flipped peek-card">
      <div class="card-inner">
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">${isLatest ? '回看 · 上一个单词' : '回看 · 更早的单词'}</span>
            <span class="peek-count">往回第 ${total - idx} / ${total}</span>
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon('speaker')}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ''}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || '暂无')}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || '暂无')}</span></div>
            </div>
            ${renderExample(word)}
          </div>
          <div class="back-hint">正在回看，不会改变学习进度</div>
        </div>
      </div>
    </div>
  </div>`;
}

function swipeHint(ui) {
  return ui.history && ui.history.length
    ? `<p class="swipe-hint">右滑可回看上一个单词</p>`
    : '';
}

function groupWordIds(today, group) {
  const ids = [];
  for (const it of (today && today.queue) || []) {
    if (it && it.group === group && !ids.includes(it.wordId)) ids.push(it.wordId);
  }
  return ids;
}

// 一组学完后的“单词小结”页面（列出一组里的单词、释义与发音，可遮挡释义）
function renderGroupSummary(state, ui, group) {
  const words = groupWordIds(state.today, group)
    .map((id) => state.words.find((w) => w.id === id))
    .filter(Boolean);
  const hasNext = (state.today.queue || []).some(
    (it) => it && !it.done && Number.isFinite(it.group) && it.group > group && !it.verify,
  );
  const masked = !!ui.summaryMasked;
  const rows = words
    .map((w) => {
      const meaning = (w.meaning || '暂无释义').replace(/\n/g, '；');
      return `
      <div class="summary-row">
        <div class="summary-info">
          <div class="summary-word">${escapeHtml(w.word)}</div>
          <div class="summary-meaning${masked ? ' masked' : ''}">${escapeHtml(meaning)}</div>
        </div>
        <button class="summary-speak" data-action="speak" data-text="${escapeHtml(w.word)}" aria-label="发音">${icon('speaker')}</button>
      </div>`;
    })
    .join('');
  return `
  <div class="summary-page">
    <div class="summary-head">
      <div class="summary-title">单词小结</div>
      <div class="summary-head-actions">
        <button class="summary-mask-btn" data-action="open-restart">重新开始</button>
        <button class="summary-mask-btn" data-action="toggle-summary-mask">${masked ? '显示释义' : '遮挡设置'}</button>
      </div>
    </div>
    ${canUndo(state) ? '<button class="undo-btn" type="button" data-action="undo-answer">撤销上次作答</button>' : ''}
    <div class="summary-list">${rows}</div>
    <div class="summary-footer">
      <button class="btn-primary full summary-next" data-action="next-group">${hasNext ? '下一组' : state.today.queue.some(it => it.verify && !it.done) ? '继续复测' : '完成学习'}</button>
    </div>
  </div>`;
}

export function renderLearn(state, ui, ctx) {
  const now = ctx.now;
  const t = state.today;
  const deck = activeDeck(state);
  const item = ctx.item;
  const settings = state.settings;

  // 回看：右滑进入上一个单词，右滑继续看更早的，左滑回到下一个（最多回到当前单词）
  if (t.summaryGroup == null && ui.peek && Array.isArray(ui.history) && ui.history.length) {
    const raw = Number(ui.peek.index);
    const idx = Number.isFinite(raw) ? Math.max(0, Math.min(ui.history.length - 1, Math.floor(raw))) : ui.history.length - 1;
    const peekWord = state.words.find((w) => w.id === ui.history[idx]);
    if (peekWord) {
      return `<div class="learn-page peek-page">${learnStatsBar(state)}${peekCard(peekWord, idx, ui.history.length)}
        <button class="btn-primary full peek-back-btn" data-action="back-to-learning">返回继续学习</button>
        <p class="reveal-tip">右滑查看更早的单词 · 左滑回到当前学习</p>
      </div>`;
    }
  }

  // 点击“不认识”：先直接展示释义，点“下一个”继续
  if (ui.hold) {
    const holdWord = state.words.find((w) => w.id === ui.hold.wordId);
    if (holdWord) {
      return `<div class="learn-page">${learnStatsBar(state)}${holdCard(state, holdWord)}
        <button class="btn-primary full next-card-btn" data-action="next-card">下一个</button>
        <p class="reveal-tip">${ui.hold.practice ? '本组末尾再练一次，自由练习不计入统计' : '本组末尾再学，答对后约 10 分钟复测，跨日则明天复习'}</p>
        ${swipeHint(ui)}
      </div>`;
    }
  }
  // 一组学完：先展示本组小结
  if (t.summaryGroup != null) {
    return `<div class="learn-page summary-learn">${renderGroupSummary(state, ui, t.summaryGroup)}</div>`;
  }

  let body = '';
  if (item) {
    const reveal = ui.reveal && ui.reveal.qid === item.qid ? ui.reveal : null;
    body = `${learnCard(state, item, now, ctx.flipped || Boolean(reveal))}
      <div class="answer-row">
        <button class="btn-unknown${reveal && reveal.choice === 'unknown' ? ' chosen' : ''}" data-action="answer" data-value="unknown" data-qid="${item.qid}">不认识</button>
        <button class="btn-know${reveal && reveal.choice === 'know' ? ' chosen' : ''}" data-action="answer" data-value="know" data-qid="${item.qid}">我认识</button>
      </div>
      ${
        reveal
          ? `<p class="reveal-tip">释义和例句已显示：先确认自己是否真的认识，再点下面的按钮（点错可改选）</p>`
          : ''
      }
      ${swipeHint(ui)}`;
  } else {
    const pending = pendingItems(t);
    if (pending.length) {
      const nextAt = nextRetryAt(t);
      body = `
      <div class="state-card">
        <div class="state-emoji">⏳</div>
        <h2>稍等片刻再来</h2>
        <p>还有 <b>${pending.length}</b> 个词待复测，下一次将在<br><b id="wait-countdown" class="countdown">${fmtCountdown((nextAt || now) - now)}</b> 后重新出现</p>
        <div class="state-actions col">
          ${continueControls(state, now)}
          <button class="btn-soft" data-action="drop-retries">跳过本次复测，明天复习</button>
          <button class="btn-ghost" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
        <p class="tiny">可以先离开，稍后回到学习页继续</p>
      </div>`;
    } else if (!deck || deckStatusCounts(state, deck.id).total === 0) {
      body = `
      <div class="state-card">
        <div class="state-emoji">📚</div>
        <h2>${deck ? '当前词库还是空的' : '还没有词库'}</h2>
        <p>${deck ? '添加几个单词，或者粘贴 / 导入一份词表开始吧。' : '先新建一个词库，或导入一份词表。'}</p>
        <div class="state-actions col">
          <button class="btn-primary" data-action="open-add">添加 / 导入单词</button>
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
    } else if (t.studied.length > 0 || t.doneNew > 0 || t.doneReview > 0) {
      body = `
      <div class="state-card complete">
        <div class="state-emoji">🎉</div>
        <h2>今日任务完成</h2>
        <p class="complete-deck">${escapeHtml(deck.name)}</p>
        <div class="complete-stats">
          <div><span>今日复习</span><b>${t.doneReview}<small>/${fmtTotal(t, 'review', settings)}</small></b></div>
          <div><span>今日新词</span><b>${t.doneNew}<small>/${fmtTotal(t, 'new', settings)}</small></b></div>
          <div><span>学习时间</span><b>${Math.floor((t.seconds || 0) / 60)}<small> min</small></b></div>
        </div>
        <div class="state-actions col">
          ${continueControls(state, now)}
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
    } else {
      body = `
      <div class="state-card">
        <div class="state-emoji">🌿</div>
        <h2>今天没有需要学习的单词</h2>
        <p>可能今日新词 / 复习数量设为 0，或者当前词库没有到期需要复习的单词。</p>
        <div class="state-actions col">
          ${continueControls(state, now)}
          <button class="btn-soft" data-action="open-plan">调整今日计划</button>
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
    }
  }

  return `<div class="learn-page">${learnStatsBar(state)}${body}</div>`;
}

/* ============================== 词库页 ============================== */

export function renderWordList(state, ui) {
  const deck = activeDeck(state);
  if (!deck) return '';
  const q = (ui.deckQuery || '').trim().toLowerCase();
  let words = state.words.filter((w) => w.deckId === deck.id);
  if (ui.deckStatus && ui.deckStatus !== 'all') {
    if (ui.deckStatus === 'easy') {
      // 标记为太简单的单词单列一组，方便在词库里查看
      words = words.filter((w) => state.progress[w.id] && state.progress[w.id].easy);
    } else {
      words = words.filter((w) => wordStatus(state.progress[w.id]) === ui.deckStatus);
    }
  }
  if (ui.starOnly) words = words.filter((w) => w.starred);
  if (q) {
    words = words.filter(
      (w) => w.word.toLowerCase().includes(q) || (w.meaning || '').toLowerCase().includes(q),
    );
  }
  if (!words.length) {
    return `<div class="list-empty">没有符合条件的单词${q ? `（搜索：“${escapeHtml(ui.deckQuery)}”）` : ''}</div>`;
  }
  const total = words.length;
  const limit = Math.max(20, Number(ui.deckLimit) || 60);
  const shown = words.slice(0, limit);
  const more = total > shown.length
    ? `<button class="btn-soft full load-more-words" data-action="load-more-words">显示更多（还有 ${total - shown.length} 个）</button>`
    : '';
  return shown
    .map((w) => {
      const st = wordStatus(state.progress[w.id]);
      const isEasy = !!(state.progress[w.id] && state.progress[w.id].easy);
      const meaning = w.meaning
        ? escapeHtml(w.meaning.replace(/\n/g, ' / '))
        : '<span class="pending">待补全释义</span>';
      return `
      <div class="word-row">
        <div class="word-info">
          <div class="word-line">
            <span class="word-text">${escapeHtml(w.word)}</span>
            <span class="status-pill ${st}">${STATUS_LABEL[st]}</span>
            ${isEasy ? '<span class="status-pill easy">太简单</span>' : ''}
          </div>
          <div class="word-sub">${w.phonetic ? `<span class="ph">${escapeHtml(w.phonetic)}</span>` : ''}${meaning}</div>
        </div>
        <div class="word-actions">
          <button class="icon-btn small ${w.starred ? 'starred' : ''}" data-action="toggle-star" data-word-id="${w.id}" title="星标">${icon(w.starred ? 'starFill' : 'star')}</button>
          <button class="icon-btn small" data-action="word-edit" data-word-id="${w.id}" title="编辑">${icon('edit')}</button>
          <button class="icon-btn small danger" data-action="word-delete" data-word-id="${w.id}" title="删除">${icon('trash')}</button>
        </div>
      </div>`;
    })
    .join('') + more;
}

export function renderDecks(state, ui) {
  if (!state.decks.length) {
    return `
    <div class="state-card">
      <div class="state-emoji">📚</div>
      <h2>还没有词库</h2>
      <p>新建一个空词库，或者导入一份词表。</p>
      <div class="state-actions col">
        <button class="btn-primary" data-action="deck-new">新建词库</button>
        <button class="btn-soft" data-action="open-import">导入他人词库</button>
        <button class="btn-ghost" data-action="open-add">手动添加单词</button>
      </div>
    </div>`;
  }
  const deck = activeDeck(state);
  const counts = deckStatusCounts(state, deck.id);
  const learned = counts.total - counts.new;
  const chips = state.decks
    .map(
      (d) => `<button class="deck-chip ${d.id === deck.id ? 'active' : ''}" data-action="select-deck" data-deck-id="${d.id}">
        ${d.id === deck.id ? '<span class="chip-dot"></span>' : ''}${escapeHtml(d.name)}<small>${state.words.filter((w) => w.deckId === d.id).length}</small></button>`,
    )
    .join('');
  const status = ui.deckStatus || 'all';
  const statusChips = [
    ['all', '全部'],
    ['new', '新词'],
    ['learning', '学习中'],
    ['mastered', '已掌握'],
    ['easy', '太简单'],
  ]
    .map(
      ([v, label]) =>
        `<button class="filter-chip ${status === v ? 'active' : ''}" data-action="deck-status" data-value="${v}">${label}</button>`,
    )
    .join('');
  return `
  <div class="decks-page">
    <div class="deck-chips">${chips}<button class="deck-chip add-chip" data-action="deck-new">＋ 新建</button></div>
    <div class="deck-toolbar">
      <div class="deck-heading">
        <div class="deck-name">${escapeHtml(deck.name)}</div>
        <div class="deck-meta">共 ${counts.total} 词 · 已学 ${learned}</div>
      </div>
      <div class="deck-stats">
        <div class="deck-stat"><b>${counts.total}</b><span>总词数</span></div>
        <div class="deck-stat"><b>${learned}</b><span>已学</span></div>
        <div class="deck-stat"><b>${counts.learning}</b><span>学习中</span></div>
        <div class="deck-stat"><b>${counts.mastered}</b><span>已掌握</span></div>
        <div class="deck-stat"><b>${counts.easy}</b><span>太简单</span></div>
      </div>
      <div class="deck-actions">
        <button class="deck-action primary" data-action="open-add">＋ 添加</button>
        <button class="deck-action" data-action="open-import">导入词库</button>
        <button class="deck-action" data-action="deck-export" data-deck-id="${deck.id}" ${counts.total ? '' : 'disabled'}>导出词库</button>
        <button class="deck-action" data-action="deck-rename" data-deck-id="${deck.id}">重命名</button>
        <button class="deck-action danger" data-action="deck-delete" data-deck-id="${deck.id}">删除</button>
      </div>
      <div class="search-box">
        ${icon('search')}
        <input id="deck-search" type="search" placeholder="搜索单词或释义" value="${escapeHtml(ui.deckQuery || '')}" autocomplete="off" autocapitalize="off" spellcheck="false">
      </div>
      <div class="filter-row">
        ${statusChips}
        <button class="filter-chip star-chip ${ui.starOnly ? 'active' : ''}" data-action="filter-star">★ 星标</button>
      </div>
    </div>
    <div id="word-list" class="word-list">${renderWordList(state, ui)}</div>
  </div>`;
}

/* ============================== 添加 / 导入页 ============================== */

function importPreviewHtml(state, ui) {
  const p = ui.importPreview;
  if (!p) return '';
  if (p.backup) {
    const data = p.data || {};
    return `
    <div class="preview-card">
      <div class="preview-title">📦 检测到完整备份文件</div>
      <p class="preview-note">包含 ${(data.decks || []).length} 个词库、${(data.words || []).length} 个单词。恢复会<strong>覆盖当前全部数据</strong>。</p>
      <div class="preview-actions">
        <button class="btn-danger" data-action="import-backup">覆盖并恢复备份</button>
        <button class="btn-soft" data-action="import-cancel">取消</button>
      </div>
    </div>`;
  }
  const parsed = p.parsed;
  const words = p.words || [];
  const mappingHtml =
    parsed && parsed.rows
      ? `<div class="mapping-grid">${FIELDS.map((f) => {
          const sel = (v) =>
            `<option value="${v}" ${parsed.mapping[f] === v ? 'selected' : ''}>${
              v === -1 ? '不使用' : `列 ${v + 1}${parsed.headers && parsed.headers[v] ? ' · ' + escapeHtml(parsed.headers[v]) : ''}`
            }</option>`;
          const opts = [];
          if (f !== 'word') opts.push(sel(-1));
          for (let i = 0; i < parsed.columns; i++) opts.push(sel(i));
          return `<label class="mapping-item"><span>${FIELD_LABELS[f]}</span><select data-change="mapping" data-field="${f}">${opts.join('')}</select></label>`;
        }).join('')}</div>`
      : '';
  const rows8 = words.slice(0, 8);
  const isShared = !!p.sharedDeck || p.format === 'deck';
  const previewTable = rows8.length
    ? `<div class="table-wrap"><table class="preview-table">
        <thead><tr><th>单词</th><th>音标</th><th>释义</th><th>例句</th></tr></thead>
        <tbody>${rows8
          .map(
            (w) => `<tr><td><b>${escapeHtml(w.word)}</b></td><td>${escapeHtml(w.phonetic || '—')}</td><td>${escapeHtml(w.meaning || '（待补全）')}</td><td>${escapeHtml(w.example || '—')}<br>${escapeHtml(exampleZh(w))}</td></tr>`,
          )
          .join('')}</tbody>
      </table></div>`
    : '';
  const summary = `共 ${p.totalRows != null ? p.totalRows : words.length + (p.duplicates || 0) + (p.emptySkipped || 0)} 行，去重后 <b>${words.length}</b> 条${p.duplicates ? `，重复 ${p.duplicates} 条` : ''}${p.emptySkipped ? `，跳过空行 ${p.emptySkipped}` : ''}`;
  return `
  <div class="preview-card">
    <div class="preview-title">${isShared ? '🎁 他人分享的词库' : '导入预览'}</div>
    ${isShared ? '<p class="preview-note">将作为新词库导入，只包含词库内容（不含对方的学习进度）；你现有的词库和学习进度不受影响。</p>' : ''}
    <label class="field-label">新词库名称</label>
    <input id="import-deck-name" class="text-input" type="text" maxlength="40" value="${escapeHtml(ui.importDeckName || '')}" placeholder="给新词库起个名字">
    ${mappingHtml}
    <div class="preview-summary">${summary}</div>
    ${previewTable}
    ${rows8.length ? `<div class="tiny">仅预览前 ${rows8.length} 条</div>` : '<div class="list-empty">没有可导入的单词</div>'}
    <div class="preview-actions">
      <button class="btn-primary" data-action="import-confirm" ${words.length ? '' : 'disabled'}>存为新词库（${words.length} 词）</button>
      <button class="btn-soft" data-action="import-cancel">放弃</button>
    </div>
  </div>`;
}

export function renderImportPreview(state, ui) {
  return importPreviewHtml(state, ui);
}

export function renderAdd(state, ui) {
  const tab = ui.addTab || 'manual';
  const tabs = [
    ['manual', '手动添加', 'keyboard'],
    ['paste', '粘贴文本', 'clipboard'],
    ['file', '文件导入', 'file'],
  ]
    .map(
      ([v, label, ic]) =>
        `<button class="add-tab ${tab === v ? 'active' : ''}" data-action="add-tab" data-value="${v}">${icon(ic)}<span>${label}</span></button>`,
    )
    .join('');

  let content = '';
  if (tab === 'manual') {
    const draft = ui.manualDraft || { word: '', phonetic: '', meaning: '', example: '' };
    const deckId = ui.manualDeckId && state.decks.some((d) => d.id === ui.manualDeckId)
      ? ui.manualDeckId
      : state.settings.activeDeckId || state.decks[0]?.id || '';
    const options = state.decks
      .map((d) => `<option value="${d.id}" ${d.id === deckId ? 'selected' : ''}>${escapeHtml(d.name)}</option>`)
      .join('');
    const lookupStatus = ui.manualLookup && ui.manualLookup.status ? ui.manualLookup.status : '';
    content = `
    <div class="form-card">
      ${state.decks.length ? '' : `<div class="inline-warn">还没有词库，<button class="text-btn" data-action="deck-new">先新建一个词库</button></div>`}
      <label class="field-label">目标词库</label>
      <select id="manual-deck" class="select" data-change="manual-deck" ${state.decks.length ? '' : 'disabled'}>
        ${options || '<option value="">（暂无词库）</option>'}
      </select>
      <label class="field-label">单词 <span class="req">*</span></label>
      <input id="manual-word" class="text-input" type="text" value="${escapeHtml(draft.word)}" placeholder="输入英文单词，自动补全音标和释义" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div id="lookup-status" class="lookup-status ${lookupStatus ? 'show' : ''}">${escapeHtml(lookupStatus)}</div>
      <label class="field-label">音标</label>
      <input id="manual-phonetic" class="text-input" type="text" value="${escapeHtml(draft.phonetic)}" placeholder="如 /əˈbændən/，留空可自动补全">
      <label class="field-label">释义</label>
      <textarea id="manual-meaning" class="textarea" rows="3" placeholder="中文释义，留空可自动补全">${escapeHtml(draft.meaning)}</textarea>
      <label class="field-label">例句</label>
      <textarea id="manual-example" class="textarea" rows="2" placeholder="可选">${escapeHtml(draft.example)}</textarea>
      <label class="field-label" for="manual-example-zh">例句翻译</label>
      <textarea id="manual-example-zh" class="textarea" rows="2" placeholder="可选，填写中文译文">${escapeHtml(draft.exampleZh || '')}</textarea>
      <div class="form-actions">
        <button class="btn-primary full" data-action="manual-save">${icon('plus')} 保存并添加下一个</button>
      </div>
      <p class="tiny">保存后会清空表单，方便连续添加下一个单词。</p>
    </div>`;
  } else if (tab === 'paste') {
    content = `
    <div class="form-card">
      <label class="field-label">粘贴词表</label>
      <textarea id="paste-text" class="textarea import-textarea" placeholder="示例：
abandon	/əˈbændən/	v. 放弃；抛弃	He decided to abandon the plan.
ability	/əˈbɪləti/	n. 能力；才能
也可以每行一个单词；或粘贴 Markdown 表格。">${escapeHtml(ui.pasteText || '')}</textarea>
      <div class="btn-row">
        <button class="btn-primary" data-action="import-parse">解析并预览</button>
        <button class="btn-soft" data-action="import-clear">清空</button>
      </div>
      <p class="tiny">自动识别 Tab、逗号、分号、竖线分隔与表头；列映射可在预览中调整。</p>
    </div>
    <div id="import-preview">${importPreviewHtml(state, ui)}</div>`;
  } else {
    content = `
    <div class="form-card">
      <div class="file-picker-box">
        <div class="file-emoji">📄</div>
        <div>
          <div class="file-title">选择 CSV / TSV / TXT / JSON 文件</div>
          <div class="tiny">UTF-8 编码。JSON 支持单词数组、{ name, words }、他人分享的词库文件或完整备份文件。</div>
        </div>
        <label class="btn-soft file-btn">选择文件<input type="file" id="import-file" accept=".csv,.tsv,.txt,.json,application/json,text/plain" hidden></label>
      </div>
      ${ui.importFileName ? `<p class="tiny">已选择：${escapeHtml(ui.importFileName)}</p>` : ''}
    </div>
    <div id="import-preview">${importPreviewHtml(state, ui)}</div>`;
  }
  return `<div class="add-page">
    <div class="add-head">
      <button class="add-back" data-action="nav" data-screen="decks">${icon('back')}<span>返回词库</span></button>
      <div class="add-title">添加 / 导入单词</div>
    </div>
    <div class="add-tabs">${tabs}</div>${content}</div>`;
}

/* ============================== 统计页 ============================== */

export function renderStats(state, ui, ctx) {
  const deck = activeDeck(state);
  const counts = deck ? deckStatusCounts(state, deck.id) : { total: 0, new: 0, learning: 0, mastered: 0, easy: 0 };
  const learned = counts.total - counts.new;
  const forecast = forecast7(state, ctx.now);
  const max = Math.max(1, ...forecast.map((f) => f.count));
  const bars = forecast
    .map(
      (f) => `<div class="bar-col">
        <div class="bar-count">${f.count}</div>
        <div class="bar-track"><div class="bar-fill" style="height:${f.count ? Math.max(6, Math.round((f.count / max) * 100)) : 0}%"></div></div>
        <div class="bar-label">${f.label}</div>
      </div>`,
    )
    .join('');
  const today = state.today;
  return `
  <div class="stats-page">
    <div class="stat-grid">
      <div class="mini-card"><span>词库总词数</span><b>${counts.total}</b><small>${deck ? escapeHtml(deck.name) : '未选择词库'}</small></div>
      <div class="mini-card"><span>已学</span><b>${learned}</b><small>作过答的单词</small></div>
      <div class="mini-card"><span>已掌握</span><b>${counts.mastered}</b><small>间隔 ≥ 21 天或毕业</small></div>
      <div class="mini-card"><span>累计作答</span><b>${state.stats.totalAnswered || 0}</b><small>所有词库合计</small></div>
      <div class="mini-card"><span>连续学习天数</span><b>${state.stats.streakDays || 0}<em> 天</em></b><small>保持每日学习</small></div>
      <div class="mini-card"><span>本词库今日用时</span><b>${Math.floor((today.seconds || 0) / 60)}<em> 分钟</em></b><small>学习页停留计时</small></div>
    </div>
    ${renderRecall(state, ctx.now, deck)}
    <div class="chart-card">
      <h3>未来 7 天待复习量 <small>${deck ? escapeHtml(deck.name) : ''}</small></h3>
      <div class="bars">${bars}</div>
      <p class="tiny">第 1 天含今日到期与逾期单词；柱高为相对数量。</p>
    </div>
  </div>`;
}

/* ============================== 设置页 ============================== */

export function renderSettings(state, ui) {
  const s = state.settings;
  const t = state.today;
  const themeKey = s.theme === 'dark' || s.theme === 'system' ? s.theme : 'light';
  const themeOptions = [
    ['light', 'sun', '浅色'],
    ['dark', 'moon', '深色'],
    ['system', 'auto', '跟随系统'],
  ]
    .map(
      ([v, ic, label]) =>
        `<button class="theme-option ${themeKey === v ? 'active' : ''}" type="button" data-action="set-theme" data-theme-value="${v}">${icon(ic)}<span>${label}</span></button>`,
    )
    .join('');
  return `
  <div class="settings-page">
    <div class="setting-card">
      <h3>外观主题</h3>
      <div class="theme-options">${themeOptions}</div>
      <p class="tiny">浅色与深色主题立即生效；选择“跟随系统”会随手机的深色模式自动切换。</p>
    </div>
    <div class="setting-card">
      <h3>今日计划</h3>
      <div class="plan-row">
        <label for="set-new">每日新词数</label>
        <div class="plan-input">
          <input id="set-new" class="num-input" type="number" min="0" step="1" inputmode="numeric" data-setting="dailyNew" value="${s.dailyNew}" ${s.dailyNewUnlimited ? 'disabled' : ''}>
          <label class="check"><input type="checkbox" data-setting="dailyNewUnlimited" ${s.dailyNewUnlimited ? 'checked' : ''}><span>不限</span></label>
        </div>
      </div>
      <div class="plan-row">
        <label for="set-review">每日复习数</label>
        <div class="plan-input">
          <input id="set-review" class="num-input" type="number" min="0" step="1" inputmode="numeric" data-setting="dailyReview" value="${s.dailyReview}" ${s.dailyReviewUnlimited ? 'disabled' : ''}>
          <label class="check"><input type="checkbox" data-setting="dailyReviewUnlimited" ${s.dailyReviewUnlimited ? 'checked' : ''}><span>不限</span></label>
        </div>
      </div>
      <div class="plan-row">
        <label for="set-group">每组单词数</label>
        <div class="plan-input">
          <input id="set-group" class="num-input" type="number" min="1" max="100" step="1" inputmode="numeric" data-setting="groupSize" value="${s.groupSize}">
        </div>
      </div>
      <p class="tiny">修改后立即按新数量重排今日队列，已学进度不会丢失；0 表示今天不做该类。</p>
      <div class="debug-line tiny">今日：复习 ${t.doneReview}/${s.dailyReviewUnlimited ? '不限' : t.totalReview} · 新词 ${t.doneNew}/${s.dailyNewUnlimited ? '不限' : t.totalNew}</div>
    </div>

    <div class="setting-card">
      <h3>每日提醒</h3>
      <div class="plan-row">
        <label for="set-reminder-on">开启每日提醒</label>
        <label class="switch"><input id="set-reminder-on" type="checkbox" data-setting="reminderOn" ${s.reminderOn ? 'checked' : ''}><span class="slider"></span></label>
      </div>
      <div class="plan-row">
        <label for="set-reminder-time">提醒时间</label>
        <input id="set-reminder-time" class="time-input" type="time" data-setting="reminderTime" value="${escapeHtml(s.reminderTime)}" ${s.reminderOn ? '' : 'disabled'}>
      </div>
      <div id="reminder-status" class="tiny reminder-status">${escapeHtml(ui.reminderStatus || '')}</div>
      <div class="btn-row">
        <button class="btn-soft" data-action="fix-reminder">检查 / 修复提醒</button>
      </div>
      <p class="tiny">本地通知，不依赖服务器；Android 13+ 首次开启会请求通知权限。若提醒经常不准时：请在系统设置中允许本应用通知、允许“闹钟和提醒”（精确闹钟），并关闭本应用的电池优化 / 省电限制，允许后台运行与自启动。</p>
    </div>

    <div class="setting-card">
      <h3>今日队列</h3>
      <p class="tiny">每日数量对各词库分别生效。重建只清空当前词库的今日任务和计数。</p>
      <div class="btn-row">
        <button class="btn-soft" data-action="rebuild-today">重建今日队列</button>
        <button class="btn-soft" data-action="advance-reviews">提前复习已学词</button>
      </div>
      <p class="tiny">「提前复习已学词」会把已学单词（含今天刚学的）直接排进今天的复习队列，用来提前练复习。</p>
    </div>

    <div class="setting-card">
      <h3>数据与备份</h3>
      <div class="btn-row">
        <button class="btn-soft" data-action="export-backup">导出完整备份</button>
        <button class="btn-soft" data-action="restore-backup">恢复备份</button>
      </div>
      <input type="file" id="restore-file" accept=".json,application/json" hidden>
      <p class="tiny">完整备份包含所有词库、进度、设置、统计和学习队列。同日接着学，跨日按当天计划排词。恢复会覆盖本机数据。</p>
    </div>

    <div class="setting-card about">
      <h3>关于</h3>
      <p class="tiny">背单词 v2.0.1 · 单机离线可用 · 数据仅保存在本机</p>
      <p class="tiny">离线词表来自 ECDICT（MIT 许可）；例句来自有道词典公开接口并在构建期打包；在线查词兜底来自 dictionaryapi.dev。</p>
    </div>
  </div>`;
}

/* ============================== 弹窗 ============================== */

export function renderSearchResults(state, ui) {
  const deck = activeDeck(state);
  if (!deck) return '<div class="list-empty">还没有词库</div>';
  const q = (ui.searchQuery || '').trim().toLowerCase();
  if (!q) return '<div class="list-empty">输入单词或中文释义搜索当前词库</div>';
  const words = state.words
    .filter(
      (w) =>
        w.deckId === deck.id &&
        (w.word.toLowerCase().includes(q) || (w.meaning || '').toLowerCase().includes(q)),
    )
    .slice(0, 30);
  if (!words.length) return '<div class="list-empty">没有找到匹配的单词</div>';
  return words
    .map(
      (w) => `<button class="search-row" data-action="search-result" data-word-id="${w.id}">
        <span class="search-word">${escapeHtml(w.word)}</span>
        <span class="search-meaning">${escapeHtml((w.meaning || '待补全').replace(/\n/g, ' / '))}</span>
      </button>`,
    )
    .join('');
}

function planFields(s) {
  return `
    <div class="plan-row">
      <label>每日新词数</label>
      <div class="plan-input">
        <input id="plan-new" class="num-input" type="number" min="0" step="1" inputmode="numeric" value="${s.dailyNew}">
        <label class="check"><input type="checkbox" id="plan-new-unlimited" ${s.dailyNewUnlimited ? 'checked' : ''}><span>不限</span></label>
      </div>
    </div>
    <div class="plan-row">
      <label>每日复习数</label>
      <div class="plan-input">
        <input id="plan-review" class="num-input" type="number" min="0" step="1" inputmode="numeric" value="${s.dailyReview}">
        <label class="check"><input type="checkbox" id="plan-review-unlimited" ${s.dailyReviewUnlimited ? 'checked' : ''}><span>不限</span></label>
      </div>
    </div>
    <div class="plan-row">
      <label>每组单词数</label>
      <div class="plan-input">
        <input id="plan-group" class="num-input" type="number" min="1" max="100" step="1" inputmode="numeric" value="${s.groupSize}">
      </div>
    </div>
    <p class="tiny">修改后当天队列立即按新数字重排，已学进度不丢；支持 0 与“不限”。每组学完会先展示本组单词小结。</p>`;
}

export function renderModal(state, ui) {
  const m = ui.modal;
  if (!m) return '';
  const s = state.settings;
  let inner = '';
  let cls = '';
  if (m.type === 'onboarding') {
    cls = 'onboarding';
    inner = `
      <div class="onboard-emoji">📖</div>
      <h2>欢迎使用背单词</h2>
      <p class="modal-desc">先定下每天的小目标吧，之后随时可以在「今日计划」里修改。</p>
      <div class="plan-row"><label for="ob-new">每日新词数</label>
        <div class="plan-input"><input id="ob-new" class="num-input" type="number" min="0" step="1" value="${s.dailyNew}"><label class="check"><input type="checkbox" id="ob-new-unlimited"><span>不限</span></label></div></div>
      <div class="plan-row"><label for="ob-review">每日复习数</label>
        <div class="plan-input"><input id="ob-review" class="num-input" type="number" min="0" step="1" value="${s.dailyReview}"><label class="check"><input type="checkbox" id="ob-review-unlimited"><span>不限</span></label></div></div>
      <div class="plan-row"><label for="ob-group">每组单词数</label>
        <div class="plan-input"><input id="ob-group" class="num-input" type="number" min="1" max="100" step="1" value="${s.groupSize}"></div></div>
      <p class="tiny">默认新词 20 / 复习 80 / 每组 10 个。0 表示今天不做该类；勾选“不限”则不限制数量。</p>
      <button class="btn-primary full" data-action="onboarding-confirm">开始学习</button>`;
  } else if (m.type === 'plan') {
    inner = `
      <div class="modal-head"><h3>✨ 今日计划</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      ${planFields(s)}
      <div class="advance-row">
        <button class="btn-soft full" data-action="advance-reviews">提前复习已学词</button>
        <p class="tiny">把已学单词（含今天刚学的）提前排进今天的复习队列，今日计数与学习进度保留。</p>
      </div>
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="plan-save">保存并重排</button>
      </div>`;
  } else if (m.type === 'restart') {
    const decks = Array.isArray(state.decks) ? state.decks : [];
    const activeId = state.settings.activeDeckId || (decks[0] && decks[0].id);
    const deckOptions = decks
      .map(
        (d) =>
          `<option value="${escapeHtml(d.id)}" ${d.id === activeId ? 'selected' : ''}>${escapeHtml(d.name)}</option>`,
      )
      .join('');
    inner = `
      <div class="modal-head"><h3>重新开始学习</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <p class="modal-desc">当前学习进行到哪里都可以重新开始，请选择范围：</p>
      <div class="restart-options">
        <button class="restart-option" data-action="restart-today">
          <span class="restart-option-title">重新开始今天的学习</span>
          <span class="restart-option-desc">仅撤回当前词库今天的作答、计数和学习时长。</span>
        </button>
        <div class="restart-option restart-deck-option">
          <span class="restart-option-title">清空单个词库的学习进度</span>
          <span class="restart-option-desc">只把所选词库的单词变回新词并扣除对应作答统计，其他词库不受影响；词库、单词和收藏保留。</span>
          <div class="restart-deck-row">
            <select id="restart-deck" class="text-input restart-deck-select" aria-label="选择要清空进度的词库" ${decks.length ? '' : 'disabled'}>${deckOptions}</select>
            <button class="btn-soft restart-deck-btn" data-action="restart-deck" type="button" ${decks.length ? '' : 'disabled'}>清空该词库进度</button>
          </div>
        </div>
        <button class="restart-option danger" data-action="restart-all">
          <span class="restart-option-title">清空全部学习进度，从头开始</span>
          <span class="restart-option-desc">所有词库的单词都变回新词，累计作答和连续学习天数清零。词库、单词、收藏和设置保留。</span>
        </button>
      </div>
      <div class="modal-actions">
        <button class="btn-soft full" data-action="close-modal">取消</button>
      </div>`;
  } else if (m.type === 'search') {
    inner = `
      <div class="modal-head"><h3>搜索单词</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <input id="search-input" class="text-input" type="search" placeholder="搜索当前词库的单词或释义" value="${escapeHtml(ui.searchQuery || '')}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div id="search-results" class="search-results">${renderSearchResults(state, ui)}</div>`;
  } else if (m.type === 'deck-name') {
    inner = `
      <div class="modal-head"><h3>${m.mode === 'rename' ? '重命名词库' : '新建词库'}</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <label class="field-label">词库名称</label>
      <input id="deck-name-input" class="text-input" type="text" maxlength="40" value="${escapeHtml(m.value || '')}" placeholder="例如：考研核心词">
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="deck-name-save">确定</button>
      </div>`;
  } else if (m.type === 'word-edit') {
    const w = state.words.find((x) => x.id === m.wordId);
    if (!w) return '';
    cls = 'word-modal';
    inner = `
      <div class="modal-head"><h3>编辑单词</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <label class="field-label">单词 <span class="req">*</span></label>
      <input id="we-word" class="text-input" type="text" value="${escapeHtml(w.word)}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <label class="field-label">音标</label>
      <input id="we-phonetic" class="text-input" type="text" value="${escapeHtml(w.phonetic || '')}">
      <label class="field-label">释义</label>
      <textarea id="we-meaning" class="textarea" rows="3">${escapeHtml(w.meaning || '')}</textarea>
      <label class="field-label">例句</label>
      <textarea id="we-example" class="textarea" rows="2">${escapeHtml(w.example || '')}</textarea>
      <label class="field-label" for="we-example-zh">例句翻译</label>
      <textarea id="we-example-zh" class="textarea" rows="2">${escapeHtml(exampleZh(w))}</textarea>
      <label class="check starred-check"><input type="checkbox" id="we-starred" ${w.starred ? 'checked' : ''}><span>星标收藏</span></label>
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="word-save">保存</button>
      </div>`;
  } else {
    return '';
  }
  return `<div class="modal-backdrop" data-action="close-modal-backdrop"><div class="modal ${cls}" role="dialog" aria-modal="true">${inner}</div></div>`;
}

function continueControls(state, now) {
  const group = nextStudyGroup(state, now);
  if (!group.length) return '';
  const reviews = group.filter(it => it.type === 'review').length;
  const fresh = group.length - reviews;
  const plan = [
    reviews ? `复习 ${reviews} 个` : '',
    fresh ? `新词 ${fresh} 个` : '',
  ].filter(Boolean).join(' · ');
  const hint = group[0].counted ? `今日加学 · ${plan}` : `自由练习 ${group.length} 个词，复习日期和统计不变`;
  return `<button class="btn-primary" data-action="continue-study">继续学习</button>
    <div class="tiny">${hint}</div>`;
}

function renderRecall(state, now, deck) {
  const { today, total, frequent, categories } = recallStats(state, now);
  const drill = state.today.drill;
  function score({ hits, attempts }) {
    if (!attempts) return '<span>—</span>';
    return `<b>${Math.round(100 * hits / attempts)}%</b><small>${hits} / ${attempts}</small>`;
  }
  const metric = (label, result) => {
    const percent = result.attempts ? Math.round(100 * result.hits / result.attempts) : 0;
    return `<div class="recall-metric">
      <span>${label}</span>
      <b>${result.attempts ? percent + '%' : '—'}</b>
      <div class="recall-track"><div style="width:${percent}%"></div></div>
      <small>${result.attempts ? `答对 ${result.hits} / ${result.attempts} 次` : '暂无首次作答'}</small>
    </div>`;
  };
  const rows = frequent.slice(0, 10).map(({word, days}) => `
    <div class="forgotten-row">
      <div><b>${escapeHtml(word.word)}</b><span>${escapeHtml(word.meaning || '暂无释义')}</span></div>
      <strong>${days} 天</strong>
      <button class="summary-speak" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="朗读 ${escapeHtml(word.word)}">${icon('speaker')}</button>
    </div>`).join('');
  return `<section class="chart-card recall-card">
      <h3>首次回忆正确率 <small>${escapeHtml(deck?.name || '')}</small></h3>
      <div class="recall-grid">${metric('今日', today)}${metric('累计', total)}</div>
      <table class="recall-breakdown">
        <thead><tr><th>分类</th><th>今日</th><th>累计</th></tr></thead>
        <tbody>
          <tr><th>新词认识率</th><td>${score(categories.new.today)}</td><td>${score(categories.new.total)}</td></tr>
          <tr><th>复习正确率</th><td>${score(categories.review.today)}</td><td>${score(categories.review.total)}</td></tr>
        </tbody>
      </table>
      <p class="tiny">每词每天只计首次新学或到期复习。「我认识」和「太简单」算答对。分类从 v2.0.5 开始记录。</p>
    </section>
    <section class="chart-card recall-card">
      <h3>高频遗忘单词 <small>${frequent.length > 10 ? '前 10 个' : '当前词库'}</small></h3>
      ${frequent.length || drill ? `<button class="btn-primary full drill-start" data-action="start-drill">${drill ? '继续专项复习' : '开始专项复习'} · ${drill?.ids.length || frequent.length} 词</button>` : ''}
      ${rows || '<p class="tiny">还没有在两个不同日期忘记的复习词。</p>'}
      <p class="tiny">按到期复习首次答错的天数排序，至少 2 天上榜。专项练习不计入正确率。</p>
    </section>`;
}

export function renderDrill(state, ui, now) {
  const drill = state.today.drill;
  const undo = ui.drillUndo ? '<button class="undo-btn" data-action="drill-undo">撤销</button>' : '';
  const back = '<button class="btn-soft" data-action="nav" data-screen="stats">返回统计</button>';
  if (!drill) {
    return `<div class="learn-page"><section class="state-card">
      <h2>专项复习完成</h2><p>本轮已练完 ${ui.drillUndo?.total || 0} 个词</p>
      <div class="state-actions col">${back}${undo}</div></section></div>`;
  }
  const wordId = drill.ids[0];
  const item = { wordId, drill: true, counted: false };
  const id = escapeHtml(wordId);
  return `<div class="learn-page">
    <div class="drill-head">${back}<b>剩余 ${drill.ids.length} / ${drill.total}</b>${undo}</div>
    ${learnCard(state, item, now, ui.flipped)}
    ${ui.flipped ? `<div class="answer-row">
      <button class="btn-unknown" data-action="drill-again" data-id="${id}">再练一次</button>
      <button class="btn-know" data-action="drill-known" data-id="${id}">记住了</button></div>`
      : '<button class="btn-primary full" data-action="drill-flip">查看释义</button>'}
    <p class="reveal-tip">答错的词排到本轮末尾，正常复习计划不变</p>
  </div>`;
}
