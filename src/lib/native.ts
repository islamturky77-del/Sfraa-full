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
