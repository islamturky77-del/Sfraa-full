// Store links for the country apps section: open the official store for the
// visitor's own platform, OUTSIDE Sfraa (store app / new tab), so Back
// returns to Sfraa exactly as it was. No per-app store IDs exist in the
// curated data, so each link is the official store search for the app name
// rather than an invented/broken deep link.
import { Capacitor } from '@capacitor/core';
import { APP_STORE_URLS } from './appStoreLinks';

export type StorePlatform = 'ios' | 'android' | 'other';

export function detectStorePlatform(): StorePlatform {
  if (typeof window === 'undefined') return 'other';
  // Capacitor shell: the native platform is authoritative.
  if (Capacitor.isNativePlatform()) {
    const p = Capacitor.getPlatform();
    if (p === 'ios') return 'ios';
    if (p === 'android') return 'android';
  }
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  // iPadOS Safari reports as Macintosh but has touch points.
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

export function appStoreSearchUrl(appName: string): string {
  // Confident official listing if we have one; otherwise the itms-apps
  // scheme opens the App Store app itself on a search for the name
  // (apps.apple.com/search is a 404 on the web, verified 2026-12-17).
  return APP_STORE_URLS[appName]
    ?? `itms-apps://apps.apple.com/search?term=${encodeURIComponent(appName)}`;
}

export function googlePlaySearchUrl(appName: string): string {
  return `https://play.google.com/store/search?q=${encodeURIComponent(appName)}&c=apps`;
}

export function storeUrlFor(platform: StorePlatform, appName: string): string | null {
  if (platform === 'ios') return appStoreSearchUrl(appName);
  if (platform === 'android') return googlePlaySearchUrl(appName);
  return null;
}

/**
 * Open a store URL outside sfraa. In the Capacitor shell '_system' hands the
 * URL to the OS, which opens the App Store / Google Play app; Back returns
 * to sfraa. On the web the caller renders a normal target="_blank" anchor
 * (universal links open the store app on phones), so this is only needed
 * for the native click path.
 */
export function openStoreExternal(url: string): boolean {
  if (Capacitor.isNativePlatform()) {
    window.open(url, '_system');
    return true;
  }
  return false;
}
