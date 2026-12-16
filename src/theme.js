// 主题解析（纯函数，方便单测）

export const THEMES = ['light', 'dark', 'system'];
export const THEME_LABEL = { light: '浅色', dark: '深色', system: '跟随系统' };

/**
 * 把设置里的主题偏好解析成实际主题。
 * pref: 'light' | 'dark' | 'system'；systemDark: 系统当前是否为深色模式
 * 返回 'light' 或 'dark'
 */
export function resolveTheme(pref, systemDark) {
  if (pref === 'dark') return 'dark';
  if (pref === 'system') return systemDark ? 'dark' : 'light';
  return 'light';
}
