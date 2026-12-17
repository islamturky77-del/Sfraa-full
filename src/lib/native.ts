// Native features via Capacitor plugins, with web fallbacks so the same
// code works in browser, PWA, and the iOS/Android shells.
import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

export async function shareContent(title: string, text: string, url: string): Promise<void> {
  if (isNative()) {
    const { Share } = await import('@capacitor/share');
    await Share.share({ title, text, url, dialogTitle: title });
    return;
  }
  if (navigator.share) { await navigator.share({ title, text, url }); return; }
  await navigator.clipboard.writeText(url);
}

export async function pickPhoto(): Promise<string | null> {
  if (!isNative()) return null; // web uses <input type=file>
  const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
  const photo = await Camera.getPhoto({ quality: 85, allowEditing: false, resultType: CameraResultType.DataUrl, source: CameraSource.Prompt });
  return photo.dataUrl ?? null;
}

export async function scheduleTripReminder(title: string, body: string, at: Date): Promise<boolean> {
  if (!isNative()) return false;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return false;
  await LocalNotifications.schedule({ notifications: [{ id: Date.now() % 2147483647, title, body, schedule: { at } }] });
  return true;
}

// Fixed id so re-scheduling replaces the previous weekly-challenge reminder
// instead of stacking a new one on every visit to the notifications center.
const WEEKLY_CHALLENGE_REMINDER_ID = 880001;

/** Next Monday 10:00 local time (today if it is Monday before 10:00). */
export function nextWeeklyChallengeReminderAt(now = new Date()): Date {
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0, 0);
  const daysUntilMonday = (8 - at.getDay()) % 7; // Mon=1 … Sun=0
  at.setDate(at.getDate() + daysUntilMonday);
  if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 7);
  return at;
}

/**
 * Schedule (or refresh) a repeating local reminder for the weekly challenge,
 * Mondays 10:00 device-local time. Native only; returns false on web or when
 * notification permission is not granted. Never throws.
 */
export async function scheduleWeeklyChallengeReminder(challengeTitle?: string): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return false;
    await LocalNotifications.cancel({ notifications: [{ id: WEEKLY_CHALLENGE_REMINDER_ID }] }).catch(() => {});
    await LocalNotifications.schedule({
      notifications: [
        {
          id: WEEKLY_CHALLENGE_REMINDER_ID,
          title: '🏆 تحدي سفرة الأسبوعي',
          body: challengeTitle
            ? `تحدي هذا الأسبوع: ${challengeTitle} — شارك بتجربتك واجمع الأصوات!`
            : 'تحدي أسبوعي جديد بدأ على سفرة — شارك بتجربتك واجمع الأصوات!',
          schedule: { at: nextWeeklyChallengeReminderAt(), every: 'week', allowWhileIdle: true },
          extra: { kind: 'weekly_challenge', url: '/challenges' },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

// Offline cache for saved experiences (Preferences on native, localStorage web)
export async function cacheSavedExperiences(items: unknown): Promise<void> {
  const value = JSON.stringify(items);
  if (isNative()) {
    const { Preferences } = await import('@capacitor/preferences');
    await Preferences.set({ key: 'saved_experiences', value });
  } else {
    try { localStorage.setItem('saved_experiences', value); } catch { /* ignore */ }
  }
}
export async function readCachedSavedExperiences<T>(): Promise<T | null> {
  try {
    if (isNative()) {
      const { Preferences } = await import('@capacitor/preferences');
      const { value } = await Preferences.get({ key: 'saved_experiences' });
      return value ? (JSON.parse(value) as T) : null;
    }
    const value = localStorage.getItem('saved_experiences');
    return value ? (JSON.parse(value) as T) : null;
  } catch { return null; }
}


const CAT_REMINDER_ID = 880002;
/** Daily gentle cat reminder at 19:00 local, native only. Never throws. */
export async function setCatReminder(enabled: boolean): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({ notifications: [{ id: CAT_REMINDER_ID }] }).catch(() => {});
    if (!enabled) return true;
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return false;
    const at = new Date(); at.setHours(19, 0, 0, 0);
    if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
    await LocalNotifications.schedule({ notifications: [{ id: CAT_REMINDER_ID,
      title: '🐱 قطة سفرة مستنياك', body: 'ازرع واحصد واكّل قطتك، وكمل مهام النهاردة.',
      schedule: { at, every: 'day', allowWhileIdle: true }, extra: { kind: 'cat_reminder', url: '/game' } }] });
    return true;
  } catch { return false; }
}
