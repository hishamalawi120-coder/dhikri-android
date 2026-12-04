import { ADHKAR_ITEMS } from '../data/adhkar';
import { AppSettings, CategoryId, DhikrItem } from '../types/dhikri';
import { isTimeInRange, parseTimeToMinutes } from './dates';
import { playSereneChime } from './sound';

export function canSendNotificationNow(
  settings: AppSettings,
  now: Date = new Date()
): { allowed: boolean; reason?: string } {
  if (!settings.notificationsEnabled) {
    return { allowed: false, reason: 'التنبيهات متوقفة حالياً' };
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const quietStart = parseTimeToMinutes(settings.quietStartTime);
  const quietEnd = parseTimeToMinutes(settings.quietEndTime);

  if (isTimeInRange(nowMinutes, quietStart, quietEnd)) {
    return { allowed: false, reason: 'وقت الهدوء والنوم مفعل حالياً' };
  }

  const activeStart = parseTimeToMinutes(settings.activeStartTime);
  const activeEnd = parseTimeToMinutes(settings.activeEndTime);

  if (!isTimeInRange(nowMinutes, activeStart, activeEnd)) {
    return { allowed: false, reason: 'خارج أوقات التنبيه المحددة' };
  }

  return { allowed: true };
}

export function pickNonRepeatingDhikr(
  allowedCategories: CategoryId[],
  recentIds: string[],
  forcedCategory?: CategoryId,
  customAdhkar: DhikrItem[] = []
): DhikrItem {
  const allItems = [...customAdhkar, ...ADHKAR_ITEMS];
  let pool = allItems.filter((item) =>
    forcedCategory
      ? item.categoryId === forcedCategory
      : allowedCategories.includes(item.categoryId)
  );

  if (pool.length === 0) {
    pool = allItems;
  }

  // Prefer concise Adhkar for periodic notifications unless pool is small
  const shortPool = pool.filter((item) => item.isShortForNotification || item.isCustom);
  const effectivePool = shortPool.length >= 3 ? shortPool : pool;

  const nonRecent = effectivePool.filter((item) => !recentIds.includes(item.id));
  const candidates = nonRecent.length > 0 ? nonRecent : effectivePool;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

export type BrowserPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): BrowserPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function dispatchDhikrSystemNotification(
  dhikr: DhikrItem,
  soundEnabled: boolean,
  onOpenDhikr: (dhikrId: string) => void
): Promise<boolean> {
  if (soundEnabled) {
    playSereneChime();
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }

  if (Notification.permission !== 'granted') {
    return false;
  }

  const title = `ذِكري — ${dhikr.title}`;
  const body = dhikr.text.length > 150 ? `${dhikr.text.slice(0, 147)}...` : dhikr.text;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          dir: 'rtl',
          lang: 'ar',
          tag: `dhikri-${dhikr.id}`,
          data: { dhikrId: dhikr.id },
        });
        return true;
      }
    }

    const notif = new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      dir: 'rtl',
      lang: 'ar',
      tag: `dhikri-${dhikr.id}`,
    });
    notif.onclick = () => {
      window.focus();
      onOpenDhikr(dhikr.id);
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}
