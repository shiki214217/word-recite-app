// 原生能力封装：发音（TTS）、每日提醒（本地通知）、备份导出/分享
import { Capacitor } from '@capacitor/core';

export const NOTIFICATION_ID = 9001;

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
 * 同步每日提醒：开启时按 HH:MM 安排每天重复的本地通知，关闭时取消。
 * 返回 { ok, message }
 */
export async function syncDailyReminder(settings) {
  if (!isNative()) return { ok: false, message: '浏览器中仅保存设置，不发送系统通知' };
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    try {
      await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] });
    } catch {
      /* 可能本来就没有安排 */
    }
    if (!settings.reminderOn) return { ok: true, message: '已关闭每日提醒' };
    const m = /^(\d{1,2}):(\d{2})$/.exec(settings.reminderTime || '20:00');
    const hour = m ? Math.min(23, Math.max(0, parseInt(m[1], 10))) : 20;
    const minute = m ? Math.min(59, Math.max(0, parseInt(m[2], 10))) : 0;
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') {
      return { ok: false, message: '未获得通知权限，请在系统设置中允许“背单词”发送通知' };
    }
    const res = await LocalNotifications.schedule({
      notifications: [
        {
          id: NOTIFICATION_ID,
          title: '背单词',
          body: '今天的单词还在等你，打开 App 学几个吧 📖',
          schedule: {
            on: { hour, minute },
            allowWhileIdle: true,
          },
        },
      ],
    });
    if (res && res.warning) {
      return { ok: true, message: `已设置每日 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} 提醒（${res.warning.message || '可能略有延迟'}）` };
    }
    return { ok: true, message: `已设置每日 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} 提醒` };
  } catch (e) {
    console.warn('设置提醒失败', e);
    return { ok: false, message: '设置提醒失败：' + (e?.message || e) };
  }
}

/** 导出备份：原生写入缓存后调用系统分享；浏览器用下载 */
export async function exportBackupFile(jsonText, fileName) {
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
        title: '背单词备份',
        text: '背单词数据备份（可在设置中恢复）',
        url: uriRes.uri,
        dialogTitle: '导出备份',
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
