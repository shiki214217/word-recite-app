import { STORAGE_KEY, readSnapshot } from './store.js';

function result(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// 两份独立快照交替提交。事务失败时，当前快照和上一份均保持原样。
// 词库与作答数据分开，两个槽都已同步词库后，普通作答只写进度。
export async function openSnapshots() {
  const request = indexedDB.open('wordReciter', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('snapshots');
  const db = await result(request);
  db.onversionchange = () => db.close();
  const store = db.transaction('snapshots').objectStore('snapshots');
  const [head, entries] = await Promise.all([result(store.get('head')), result(store.count())]);
  const fresh = entries === 0;
  let slot = head === 0 ? 0 : 1;
  const dirty = [true, true];

  async function read(index) {
    const s = db.transaction('snapshots').objectStore('snapshots');
    const [data, words] = await Promise.all([
      result(s.get('data' + index)), result(s.get('words' + index)),
    ]);
    if (data === undefined && words === undefined) return null;
    return { ...data, words };
  }

  async function load() {
    const raw = fresh ? localStorage.getItem(STORAGE_KEY) : await read(slot);
    if (fresh && raw === null) return { state: null };
    try {
      if (!fresh && head !== 0 && head !== 1) throw new Error('存档索引损坏');
      return { state: readSnapshot(raw) };
    } catch (error) {
      const previous = fresh ? null : await read(1 - slot);
      let fallback = null;
      if (previous) {
        try { fallback = readSnapshot(previous); } catch { /* 仍可手动导入 */ }
      }
      return { error, raw, fallback };
    }
  }

  // 按请求顺序写入。积压时读取最新内存状态，失败后保留待同步标记。
  let tail = Promise.resolve();
  function save(state, catalogChanged = true, recovering = false) {
    const write = async () => {
      if (catalogChanged) dirty.fill(true);
      const next = recovering ? slot : 1 - slot;
      const tx = db.transaction('snapshots', 'readwrite');
      const done = new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || new Error('存档事务已取消'));
      });
      const s = tx.objectStore('snapshots');
      const { words, ...data } = state;
      try {
        if (recovering && !fresh) {
          // 用户确认恢复后仍保留异常原件。
          s.put(recovering.raw, 'damaged');
        }
        if (dirty[next]) s.put(words, 'words' + next);
        s.put(data, 'data' + next);
        s.put(next, 'head');
      } catch (err) {
        tx.abort();
        await done.catch(() => {});
        throw err;
      }
      await done;
      dirty[next] = false;
      slot = next;
    };
    const pending = tail.then(write);
    tail = pending.catch(() => {});
    return pending;
  }
  return { load, save };
}
