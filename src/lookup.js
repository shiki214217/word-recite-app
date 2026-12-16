// 自动查词：优先内置离线词表（ECDICT 子集），查不到走在线兜底 dictionaryapi.dev
const chunkCache = new Map();

function chunkName(word) {
  const ch = word[0].toLowerCase();
  return /^[a-z]$/.test(ch) ? ch : 'other';
}

async function loadChunk(ch) {
  if (chunkCache.has(ch)) return chunkCache.get(ch);
  const res = await fetch(`data/dict/${ch}.json`, { cache: 'force-cache' });
  if (!res.ok) throw new Error('离线词表分片不存在: ' + ch);
  const buf = await res.arrayBuffer();
  const text = new TextDecoder('utf-8').decode(buf);
  const arr = JSON.parse(text);
  const map = new Map();
  for (const row of arr) {
    if (!Array.isArray(row) || !row[0]) continue;
    map.set(String(row[0]).toLowerCase(), {
      w: row[0],
      p: row[1] || '',
      m: row[2] || '',
      f: row[3] || '',
    });
  }
  chunkCache.set(ch, map);
  return map;
}

function validWord(word) {
  return /^[A-Za-z][A-Za-z'\- ]*$/.test(String(word || '').trim());
}

export async function lookupOffline(word) {
  const w = String(word || '').trim();
  if (!validWord(w)) return null;
  try {
    const map = await loadChunk(chunkName(w));
    const hit = map.get(w.toLowerCase());
    if (!hit) return null;
    return { phonetic: hit.p || '', meaning: hit.m || '', forms: hit.f || '', source: 'offline' };
  } catch (e) {
    console.warn('离线查词失败', e);
    return null;
  }
}

export async function lookupOnline(word) {
  const w = String(word || '').trim();
  if (!validWord(w)) return null;
  try {
    const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) return null;
    let phonetic = entry.phonetic || '';
    for (const ph of entry.phonetics || []) {
      if (ph && ph.text) {
        phonetic = ph.text;
        break;
      }
    }
    const lines = [];
    for (const m of entry.meanings || []) {
      const defs = (m.definitions || [])
        .map((d) => d && d.definition)
        .filter(Boolean)
        .slice(0, 2);
      if (defs.length) lines.push(`[${m.partOfSpeech || ''}] ${defs.join('; ')}`);
      if (lines.length >= 3) break;
    }
    if (!lines.length) return null;
    return { phonetic, meaning: lines.join('\n'), source: 'online' };
  } catch (e) {
    console.warn('在线查词失败', e);
    return null;
  }
}

export async function lookupWord(word) {
  const offline = await lookupOffline(word);
  if (offline) return offline;
  const online = await lookupOnline(word);
  if (online) return online;
  return null;
}

// ---- 近义词：宁可少显示，也不显示牵强/罕见/跨义项的结果 ----
// 数据源：Datamuse rel_syn（需要联网），并叠加四道过滤：
//   1) 词频 f >= 1.5（每百万词，剔除生僻词）
//   2) 必须在离线 ECDICT 常用词表里（58,989 词）
//   3) 词性对齐：只看单词首个词性（如 good 只看形容词）
//   4) 中文义项对齐：候选词该词性的中文释义必须包含本词该词性的中文义项
// 最多展示 3 个，查不到就显示「暂无」，不再用 dictionaryapi 兜底。
const POS_TAGS = { n: 'n', v: 'v', adj: 'adj', adv: 'adv' };
const POS_MARKERS = {
  n: 'n', v: 'v', vt: 'v', vi: 'v', vlink: 'v',
  a: 'adj', adj: 'adj', ad: 'adv', adv: 'adv',
  prep: 'prep', conj: 'conj', pron: 'pron', num: 'num',
  int: 'int', interj: 'int', art: 'art', aux: 'aux', modal: 'v', usage: 'other',
};
// 这些单字义项太泛（如「做」「使」「说」），容易撞上无关词，匹配时忽略
const GENERIC_ONE = new Set('使做说干弄搞为成让叫来去到在有是能会要把被给'.split(''));

export function parsePosBlocks(text) {
  const blocks = {};
  let cur = null;
  const re = /^((?:(?:n|vt|vi|v|vlink|a|adj|ad|adv|prep|conj|pron|num|int|interj|art|aux|modal|usage)\.\s*)+)/i;
  for (const line of String(text || '').split(/\n/)) {
    let rest = line.trim();
    let pos = [];
    const m = re.exec(rest);
    if (m) {
      const toks = m[1].match(/[a-z]+\./gi) || [];
      pos = [...new Set(toks.map((t) => POS_MARKERS[t.replace('.', '').toLowerCase()]).filter(Boolean))];
      rest = rest.slice(m[0].length);
      cur = pos[0] || cur;
    }
    if (!rest) continue;
    for (const p of pos.length ? pos : cur ? [cur] : ['other']) (blocks[p] ||= []).push(rest);
  }
  return blocks;
}

