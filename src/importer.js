// 文本 / 表格 / JSON 词表解析（无 DOM 依赖，可单测）
import { isBackupObject, isDeckShareObject, stripBom } from './store.js';

export const FIELDS = ['word', 'phonetic', 'meaning', 'example', 'exampleZh'];
export const FIELD_LABELS = { word: '单词', phonetic: '音标', meaning: '释义', example: '例句', exampleZh: '例句翻译' };

const ALIASES = {
  word: ['word', 'words', 'term', 'headword', 'spelling', 'english', 'vocab', 'vocabulary', '单词', '英文', '英文单词', '词汇', '单词拼写'],
  phonetic: ['phonetic', 'phonetics', 'ipa', 'pronunciation', '音标', '读音', '发音'],
  meaning: ['meaning', 'definition', 'translation', 'sense', 'explain', '释义', '中文', '中文释义', '意思', '词义', '解释', '翻译'],
  exampleZh: ['exampleZh', 'exampleCn', 'exampleTranslation', 'sentenceTranslation', '例句翻译', '例句中文', '中文例句', '例句译文', '译文'],
  example: ['example', 'examples', 'sentence', 'sample', '例句', '例子', '示例'],
};

export function normalizeHeader(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_\-:：/\\()（）[\]【】.。]+/g, '');
}

const CJK_RE = /[\u4e00-\u9fff]/;

function aliasMatch(text, field) {
  const n = normalizeHeader(text);
  if (!n) return false;
  if (field !== 'exampleZh' && ALIASES.exampleZh.some(a => n === normalizeHeader(a))) return false;
  for (const alias of ALIASES[field]) {
    const a = normalizeHeader(alias);
    if (n === a) return true;
    if (CJK_RE.test(a) && n.includes(a)) return true;
  }
  return false;
}

/** 根据首行猜测表头映射；不是表头则返回 null */
export function guessHeaderMapping(firstRow) {
  if (!firstRow || !firstRow.length) return null;
  const mapping = { word: -1, phonetic: -1, meaning: -1, example: -1, exampleZh: -1 };
  let matched = 0;
  firstRow.forEach((cell, i) => {
    for (const f of FIELDS) {
      if (mapping[f] === -1 && aliasMatch(cell, f)) {
        mapping[f] = i;
        matched += 1;
        break;
      }
    }
  });
  if (mapping.word === -1) return null;
  return matched >= 1 ? mapping : null;
}

export function detectDelimiter(text) {
  const lines = stripBom(text).split(/\r?\n/).filter((l) => l.trim()).slice(0, 30);
  if (!lines.length) return null;
  const candidates = ['\t', '|', ',', ';'];
  let best = null;
  let bestScore = 0;
  for (const d of candidates) {
    let lineHits = 0;
    let count = 0;
    for (const line of lines) {
      const c = line.split(d).length - 1;
      if (c > 0) lineHits += 1;
      count += c;
    }
    const score = lineHits * 100 + count;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return bestScore > 0 ? best : null;
}

function splitDelimitedLine(line, delim) {
  let s = line.trim();
  if (delim === '|') {
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|')) s = s.slice(0, -1);
  }
  const cells = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQ = false;
      } else cur += c;
    } else if (c === '"' && cur.trim() === '') {
      inQ = true;
    } else if (c === delim) {
      cells.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

export function isMarkdownSeparator(line) {
  const t = line.trim();
  if (!t.includes('-')) return false;
  return /^[\s|:\-]+$/.test(t);
}

export function defaultMapping(columnCount) {
  if (columnCount <= 1) return { word: 0, phonetic: -1, meaning: -1, example: -1, exampleZh: -1 };
  if (columnCount === 2) return { word: 0, phonetic: -1, meaning: 1, example: -1, exampleZh: -1 };
  if (columnCount === 3) return { word: 0, phonetic: 1, meaning: 2, example: -1, exampleZh: -1 };
  return { word: 0, phonetic: 1, meaning: 2, example: 3, exampleZh: columnCount === 5 ? 4 : -1 };
}

/**
 * 解析文本表格（粘贴文本 / CSV / TSV / TXT）。
 * 返回 { delimiter, headerSkipped, headers, mapping, rows, columns }
 */
export function parseTextTable(text, opts = {}) {
  const clean = stripBom(text).replace(/\r\n?/g, '\n');
  const delimiter = opts.delimiter !== undefined ? opts.delimiter : detectDelimiter(clean);
  const lines = clean
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !isMarkdownSeparator(l));

  let rows = lines.map((l) => (delimiter ? splitDelimitedLine(l, delimiter) : [l]));
  rows = rows.filter((r) => r.some((c) => c !== ''));
  if (!rows.length) {
    return { delimiter, headerSkipped: false, headers: null, mapping: defaultMapping(1), rows: [], columns: 1 };
  }

  let headers = null;
  let headerSkipped = false;
  let mapping = guessHeaderMapping(rows[0]);
  if (mapping) {
    headerSkipped = true;
    headers = rows[0];
    rows = rows.slice(1);
  } else {
    mapping = defaultMapping(Math.max(...rows.map((r) => r.length)));
  }
  const columns = Math.max(
    headers ? headers.length : 0,
    1,
    ...rows.map((r) => r.length),
  );
  rows = rows.map((r) => {
    const copy = r.slice();
    while (copy.length < columns) copy.push('');
    return copy;
  });
  return { delimiter, headerSkipped, headers, mapping, rows, columns };
}

