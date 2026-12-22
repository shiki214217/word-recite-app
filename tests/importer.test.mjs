import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWordsFromTable,
  dedupeWords,
  parseImportText,
  parseJSONImport,
  parseTextTable,
} from '../src/importer.js';

test('自动识别表头、Tab 分隔与列映射（含音标/释义/例句）', () => {
  const text = [
    'word\tphonetic\tmeaning\texample',
    'abandon\t/əˈbændən/\tv. 放弃；抛弃\tHe decided to abandon the plan.',
    'ability\t/əˈbɪləti/\tn. 能力；才能\tShe has the ability to do it.',
  ].join('\n');
  const res = parseImportText(text);
  assert.equal(res.type, 'words');
  assert.equal(res.format, 'table');
  assert.equal(res.words.length, 2);
  assert.equal(res.words[0].word, 'abandon');
  assert.equal(res.words[0].phonetic, '/əˈbændən/');
  assert.equal(res.words[0].meaning, 'v. 放弃；抛弃');
  assert.match(res.words[0].example, /abandon the plan/);
  assert.equal(res.duplicates, 0);
  assert.equal(res.totalRows, 2);
});

test('纯单词列表：只填单词、其余留空，重复行合并缺失字段', () => {
  const text = ['apple', 'banana', 'APPLE\tn. 苹果', 'cherry'].join('\n');
  const res = parseImportText(text);
  assert.equal(res.words.length, 3);
  const apple = res.words.find((w) => w.word.toLowerCase() === 'apple');
  assert.equal(apple.meaning, 'n. 苹果');
  assert.equal(res.duplicates, 1);
  assert.equal(res.words.find((w) => w.word === 'banana').meaning, '');
});

test('中文表头 + 逗号分隔 + CSV 引号', () => {
  const text = ['单词,音标,释义,例句', 'abandon,/əˈbændən/,"v. 放弃；抛弃","He said ""no"" loudly."'].join(
    '\n',
  );
  const res = parseImportText(text);
  assert.equal(res.words.length, 1);
  assert.equal(res.words[0].meaning, 'v. 放弃；抛弃');
  assert.equal(res.words[0].example, 'He said "no" loudly.');
});

test('Markdown 表格：分隔行被跳过', () => {
  const text = [
    '| 单词 | 音标 | 释义 | 例句 |',
    '| --- | --- | --- | --- |',
    '| abandon | /əˈbændən/ | v. 放弃 | He decided to abandon it. |',
    '| ability | /əˈbɪləti/ | n. 能力 |  |',
  ].join('\n');
  const res = parseImportText(text);
  assert.equal(res.words.length, 2);
  assert.equal(res.words[0].word, 'abandon');
  assert.equal(res.words[1].meaning, 'n. 能力');
});

test('分号分隔与无表头三列默认 word/phonetic/meaning', () => {
  const res = parseImportText('abandon;/əˈbændən/;v. 放弃\nability;/əˈbɪləti/;n. 能力');
  assert.equal(res.words.length, 2);
  assert.equal(res.words[1].word, 'ability');
  assert.equal(res.words[1].phonetic, '/əˈbɪləti/');
  assert.equal(res.words[1].meaning, 'n. 能力');
});

test('手动调整列映射（如第 2 列是释义）', () => {
  const text = 'abandon\tv. 放弃\nability\tn. 能力';
  const parsed = parseTextTable(text);
  parsed.mapping = { word: 0, phonetic: -1, meaning: 1, example: -1 };
  const built = buildWordsFromTable(parsed);
  assert.equal(built.words[0].meaning, 'v. 放弃');
  assert.equal(built.words[0].phonetic, '');
});

test('JSON：词库对象（字段别名）与去重', () => {
  const res = parseJSONImport(
    JSON.stringify({
      name: '考研核心词',
      words: [
        { word: 'abandon', phonetic: '/əˈbændən/', translation: 'v. 放弃' },
        { word: 'ability', meaning: 'n. 能力', example: ['例句一', '例句二'] },
        { word: 'ABANDON', definition: 'v. 抛弃' },
      ],
    }),
  );
  assert.equal(res.type, 'words');
  assert.equal(res.name, '考研核心词');
  assert.equal(res.words.length, 2);
  assert.equal(res.words[0].meaning, 'v. 放弃');
  assert.equal(res.words[1].example, '例句一\n例句二');
  assert.equal(res.duplicates, 1);
});

test('JSON：字符串数组、单对象、完整备份识别', () => {
  assert.equal(parseJSONImport('["apple","banana"]').words.length, 2);
  assert.equal(parseJSONImport('{"word":"apple","meaning":"苹果"}').words[0].meaning, '苹果');
  const backup = parseJSONImport(
    JSON.stringify({
      app: 'word-reciter',
      version: 1,
      decks: [{ id: 'd1', name: 'D' }],
      words: [{ id: 'w1', deckId: 'd1', word: 'apple' }],
      progress: {},
    }),
  );
  assert.equal(backup.type, 'backup');
});

test('parseImportText 自动识别备份 JSON；空内容抛错', () => {
  const backup = parseImportText(
    JSON.stringify({
      app: 'word-reciter',
      version: 1,
      decks: [],
      words: [],
    }),
  );
  assert.equal(backup.type, 'backup');
  assert.throws(() => parseImportText('   '), /内容为空/);
});

test('JSON：他人分享的词库识别为词库导入（不是完整备份），保留词条字段并去重', () => {
  const text = JSON.stringify({
    format: 'word-reciter-deck',
    version: 1,
    name: '分享词库',
    exportedAt: '2026-12-18T00:00:00.000Z',
    wordCount: 3,
    words: [
      { word: 'abandon', meaning: '放弃', synonyms: 'give up', forms: 'abandoned' },
      { word: 'ABANDON', meaning: '抛弃' },
      { word: 'ability', meaning: '能力' },
    ],
  });
  const res = parseJSONImport(text);
  assert.equal(res.type, 'words');
  assert.equal(res.format, 'deck');
  assert.equal(res.sharedDeck, true);
  assert.equal(res.name, '分享词库');
  assert.equal(res.words.length, 2);
  assert.equal(res.duplicates, 1);
  assert.equal(res.words[0].synonyms, 'give up');
  assert.equal(res.words[0].forms, 'abandoned');
  const full = parseImportText(text);
  assert.equal(full.type, 'words');
  assert.equal(full.format, 'deck');
  assert.equal(full.sharedDeck, true);
  assert.equal(full.deckName, '分享词库');
  assert.equal(full.words.length, 2);
});

test('dedupeWords 跳过空词并合并字段', () => {
  const res = dedupeWords([
    { word: '', meaning: '空' },
    { word: 'apple', meaning: '' },
    { word: ' Apple ', meaning: 'n. 苹果' },
    { word: 'banana', meaning: 'n. 香蕉' },
  ]);
  assert.equal(res.words.length, 2);
  assert.equal(res.emptySkipped, 1);
  assert.equal(res.duplicates, 1);
  assert.equal(res.words[0].meaning, 'n. 苹果');
});
