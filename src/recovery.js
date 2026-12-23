import { readSnapshot } from './store.js';
import { exportBackupFile } from './native.js';
import { showToast } from './dom.js';

export function showRecovery(problem, snapshots) {
  console.error('读取本地存档失败', problem.error);
  const view = document.getElementById('view');
  view.innerHTML = `<section class="state-card">
    <h2>无法读取学习存档</h2>
    <p>原始数据未被覆盖。请重试，或选择可用的备份。</p>
    <div class="state-actions col">
      <button id="retry-read" class="btn-primary">重新读取</button>
      ${problem.fallback ? '<button id="recover-last" class="btn-soft">恢复上一份存档</button>' : ''}
      ${problem.raw != null ? '<button id="export-raw" class="btn-soft">导出异常原件</button>' : ''}
      ${snapshots ? '<label class="btn-soft">导入 JSON 备份<input hidden type="file" id="recover-file" accept=".json"></label>' : ''}
    </div></section>`;
  view.querySelector('#retry-read').onclick = () => location.reload();
  const raw = view.querySelector('#export-raw');
  if (raw) raw.onclick = async () => {
    const text = typeof problem.raw === 'string' ? problem.raw : JSON.stringify(problem.raw);
    const res = await exportBackupFile(text, 'wordapp-damaged.json');
    if (!res.ok) showToast(res.message || '导出失败');
  };
  async function recover(next) {
    if (!window.confirm('确定恢复这份存档？共 ' + next.words.length + ' 个单词。')) return;
    try {
      await snapshots.save(next, true, problem);
      location.reload();
    } catch { showToast('恢复失败，请检查存储空间后重试'); }
  }
  const last = view.querySelector('#recover-last');
  if (last) last.onclick = () => recover(problem.fallback);
  const file = view.querySelector('#recover-file');
  if (file) file.onchange = async () => {
    if (!file.files.length) return;
    try { await recover(readSnapshot(await file.files[0].text())); }
    catch { showToast('无法识别备份文件'); }
    file.value = '';
  };
}