export function cjkChunks(text) {
  return String(text || '')
    .split(/[^\u4e00-\u9fff]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// 取本词首要词性的中文义项块（过泛的单字忽略）
function headSense(meaning, offlineMeaning) {
  const blocks = parsePosBlocks(meaning || offlineMeaning || '');
  let pos = Object.keys(blocks)[0] || null;
  let text = pos ? blocks[pos].join(' ') : String(meaning || offlineMeaning || '');
  if (!text && offlineMeaning) {
    const b2 = parsePosBlocks(offlineMeaning);
    pos = Object.keys(b2)[0] || null;
    text = pos ? b2[pos].join(' ') : '';
  }
  let chunks = cjkChunks(text);
  const meaningful = chunks.filter((c) => c.length > 1 || !GENERIC_ONE.has(c));
  if (meaningful.length) chunks = meaningful;
  return { pos, chunks };
}

async function lookupEntry(word) {
  try {
    const map = await loadChunk(chunkName(word));
    return map.get(String(word || '').trim().toLowerCase()) || null;
  } catch {
    return null;
  }
}

export async function lookupSynonyms(word, meaning = '') {
  const w = String(word || '').trim();
  if (!validWord(w)) return '';
  const headEntry = await lookupEntry(w);
  const head = headSense(meaning, headEntry ? headEntry.m : '');
  if (!head.chunks.length) return '';
  const headForms = headEntry ? String(headEntry.f || '') : '';

  let data = [];
  try {
    const res = await fetch(
      `https://api.datamuse.com/words?rel_syn=${encodeURIComponent(w)}&max=100&md=fp`,
      { signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return '';
    data = await res.json();
  } catch (e) {
    console.warn('Datamuse 近义词查询失败', e);
    return '';
  }

  const cands = [];
  for (const item of Array.isArray(data) ? data : []) {
    const cw = String((item && item.word) || '').trim();
    if (!cw || cw.toLowerCase() === w.toLowerCase()) continue;
    let f = 0;
    const tags = [];
    for (const t of (item && item.tags) || []) {
      if (String(t).startsWith('f:')) f = parseFloat(String(t).slice(2)) || 0;
      else if (POS_TAGS[t]) tags.push(POS_TAGS[t]);
    }
    if (f < 1.5) continue;
    if (head.pos && head.pos !== 'other' && !tags.includes(head.pos)) continue;
    // 排除本词自身的屈折/比较级（如 good → best/better）
    if (headForms && new RegExp(`\\b${cw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(headForms)) continue;
    cands.push({ word: cw, f });
  }
  cands.sort((a, b) => b.f - a.f);

  const out = [];
  for (const c of cands) {
    if (out.length >= 3) break;
    const entry = await lookupEntry(c.word);
    if (!entry) continue;
    const blocks = parsePosBlocks(entry.m);
    let text;
    if (head.pos && head.pos !== 'other') text = (blocks[head.pos] || []).join(' ');
    else text = entry.m;
    if (!text.trim()) continue;
    const cchunks = cjkChunks(text);
    const fit = head.chunks.some((hc) =>
      hc.length === 1 ? cchunks.some((cc) => cc.includes(hc)) : cchunks.some((cc) => cc === hc),
    );
    if (fit) out.push(c.word);
  }
  return out.join(', ');
}

// ---- 例句 ----
// 优先用随包下发的离线例句表（对应词库“最常用释义”挑选的例句），
// 不在表里的词再尝试在线查一条词典例句（dictionaryapi.dev，支持跨域）。
let examplesPromise = null;
async function loadBundledExamples() {
  if (!examplesPromise) {
    examplesPromise = fetch('data/examples.json', { cache: 'force-cache' })
      .then((res) => (res.ok ? res.json() : {}))
      .catch(() => ({}));
  }
  return examplesPromise;
}

export async function lookupBundledExample(word) {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return '';
  try {
    const map = await loadBundledExamples();
    return String((map && map[key]) || '').trim();
  } catch {
    return '';
  }
}

const POS_FULL = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb' };

export async function lookupExampleOnline(word, meaning = '') {
  const w = String(word || '').trim();
  if (!validWord(w)) return '';
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return '';
    const data = await res.json();
    const head = headSense(meaning, '');
    const want = head.pos && POS_FULL[head.pos] ? POS_FULL[head.pos] : '';
    let fallback = '';
    for (const entry of Array.isArray(data) ? data : []) {
      for (const m of entry.meanings || []) {
        for (const d of m.definitions || []) {
          const ex = String((d && d.example) || '').trim();
          if (!ex) continue;
          if (want && m.partOfSpeech === want) return ex;
          if (!fallback) fallback = ex;
        }
      }
    }
    return fallback;
  } catch (e) {
    console.warn('在线例句查询失败', e);
    return '';
  }
}

export async function lookupExample(word, meaning = '') {
  const bundled = await lookupBundledExample(word);
  if (bundled) return bundled;
  return lookupExampleOnline(word, meaning);
}
