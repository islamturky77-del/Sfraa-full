'use client';

import { useEffect } from 'react';

/**
 * Worker H (round 4, wave 2b) — registers the Sfraa service worker
 * (public/sw.js). Production-only, and only when the browser supports
 * service workers; any failure is silent so registration can never break
 * the page. Renders nothing.
 */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    const onControllerChange = () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    navigator.serviceWorker
      .register('/sw.js?v=table-compass-3', { updateViaCache: 'none' })
      .then((registration) => registration.update())
      .catch(() => {
        // Silent: offline caching is a progressive enhancement, not a
        // requirement for the app to work.
      });
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  return null;
}
