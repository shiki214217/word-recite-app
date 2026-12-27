// 在项目根目录运行，需可用的 Playwright 和 Chrome。仅操作临时浏览器上下文。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await browser.newPage({ viewport: { width: 375, height: 667 } });
    const errors = [];
    p.on('pageerror', error => errors.push(error.message));
    p.setDefaultTimeout(4000);
    await p.route('**/*', route => {
      const file = new URL(route.request().url()).pathname.slice(1) || 'index.html';
      return ['app.js','styles.css','index.html'].includes(file)
        ? route.fulfill({ path: 'www/' + file }) : route.abort();
    });
    const click = name => p.locator('[data-action="' + name + '"]:visible').first().click();
    const answer = value => p.locator('[data-action=answer][data-value=' + value + ']').click();
    const ready = () => p.waitForSelector('#card');
    const count = () => p.evaluate(() => __wordApp.getState().today.doneNew);
    await p.clock.install({ time: new Date(2026, 11, 23, 10) });
    await p.goto('http://localhost/');
    await click('onboarding-confirm');
    await ready();
    const legacy = await p.evaluate(() => {
      const s = __wordApp.getState();
      s.settings.dailyNew = 1;
      s.settings.groupSize = 1;
      s.stats.totalAnswered = 123;
      return JSON.stringify(s);
    });
    await p.evaluate(() => new Promise(resolve => {
      const req = indexedDB.deleteDatabase('wordReciter');
      req.onsuccess = resolve;
    }));
    await p.evaluate(() => localStorage.setItem('wordReciter.v1','{broken'));
    await p.reload();
    await p.waitForSelector('#export-raw');
    assert.equal(await p.evaluate(() => localStorage.getItem('wordReciter.v1')), '{broken');
    await p.evaluate(data => localStorage.setItem('wordReciter.v1', data), legacy);
    await p.reload();
    await ready();
    assert.equal(await p.evaluate(() => __wordApp.getState().stats.totalAnswered), 123);
    console.log('PASS 旧存档保护与迁移');
    assert.equal(await p.locator('.card-front .example-zh').count(), 0);
    const zh = await p.locator('.card-back .example-zh').innerText();
    assert.match(zh, /[一-龥]/);
    await answer('unknown');
    assert.equal(await p.locator('.example-zh').innerText(), zh);
    console.log('PASS 旧词库离线例句翻译');
    assert.equal(await count(), 1);
    await click('undo-answer');
    assert.equal(await count(), 0);
    await answer('know');
    await answer('know');
    await p.waitForSelector('.summary-page');
    await click('undo-answer');
    assert.equal(await count(), 0);
    console.log('PASS 释义页与小结撤销');
    await p.evaluate(() => {
      const original = IDBObjectStore.prototype.put;
      window.resumeWrites = () => { IDBObjectStore.prototype.put = original; };
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'head') throw new DOMException('full', 'QuotaExceededError');
        return original.call(this, value, key);
      };
    });
    await answer('unknown');
    await p.waitForSelector('#save-warning');
    const diskCount = await p.evaluate(() => new Promise(resolve => {
      const req = indexedDB.open('wordReciter');
      req.onsuccess = () => {
        const store = req.result.transaction('snapshots').objectStore('snapshots');
        const head = store.get('head');
        head.onsuccess = () => {
          const data = store.get('data' + head.result);
          data.onsuccess = () => resolve(data.result.today.doneNew);
        };
      };
    }));
    assert.equal(diskCount, 0);
    await p.evaluate(() => window.resumeWrites());
    await click('retry-save');
    await p.waitForSelector('#save-warning', { state: 'hidden' });
    await p.reload();
    await ready();
    assert.equal(await count(), 1);
    console.log('PASS 写入失败提示、重试、重启恢复');
    await answer('know');
    await answer('know');
    await click('next-group');
    await p.waitForSelector('#wait-countdown');
    await p.waitForTimeout(200);
    await p.reload();
    await p.waitForSelector('#wait-countdown');
    await p.clock.fastForward(601000);
    await p.getByText('延迟复测', { exact: true }).first().waitFor();
    await answer('know');
    await answer('know');
    await p.getByText('今日任务完成').waitFor();
    assert.equal(await count(), 1);
    await click('undo-answer');
    await ready();
    console.log('PASS 延迟复测、跨重启倒计时、完成页撤销');
    await p.waitForTimeout(250);
    await p.evaluate(() => new Promise(resolve => {
      const req = indexedDB.open('wordReciter');
      req.onsuccess = () => {
        const tx = req.result.transaction('snapshots', 'readwrite');
        const store = tx.objectStore('snapshots');
        const key = store.get('head');
        key.onsuccess = () => store.put({}, 'data' + key.result);
        tx.oncomplete = resolve;
      };
    }));
    await p.reload();
    p.once('dialog', d => d.accept());
    await p.locator('#recover-last').click();
    await p.waitForFunction(() => window.__wordApp?.getState()?.today?.doneNew === 1);
    assert.deepEqual(errors, []);
    console.log('PASS 主存档损坏后恢复上份快照');
    await p.locator('[data-screen="stats"]').click();
    const metrics = p.locator('.recall-metric b');
    assert.deepEqual(await metrics.allTextContents(), ['0%', '0%']);
    await p.locator('[data-screen="learn"]').click();
    await p.getByText('今日任务完成').waitFor();
    assert.equal(await p.getByText('下一天').count(), 0);
    const date = await p.evaluate(() => __wordApp.getState().today.date);
    await click('continue-study');
    await ready();
    assert.equal(await count(), 1);
    assert.equal(await p.evaluate(() => __wordApp.getState().today.date), date);
    await answer('know');
    await answer('know');
    await click('next-group');
    await p.getByText('今日任务完成').waitFor();
    assert.equal(await count(), 2);
    await p.locator('[data-screen="stats"]').click();
    assert.deepEqual(await metrics.allTextContents(), ['50%', '50%']);
    await p.waitForTimeout(300);
    await p.reload();
    await p.locator('[data-screen="stats"]').click();
    await metrics.first().waitFor();
    assert.deepEqual(await metrics.allTextContents(), ['50%', '50%']);
    assert.equal(await p.evaluate(() => __wordApp.getState().settings.dailyNew), 1);
    assert.deepEqual(errors, []);
    console.log('PASS 继续学习、首次回忆正确率和重启恢复');
    const breakdown = p.locator('.recall-breakdown tbody tr');
    assert.match(await breakdown.first().innerText(), /50%/);
    await p.evaluate(() => {
      const s = __wordApp.getState();
      for (const [i, word] of s.words.filter(w => !s.progress[w.id]).slice(0,2).entries()) {
        s.progress[word.id] = { answered:5, interval:3, due:Date.now()+86400000,
          recall:{ date:'2026-12-22', correct:false, attempts:5, hits:2, forgotten:2+i,
            kind:'review', review:{attempts:5,hits:2} } };
      }
    });
    const nav = screen => p.locator('#tabbar [data-screen="' + screen + '"]').click();
    await nav('settings');
    const download = p.waitForEvent('download');
    await click('export-backup');
    const file = await (await download).path();
    const data = JSON.parse(require('node:fs').readFileSync(file,'utf8'));
    assert.equal(data.today.doneNew,2);
    await p.evaluate(() => { __wordApp.getState().today.doneNew = 0; });
    p.once('dialog', d => d.accept());
    await p.locator('#restore-file').setInputFiles({name:'backup.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(data))});
    await p.getByText('今日任务完成').waitFor();
    assert.equal(await count(),2);
    console.log('PASS 设置页完整备份导出与同日恢复');
    await nav('stats');
    assert.match(await breakdown.last().innerText(), /40%/);
    assert.deepEqual(await p.locator('.forgotten-row strong').allTextContents(), ['3 天','2 天']);
    const regular = () => p.evaluate(() => {
      const s=__wordApp.getState();
      return {queue:s.today.queue, stats:s.stats, progress:s.progress};
    });
    const beforeDrill=await regular();
    await click('start-drill');
    await click('drill-flip');
    await click('drill-again');
    await click('drill-flip');
    await click('drill-known');
    await click('drill-undo');
    await click('drill-flip');
    await click('drill-known');
    await p.waitForTimeout(250);
    await p.reload();
    await nav('stats');
    await p.getByText('继续专项复习 · 1 词').waitFor();
    await click('start-drill');
    await p.locator('#card').click();
    await click('drill-known');
    await p.getByText('专项复习完成').waitFor();
    assert.deepEqual(await regular(),beforeDrill);
    assert.deepEqual(errors,[]);
    console.log('PASS 分类正确率、专项练习答错重排、撤销和中断续练');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
