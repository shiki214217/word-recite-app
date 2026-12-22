// 原生能力封装：发音（TTS）、每日提醒（本地通知）、备份导出/分享
import { Capacitor } from '@capacitor/core';

// 旧版单条重复通知的 id，仅用于升级后清理
export const NOTIFICATION_ID = 9001;
// 每日提醒：改用滚动窗口的一次性通知，避免插件在 Doze 下用非唤醒闹钟续期导致提醒失效
export const REMINDER_CHANNEL_ID = 'study-reminder';
export const REMINDER_BASE_ID = 9100;
export const REMINDER_WINDOW_DAYS = 60;

/** 解析 HH:MM 设置，非法值回退到 20:00 */
export function parseReminderTime(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value || '20:00');
  return {
    hour: m ? Math.min(23, Math.max(0, parseInt(m[1], 10))) : 20,
    minute: m ? Math.min(59, Math.max(0, parseInt(m[2], 10))) : 0,
  };
}

/** 生成从下一个提醒时刻开始的连续每日触发时间（本地时区） */
export function buildReminderTimes(hour, minute, days = REMINDER_WINDOW_DAYS, now = Date.now()) {
  const first = new Date(now);
  first.setHours(hour, minute, 0, 0);
  if (first.getTime() <= now + 1000) first.setDate(first.getDate() + 1);
  const out = [];
  for (let i = 0; i < days; i++) {
    out.push(new Date(first.getTime()));
    first.setDate(first.getDate() + 1);
  }
  return out;
}

function reminderCancelList() {
  const list = [{ id: NOTIFICATION_ID }];
  for (let i = 0; i < REMINDER_WINDOW_DAYS; i++) list.push({ id: REMINDER_BASE_ID + i });
  return list;
}

export function isNative() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** 同步状态栏图标明暗：深色主题用浅色文字/图标，浅色主题用深色图标 */
export async function syncStatusBar(dark) {
  if (!isNative()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
  } catch (e) {
    console.warn('设置状态栏样式失败', e);
  }
}

/** 朗读单词：优先原生 TextToSpeech，其次 WebView speechSynthesis */
export async function speak(text, lang = 'en-US') {
  const t = String(text || '').trim();
  if (!t) return false;
  if (isNative()) {
    try {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      await TextToSpeech.stop();
      await TextToSpeech.speak({ text: t, lang, rate: 0.95, pitch: 1.0, volume: 1.0 });
      return true;
    } catch (e) {
      console.warn('原生 TTS 失败，尝试 web speechSynthesis', e);
    }
  }
  try {
    if (typeof globalThis.speechSynthesis === 'undefined') return false;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = lang;
    u.rate = 0.95;
    globalThis.speechSynthesis.cancel();
    globalThis.speechSynthesis.speak(u);
    return true;
  } catch (e) {
    console.warn('speechSynthesis 不可用', e);
    return false;
  }
}

/** 请求通知权限（Android 13+ 需要用户授权） */
export async function requestNotificationPermission() {
  if (!isNative()) return 'web';
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const cur = await LocalNotifications.checkPermissions();
    if (cur.display === 'granted') return 'granted';
    const res = await LocalNotifications.requestPermissions();
    return res.display;
  } catch (e) {
    console.warn('通知权限请求失败', e);
    return 'error';
  }
}

/**
 * 同步每日提醒：开启时把未来 REMINDER_WINDOW_DAYS 天按 HH:MM 逐条排成一次性精确通知，
 * 关闭时全部取消。每次打开 App / 回到前台都会续期窗口，因此不再依赖插件的重复提醒续期。
 * options.promptExact=true 时（用户主动改设置）会引导开启系统的“闹钟和提醒”权限。
 * 返回 { ok, message, exact?, count? }
 */
export async function syncDailyReminder(settings, options = {}) {
  if (!isNative()) return { ok: false, message: '浏览器中仅保存设置，不发送系统通知' };
  const promptExact = !!options.promptExact;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    try {
      await LocalNotifications.cancel({ notifications: reminderCancelList() });
    } catch {
      /* 可能本来就没有安排 */
    }
    if (!settings.reminderOn) return { ok: true, message: '已关闭每日提醒' };
    const { hour, minute } = parseReminderTime(settings.reminderTime);
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') {
      return { ok: false, message: '未获得通知权限，请在系统设置中允许“背单词”发送通知' };
    }
    // 独立的高重要性通知渠道：响铃 + 振动，避免被归到低优先级静默通知
    try {
      await LocalNotifications.createChannel({
        id: REMINDER_CHANNEL_ID,
        name: '每日学习提醒',
        description: '每天定时提醒你回来背单词',
        importance: 4,
        visibility: 1,
        vibration: true,
        lights: true,
      });
    } catch (e) {
      console.warn('创建提醒渠道失败，将使用默认渠道', e);
    }
    let exact = false;
    try {
      const st = await LocalNotifications.checkExactNotificationSetting();
      exact = st?.exact_alarm === 'granted';
    } catch {
      // Android 12 以下没有精确闹钟权限概念，按允许处理
      exact = true;
    }
    if (!exact && promptExact && typeof LocalNotifications.changeExactNotificationSetting === 'function') {
      try {
        const st = await LocalNotifications.changeExactNotificationSetting();
        exact = st?.exact_alarm === 'granted';
      } catch (e) {
        console.warn('请求精确闹钟权限失败', e);
      }
    }
    const times = buildReminderTimes(hour, minute, REMINDER_WINDOW_DAYS, Date.now());
    const notifications = times.map((date, idx) => ({
      id: REMINDER_BASE_ID + idx,
      title: '背单词',
      body: '今天的单词还在等你，打开 App 学几个吧 📖',
      channelId: REMINDER_CHANNEL_ID,
      autoCancel: true,
      isExactNotification: exact,
      schedule: { at: date.toISOString(), allowWhileIdle: true },
    }));
    const res = await LocalNotifications.schedule({
      notifications,
    });
    const label = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    let suffix = '';
    if (!exact) suffix = '（系统未允许精确闹钟，可能延迟几分钟；可在系统设置中允许“闹钟和提醒”）';
    if (res && res.warning) suffix += `（${res.warning.message || '可能略有延迟'}）`;
    return { ok: true, message: `已设置每日 ${label} 提醒${suffix}`, exact, count: times.length };
  } catch (e) {
    console.warn('设置提醒失败', e);
    return { ok: false, message: '设置提醒失败：' + (e?.message || e) };
  }
}

/** 导出 JSON 文件：原生写入缓存后调用系统分享；浏览器用下载 */
export async function exportBackupFile(jsonText, fileName, options = {}) {
  const title = options.title || '背单词备份';
  const text = options.text || '背单词数据备份（可在设置中恢复）';
  const dialogTitle = options.dialogTitle || '导出备份';
  if (isNative()) {
    try {
      const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');
      await Filesystem.writeFile({
        path: fileName,
        data: jsonText,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      const uriRes = await Filesystem.getUri({ directory: Directory.Cache, path: fileName });
      await Share.share({
        title,
        text,
        url: uriRes.uri,
        dialogTitle,
      });
      return { ok: true };
    } catch (e) {
      console.warn('原生导出失败，尝试浏览器下载', e);
    }
  }
  try {
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: '导出失败：' + (e?.message || e) };
  }
}