export function mapRowToWord(row, mapping) {
  const get = (idx) => (idx != null && idx >= 0 ? String(row[idx] ?? '').trim() : '');
  return {
    word: get(mapping.word),
    phonetic: get(mapping.phonetic),
    meaning: get(mapping.meaning),
    example: get(mapping.example),
    exampleZh: get(mapping.exampleZh),
  };
}

export function dedupeWords(records) {
  const map = new Map();
  let duplicates = 0;
  let emptySkipped = 0;
  for (const r of records) {
    const word = String(r && r.word ? r.word : '').trim();
    if (!word) {
      emptySkipped += 1;
      continue;
    }
    const key = word.toLowerCase().replace(/\s+/g, ' ');
    if (map.has(key)) {
      duplicates += 1;
      const prev = map.get(key);
      if (r.exampleZh && r.example && (!prev.example || prev.example === r.example) && !prev.exampleZh) {
        prev.exampleZh = String(r.exampleZh).trim();
      }
      // 后面的重复行若补充了缺失字段，则合并
      for (const f of ['phonetic', 'meaning', 'example', 'forms', 'synonyms']) {
        if (!prev[f] && r[f]) prev[f] = String(r[f]).trim();
      }
      continue;
    }
    map.set(key, {
      word,
      phonetic: String(r.phonetic || '').trim(),
      meaning: String(r.meaning || '').trim(),
      example: String(r.example || '').trim(),
      exampleZh: r.example ? String(r.exampleZh || '').trim() : '',
      forms: String(r.forms || '').trim(),
      synonyms: String(r.synonyms || '').trim(),
    });
  }
  return { words: [...map.values()], duplicates, emptySkipped };
}

export function buildWordsFromTable(parsed) {
  const records = parsed.rows.map((row) => mapRowToWord(row, parsed.mapping));
  return dedupeWords(records);
}

function pickField(obj, field) {
  if (!obj || typeof obj !== 'object') return '';
  for (const [k, v] of Object.entries(obj)) {
    if (v == null) continue;
    if (normalizeHeader(k) === normalizeHeader(field)) return v;
    if (ALIASES[field] && aliasMatch(k, field)) return v;
  }
  return '';
}

function toText(v) {
  if (v == null) return '';
  if (Array.isArray(v)) return v.map(toText).filter(Boolean).join('\n');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v).trim();
}

export function mapJSONWordItem(item) {
  if (typeof item === 'string') return { word: item.trim(), phonetic: '', meaning: '', example: '' };
  if (!item || typeof item !== 'object') return null;
  return {
    word: toText(pickField(item, 'word')),
    phonetic: toText(pickField(item, 'phonetic')),
    meaning: toText(pickField(item, 'meaning')),
    example: toText(pickField(item, 'example')),
    exampleZh: toText(pickField(item, 'exampleZh')),
    forms: toText(pickField(item, 'forms')),
    synonyms: toText(pickField(item, 'synonyms')),
  };
}

/**
 * 解析 JSON：完整备份 / 词库对象 / 单词数组 / 单个单词对象
 */
export function parseJSONImport(text) {
  let data;
  try {
    data = JSON.parse(stripBom(text));
  } catch (e) {
    throw new Error('JSON 格式错误：' + e.message);
  }
  if (isDeckShareObject(data)) {
    const records = [];
    for (const item of data.words) {
      const rec = mapJSONWordItem(item);
      if (rec) records.push(rec);
    }
    const { words, duplicates, emptySkipped } = dedupeWords(records);
    return {
      type: 'words',
      format: 'deck',
      sharedDeck: true,
      name: toText(data.name || data.deckName || data.title || ''),
      words,
      duplicates,
      emptySkipped,
    };
  }
  if (isBackupObject(data)) return { type: 'backup', data };

  let name = '';
  let list = null;
  if (Array.isArray(data)) list = data;
  else if (data && typeof data === 'object' && Array.isArray(data.words)) {
    list = data.words;
    name = toText(data.name || data.deckName || data.title || '');
  } else if (data && typeof data === 'object' && pickField(data, 'word')) {
    list = [data];
  }
  if (!list) throw new Error('无法识别的 JSON 格式：需要单词数组、{ name, words } 对象或完整备份');

  const records = [];
  for (const item of list) {
    const rec = mapJSONWordItem(item);
    if (rec) records.push(rec);
  }
  const { words, duplicates, emptySkipped } = dedupeWords(records);
  return { type: 'words', name, words, duplicates, emptySkipped };
}

export function looksLikeJSON(text) {
  const t = stripBom(text).trim();
  return t.startsWith('{') || t.startsWith('[');
}

/** 通用入口：JSON 走 JSON 解析，其余走文本表格解析；返回统一结构 */
export function parseImportText(text, opts = {}) {
  const clean = stripBom(text);
  if (!clean.trim()) throw new Error('内容为空');
  if (opts.forceJSON || (looksLikeJSON(clean) && tryJSON(clean))) {
    const r = parseJSONImport(clean);
    if (r.type === 'backup') return { type: 'backup', data: r.data };
    return {
      type: 'words',
      format: r.format || 'json',
      sharedDeck: !!r.sharedDeck,
      deckName: r.name,
      words: r.words,
      duplicates: r.duplicates,
      emptySkipped: r.emptySkipped,
    };
  }
  const parsed = parseTextTable(clean, opts);
  const built = buildWordsFromTable(parsed);
  return {
    type: 'words',
    format: 'table',
    parsed,
    deckName: '',
    words: built.words,
    duplicates: built.duplicates,
    emptySkipped: built.emptySkipped,
    totalRows: parsed.rows.length,
  };
}

function tryJSON(text) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}
