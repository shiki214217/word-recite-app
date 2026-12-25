import test from 'node:test';
import assert from 'node:assert/strict';
import sample from '../src/sample-deck.json' with {type:'json'};
import bundled from '../www/data/examples.json' with {type:'json'};
import { exampleZh, addWord, updateWord, createDeck, createDefaultState, buildDeckExport, normalizeState } from '../src/store.js';
import { parseJSONImport, parseTextTable, buildWordsFromTable } from '../src/importer.js';
import { renderLearn } from '../src/views.js';
import { rebuildQueue } from '../src/queue.js';

test('所有内置英文原句都有中文译文', () => {
  for (const example of [...sample.words.map(w => w.example), ...Object.values(bundled)]) {
    assert.match(exampleZh({example}), /[一-龥]/, example);
  }
  assert.equal(exampleZh({example: 'Try to see it from her perspective.'}), '试着从她的角度看这件事。');
  assert.equal(exampleZh({word:'perspective', example:'A different example.'}), '');
});

test('译文列和释义列互不干扰，重复词的不同例句不混用', () => {
  const table = parseTextTable('单词\t例句翻译\t例句\t释义\ncat\t猫睡了。\tThe cat sleeps.\t猫');
  const w = buildWordsFromTable(table).words[0];
  assert.equal(w.meaning,'猫');
  assert.equal(w.example,'The cat sleeps.');
  assert.equal(w.exampleZh,'猫睡了。');
  const rows = [{word:'cat',example:'A cat.'},w];
  assert.equal(parseJSONImport(JSON.stringify(rows)).words[0].exampleZh,'');
});

test('手工译文随存档和分享保留，改英文后清除旧译文', () => {
  const s=createDefaultState(), d=createDeck(s,'A');
  const {word}=addWord(s,d.id,{word:'cat',example:'A cat.',exampleZh:'一只猫。'});
  assert.equal(exampleZh(normalizeState(s).words[0]),'一只猫。');
  assert.equal(parseJSONImport(JSON.stringify(buildDeckExport(s,d.id))).words[0].exampleZh,'一只猫。');
  updateWord(s,word.id,{example:'Cats sleep.'});
  assert.equal(exampleZh(word),'');
});

test('翻面、答错及回看使用同一译文并转义 HTML', () => {
  const s=createDefaultState(), d=createDeck(s,'A'), now=Date.now();
  const {word}=addWord(s,d.id,{word:'cat',example:'A cat.',exampleZh:'<b>猫</b>'});
  const item=rebuildQueue(s,now).queue[0];
  for(const ui of [{},{hold:{wordId:word.id}},{peek:{index:0},history:[word.id]}]){
    const html=renderLearn(s,ui,{now,item,flipped:true});
    assert.ok(html.includes('&lt;b&gt;猫&lt;/b&gt;'));
  }
});
