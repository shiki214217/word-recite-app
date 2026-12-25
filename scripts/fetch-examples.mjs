// 为词库生成例句（构建期脚本，不在 App 内运行）。
// 数据源：有道公开 jsonapi 的 blng_sents_part 双语例句，仅用于离线打包；
// 选取规则：优先与本词“首个词性（最常用义项）”的中文释义匹配度最高的例句。
// 用法：node scripts/fetch-examples.mjs [--limit N] [--file ../2025四级词汇闪过-导入版.json] [--out www/data/examples.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const limit = Number(opt('--limit', '0')) || 0;
const srcFile = path.resolve(root, opt('--file', '../2025四级词汇闪过-导入版.json'));
const outFile = path.resolve(root, opt('--out', 'www/data/examples.json'));
const concurrency = Math.max(1, Number(opt('--concurrency', '4')) || 4);

const POS_MARKERS = {
  n: 'n', v: 'v', vt: 'v', vi: 'v', vlink: 'v',
  a: 'adj', adj: 'adj', ad: 'adv', adv: 'adv',
  prep: 'prep', conj: 'conj', pron: 'pron', num: 'num',
  int: 'int', interj: 'int', art: 'art', aux: 'aux', modal: 'v', usage: 'other',
};
const GENERIC_ONE = new Set('使做说干弄搞为成让叫来去到在有是能会要把被给'.split(''));

// 取释义首个词性块的中文义项片段，越靠前权重越高
export function primaryMeaningChunks(meaning) {
  const text = String(meaning || '');
  let block = text;
  let pos = null;
  const re = /^((?:(?:n|vt|vi|v|vlink|a|adj|ad|adv|prep|conj|pron|num|int|interj|art|aux|modal|usage)\.\s*)+)/i;
  for (const line of text.split('\n')) {
    let rest = line.trim();
    const m = re.exec(rest);
    if (m) {
      const toks = m[1].match(/[a-z]+\./gi) || [];
      const p = toks.map((t) => POS_MARKERS[t.replace('.', '').toLowerCase()]).filter(Boolean)[0] || null;
      rest = rest.slice(m[0].length);
      if (pos == null) { pos = p; block = rest; } else if (p === pos) { block += '；' + rest; }
    } else if (pos == null) {
      block += '；' + rest;
    }
  }
  const raw = block
    .split(/[^\u4e00-\u9fff]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks = [];
  for (const c of raw) {
    if (c.length === 1 && GENERIC_ONE.has(c)) continue;
    if (c.length < 2) continue;
    if (!chunks.some((x) => x.text === c)) chunks.push({ text: c, weight: Math.max(1, 3 - chunks.length * 0.7) });
  }
  return chunks;
}

function cleanSentence(s) {
  let t = String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (!/[.!?。！？"”)]$/.test(t)) t += '.';
  return t;
}

export function scorePair(pair, chunks) {
  const en = cleanSentence(pair.sentence || pair['sentence-eng'] || '');
  const zh = String(pair['sentence-translation'] || pair.sentence_translation || '');
  if (!en) return null;
  if (en.length > 240) return null;
  let score = 0;
  for (const c of chunks) {
    if (zh.includes(c.text)) score += c.weight * (c.text.length >= 2 ? 1 : 0.4);
  }
  // 太短或太长的句子略减分
  if (en.length < 16) score -= 0.4;
  if (en.length > 140) score -= (en.length - 140) / 200;
  return { en, zh, score };
}

export function pickExample(pairs, meaning) {
  const chunks = primaryMeaningChunks(meaning);
  let best = null;
  for (const p of pairs || []) {
    const s = scorePair(p, chunks);
    if (!s) continue;
    if (!best || s.score > best.score + 1e-9 || (Math.abs(s.score - best.score) < 1e-9 && s.en.length < best.en.length)) {
      best = s;
    }
  }
  return best ? best.en : '';
}

function extractPairs(json) {
  const bp = json && json.blng_sents_part;
  if (!bp) return [];
  let pairs = bp['sentence-pair'] || bp.sentPair || bp.sentence_pair || [];
  if (!Array.isArray(pairs)) pairs = [pairs];
  return pairs.filter((p) => p && (p.sentence || p['sentence-eng']));
}

async function fetchExamples(word) {
  const url = `https://dict.youdao.com/jsonapi?q=${encodeURIComponent(word)}`;
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) { lastErr = new Error('HTTP ' + res.status); }
      else {
        const text = await res.text();
        let json;
        try { json = JSON.parse(text); } catch { lastErr = new Error('bad json'); continue; }
        return extractPairs(json);
      }
    } catch (e) { lastErr = e; }
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
  }
  throw lastErr || new Error('fetch failed');
}

async function main() {
  const data = JSON.parse(fs.readFileSync(srcFile, 'utf8'));
  let examples = {};
  if (fs.existsSync(outFile)) {
    try { examples = JSON.parse(fs.readFileSync(outFile, 'utf8')); } catch { examples = {}; }
  }
  const zhFile = path.resolve(root, opt('--zh-out', 'src/example-zh.json'));
  const zh = fs.existsSync(zhFile) ? JSON.parse(fs.readFileSync(zhFile, 'utf8')) : {};
  const words = data.words || [];
  let targets = words.filter((w) => w && w.word);
  if (limit > 0) targets = targets.slice(0, limit);
  const total = targets.length;
  let done = 0, ok = 0, miss = 0, failed = 0;
  let cursor = 0;
  const failedWords = [];
  const startedAt = Date.now();
  const save = () => {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(examples), 'utf8');
    fs.writeFileSync(zhFile, JSON.stringify(zh, null, 2) + '\n', 'utf8');
  };
  async function worker() {
    while (cursor < targets.length) {
      const w = targets[cursor++];
      const key = String(w.word).trim().toLowerCase();
      const old = String(w.example || '').trim();
      const current = old || examples[key];
      if (!current || (!zh[current] && !w.exampleZh)) {
        try {
          const pairs = await fetchExamples(w.word);
          const ex = current || pickExample(pairs, w.meaning);
          const match = pairs.map(pair => scorePair(pair, [])).find(row => row?.en === ex && row.zh);
          if (match) zh[ex] = match.zh.replace(/<[^>]*>/g, '').trim();
          if (ex) { examples[key] ||= ex; ok++; } else { miss++; }
        } catch (e) {
          failed++; failedWords.push(w.word);
          console.warn('[fail]', w.word, e.message);
        }
      } else if (!examples[key] && old) {
        examples[key] = old; ok++;
      }
      // 同步写回词库 JSON 的 example 字段
      const use = examples[key] || old || '';
      if (use && !w.example) w.example = use;
      if (zh[w.example] && !w.exampleZh) w.exampleZh = zh[w.example];
      done++;
      if (done % 100 === 0) {
        save();
        fs.writeFileSync(srcFile, JSON.stringify(data, null, 2), 'utf8');
        const sec = ((Date.now() - startedAt) / 1000).toFixed(0);
        console.log(`[examples] ${done}/${total} ok=${ok} miss=${miss} fail=${failed} (${sec}s)`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  save();
  fs.writeFileSync(srcFile, JSON.stringify(data, null, 2), 'utf8');
  const withEx = (data.words || []).filter((w) => String(w.example || '').trim()).length;
  console.log(`[examples] done ${done}/${total} ok=${ok} miss=${miss} fail=${failed} fileWithExample=${withEx}/${words.length}`);
  if (failedWords.length) console.log('[examples] failed words:', failedWords.slice(0, 50).join(', '));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
