'use client';

import { useEffect } from 'react';

/**
 * Worker H (round 4, wave 2b) — registers the sfraa service worker
 * (public/sw.js). Production-only, and only when the browser supports
 * service workers; any failure is silent so registration can never break
 * the page. Renders nothing.
 */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Silent: offline caching is a progressive enhancement, not a
      // requirement for the app to work.
    });
  }, []);

  return null;
}
