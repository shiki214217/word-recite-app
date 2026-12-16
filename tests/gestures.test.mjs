import test from 'node:test';
import assert from 'node:assert/strict';
import { swipeIntent } from '../src/gestures.js';

test('滑动方向：右滑查看上一个，左滑回到下一个', () => {
  assert.equal(swipeIntent(80, 10, 260), 'right');
  assert.equal(swipeIntent(-80, 10, 260), 'left');
});

test('滑动判定：位移太小、偏纵向或耗时太长都不触发', () => {
  assert.equal(swipeIntent(-20, 0, 200), null);
  assert.equal(swipeIntent(-30, 60, 200), null);
  assert.equal(swipeIntent(-80, 80, 200), null);
  assert.equal(swipeIntent(-80, 0, 1200), null);
  assert.equal(swipeIntent(NaN, 0, 200), null);
});
