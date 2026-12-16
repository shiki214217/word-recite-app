// 手势判定（纯函数，方便单测）

/**
 * 根据一次横向滑动判断方向。
 * dx：结束点 x - 起点 x（向左滑为负数）；dy：纵向位移；dtMs：耗时（毫秒）
 * 返回 'left'（向左滑，回到下一个/更近的单词，最多回到当前单词）、
 *      'right'（向右滑，查看上一个/更早的单词）或 null
 */
export function swipeIntent(dx, dy, dtMs) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dtMs)) return null;
  if (dtMs < 0 || dtMs > 900) return null;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < 48) return null;
  if (ax < ay * 1.4) return null;
  return dx < 0 ? 'left' : 'right';
}
