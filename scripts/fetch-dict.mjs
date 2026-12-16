// 下载 ECDICT（MIT 许可）并生成按首字母切分的离线词表 www/data/dict/*.json
// 用法：node scripts/fetch-dict.mjs [--force]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const cacheDir = path.join(root, '.cache');
const rawPath = path.join(cacheDir, 'ecdict.csv');
const outDir = path.join(root, 'www', 'data', 'dict');
const force = process.argv.includes('--force');

const SOURCES = [
  'https://ghproxy.net/https://raw.githubusercontent.com/skywind3000/ECDICT/master/ecdict.csv',
  'https://api.github.com/repos/skywind3000/ECDICT/git/blobs/0e527e22e0e0d22f012b0ed251a8dddd5891773b',
];

async function download() {
  fs.mkdirSync(cacheDir, { recursive: true });
  if (fs.existsSync(rawPath) && fs.statSync(rawPath).size > 5_000_000 && !force) {
    console.log('[dict] 已有缓存', rawPath, fs.statSync(rawPath).size);
    return;
  }
  for (const url of SOURCES) {
    try {
      console.log('[dict] 下载', url);
      const res = await fetch(url, { signal: AbortSignal.timeout(600_000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      let text = await res.text();
      if (url.includes('api.github.com')) {
        const j = JSON.parse(text);
        text = Buffer.from(j.content, j.encoding || 'base64').toString('utf8');
      }
      if (text.length < 5_000_000) throw new Error('内容过小 ' + text.length);
      fs.writeFileSync(rawPath, text, 'utf8');
      console.log('[dict] 已保存', text.length, '字符');
      return;
    } catch (e) {
      console.error('[dict] 失败:', e.message);
    }
  }
  throw new Error('ECDICT 下载失败');
}

// 流式 CSV 解析（支持引号、转义双引号、引号内换行）
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
      } else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c === '\r') { /* skip */ }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function cleanMeaning(s) {
  return String(s || '')
    .replace(/\\n/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\r/g, '')
    .split('\n').map(x => x.trim()).filter(Boolean).join('\n')
    .trim();
}

const EXCHANGE_LABELS = {
  p: '过去式',
  d: '过去分词',
  i: '现在分词',
  '3': '第三人称单数',
  s: '复数',
  r: '比较级',
  t: '最高级',
  '0': '原形',
};

// ECDICT exchange 形如 "d:accepted/p:accepted/i:accepting/3:accepts"，转成可读的中文词形
function fmtForms(exchange, headword) {
  const parts = String(exchange || '').split('/');
  const out = [];
  const seen = new Set();
  for (const part of parts) {
    const i = part.indexOf(':');
    if (i <= 0) continue;
    const code = part.slice(0, i).trim();
    const val = part.slice(i + 1).trim();
    const label = EXCHANGE_LABELS[code];
    if (!label || !val) continue;
    if (val.toLowerCase() === String(headword || '').toLowerCase()) continue;
    const key = label + '|' + val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(`${label} ${val}`);
  }
  return out.join(' · ');
}

async function main() {
  await download();
  const text = fs.readFileSync(rawPath, 'utf8');
  console.log('[dict] 解析 CSV…', text.length);
  const rows = parseCSV(text);
  const header = rows.shift().map(h => h.trim());
  const idx = Object.fromEntries(header.map((h, i) => [h, i]));
  console.log('[dict] 表头', header.join(','), '行数', rows.length);

  const byKey = new Map(); // lower(word) -> {w, p, m, good}
  for (const r of rows) {
    const w = (r[idx.word] || '').trim();
    if (!w || w.length > 30) continue;
    if (!/^[A-Za-z][A-Za-z' -]*$/.test(w)) continue;
    const m = cleanMeaning(r[idx.translation]);
    if (!m || !/[\u4e00-\u9fff]/.test(m)) continue;
    const p = (r[idx.phonetic] || '').trim();
    const tag = (r[idx.tag] || '').trim();
    const oxford = (r[idx.oxford] || '').trim() === '1';
    const collins = parseInt(r[idx.collins] || '0', 10) || 0;
    const bnc = parseInt(r[idx.bnc] || '0', 10) || 0;
    const frq = parseInt(r[idx.frq] || '0', 10) || 0;
    const good = !!(tag || oxford || collins || (bnc && bnc <= 60000) || (frq && frq <= 60000));
    const key = w.toLowerCase();
    const prev = byKey.get(key);
    const forms = fmtForms(r[idx.exchange], w);
    const cur = { w, p, m, forms, good, exact: w === key, rank: Math.min(bnc || 1e9, frq || 1e9) };
    if (!prev) byKey.set(key, cur);
    else {
      // 优先保留“好词条”（考试标签/词频），其次小写原形，其次词频高的
      const score = (x) => (x.good ? 4 : 0) + (x.exact ? 2 : 0);
      const better = score(cur) > score(prev) || (score(cur) === score(prev) && cur.rank < prev.rank);
      if (better) byKey.set(key, cur);
    }
  }
  const all = [...byKey.values()];
  const good = all.filter(x => x.good);
  console.log('[dict] 含中文释义词条', all.length, '其中考试/高频词条', good.length);
  fs.mkdirSync(outDir, { recursive: true });
  // 采用 good 集合，保证体积可控
  const chunks = new Map();
  for (const x of good) {
    const ch = /^[a-z]/.test(x.w) ? x.w[0].toLowerCase() : 'other';
    if (!chunks.has(ch)) chunks.set(ch, []);
    chunks.get(ch).push([x.w, x.p, x.m, x.forms]);
  }
  let total = 0;
  const manifest = {};
  for (const [ch, arr] of [...chunks.entries()].sort()) {
    const file = ch + '.json';
    fs.writeFileSync(path.join(outDir, file), JSON.stringify(arr), 'utf8');
    manifest[ch] = arr.length;
    total += arr.length;
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ source: 'ECDICT (MIT)', count: total, chunks: manifest }), 'utf8');
  console.log('[dict] 已生成', chunks.size, '个分片，', total, '词条 ->', outDir);
}

main().catch(e => { console.error(e); process.exit(1); });
