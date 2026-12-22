import test from 'node:test';
import assert from 'node:assert/strict';
import { renderAdd, renderDecks, renderLearn, renderSettings, renderWordList } from '../src/views.js';
import { addWord, createDeck, createDefaultState } from '../src/store.js';
import { applyAnswer, newProgress } from '../src/srs.js';

const base = new Date(2026, 11, 16, 10, 0, 0).getTime();

function makeDeckState() {
  const state = createDefaultState();
  const deck = createDeck(state, '测试词库');
  addWord(state, deck.id, { word: 'easyword', meaning: '简单的词' });
  addWord(state, deck.id, { word: 'otherword', meaning: '另一个词' });
  const easy = state.words.find((w) => w.word === 'easyword');
  const other = state.words.find((w) => w.word === 'otherword');
  state.progress[easy.id] = applyAnswer(newProgress(), 'easy', base);
  state.progress[other.id] = applyAnswer(newProgress(), 'know', base);
  return { state, deck, easy, other };
}

test('词库页：标记为太简单的单词进入「太简单」筛选并在词库中列出', () => {
  const { state, easy, other } = makeDeckState();
  const html = renderWordList(state, { deckStatus: 'easy', deckLimit: 60, deckQuery: '' });
  assert.ok(html.includes('easyword'), '太简单筛选包含已标记单词');
  assert.ok(!html.includes('otherword'), '太简单筛选不包含其他单词');
  assert.ok(html.includes('太简单'), '行内显示太简单标记');
  const all = renderWordList(state, { deckStatus: 'all', deckLimit: 60, deckQuery: '' });
  assert.ok(all.includes('easyword') && all.includes('otherword'), '全部单词仍然列出');
  const decks = renderDecks(state, { deckStatus: 'all', deckQuery: '', starOnly: false });
  assert.ok(decks.includes('data-value="easy"'), '词库页有太简单筛选按钮');
  assert.ok(decks.includes('<b>1</b><span>太简单</span>'), '词库概要显示太简单数量');
  assert.ok(!other.id.includes('easy'));
});

test('学习页：历史存在时显示右滑提示；回看页展示上一个单词并可返回', () => {
  const { state, easy } = makeDeckState();
  const item = { qid: 1, wordId: easy.id, type: 'new', group: 0, counted: false };
  state.today = {
    date: '2026-12-16',
    queue: [item],
    doneReview: 0,
    doneNew: 0,
    totalReview: 0,
    totalNew: 1,
    studied: [],
    seconds: 0,
    summaryGroup: null,
  };
  const ui = {
    hold: null,
    peek: { index: 0 },
    history: [easy.id],
    flipped: false,
    reveal: null,
  };
  const peek = renderLearn(state, ui, { now: base, item, flipped: false });
  assert.ok(peek.includes('上一个单词'));
  assert.ok(peek.includes('右滑查看更早的单词 · 左滑回到当前学习'));
  assert.ok(peek.includes('easyword'));
  assert.ok(peek.includes('简单的词'));
  assert.ok(peek.includes('data-action="back-to-learning"'));
  const normal = renderLearn(state, { ...ui, peek: null }, { now: base, item, flipped: false });
  assert.ok(normal.includes('右滑可回看上一个单词'));
});

test('设置页：提供浅色、深色、跟随系统主题选项，当前主题高亮', () => {
  const state = createDefaultState();
  state.today = {
    date: '2026-12-16',
    queue: [],
    doneReview: 0,
    doneNew: 0,
    totalReview: 0,
    totalNew: 0,
    seconds: 0,
    summaryGroup: null,
  };
  const light = renderSettings(state, {});
  assert.ok(light.includes('data-action="set-theme" data-theme-value="light"'));
  assert.ok(light.includes('data-action="set-theme" data-theme-value="dark"'));
  assert.ok(light.includes('data-action="set-theme" data-theme-value="system"'));
  assert.ok(/theme-option active[^"]*" type="button" data-action="set-theme" data-theme-value="light"/.test(light));
  state.settings.theme = 'dark';
  const dark = renderSettings(state, {});
  assert.ok(/theme-option active[^"]*" type="button" data-action="set-theme" data-theme-value="dark"/.test(dark));
});

test('词库页：显示分享/导入入口，空词库导出禁用；分享词库预览有提示', () => {
  const { state, deck } = makeDeckState();
  const decks = renderDecks(state, { deckStatus: 'all', deckQuery: '', starOnly: false });
  assert.ok(decks.includes('data-action="open-import"'));
  assert.ok(decks.includes('data-action="deck-export"'));
  assert.ok(decks.includes(`data-deck-id="${deck.id}"`));
  assert.ok(decks.includes('导出词库'));
  assert.ok(decks.includes('导入词库'));

  const emptyState = createDefaultState();
  createDeck(emptyState, '空词库');
  const emptyHtml = renderDecks(emptyState, { deckStatus: 'all', deckQuery: '', starOnly: false });
  assert.ok(/data-action="deck-export"[^>]*disabled/.test(emptyHtml));

  const addHtml = renderAdd(state, {
    addTab: 'file',
    importDeckName: '分享词库',
    importPreview: {
      format: 'deck',
      sharedDeck: true,
      words: [{ word: 'apple', meaning: '苹果' }],
      totalRows: 1,
    },
  });
  assert.ok(addHtml.includes('他人分享的词库'));
  assert.ok(addHtml.includes('不含对方的学习进度'));
  assert.ok(addHtml.includes('value="分享词库"'));
});
