/**
 * Sfraa service worker (Worker H, round 4 wave 2b).
 *
 * SAFE, simple, and deliberately boring:
 *  - App shell precached at install: '/', manifest, favicon, generated icons.
 *  - Cache-first: Next.js static assets (/_next/static/*), phrase-audio
 *    MP3s (served cross-origin from Supabase Storage under /audio/ —
 *    responses may be opaque, which is fine to cache; we never break
 *    playback, we only add a cache in front of it), and generated icons.
 *  - Network-first: page navigations and ALL other /api/* calls — never
 *    serve stale API data. A failed navigation falls back to the cached
 *    app shell ('/').
 *  - POSTs (and any non-GET request) are never intercepted and never cached.
 *  - Versioned caches; old versions are deleted on activate.
 *
 * No money rules, demo accounts, or API contracts are touched here.
 * Honest limit (also stated in the PWA install section): API data —
 * experiences, trips, gifts, standings — still needs a connection.
 */

const CACHE_VERSION = 'sfraa-v3-table-compass';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGES_CACHE = `${CACHE_VERSION}-pages`;
const AUDIO_CACHE = `${CACHE_VERSION}-audio`;

// App shell: precached on install so the app opens offline.
const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest?v=table-compass-3',
  '/favicon.svg?v=table-compass-3',
  '/api/icon/192?v=table-compass-3',
  '/api/icon/512?v=table-compass-3',
  '/api/icon/apple?v=table-compass-3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {
        // Install must never fail the page load because one precache
        // URL was unreachable (e.g. offline on first visit).
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('sfraa-') && key !== STATIC_CACHE && key !== PAGES_CACHE && key !== AUDIO_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/** Only cache responses that are usable (ok, or opaque cross-origin). */
function isCacheable(response) {
  return response && (response.ok || response.type === 'opaque');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept non-GET requests (POSTs etc.): pass through untouched.
  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return; // media: let the browser handle it

  const url = new URL(request.url);

  // --- Cache-first: Next.js build assets (immutable, hashed) ---
  if (url.origin === self.location.origin && url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(request).then(
          (cached) =>
            cached ||
            fetch(request).then((response) => {
              if (isCacheable(response)) cache.put(request, response.clone());
              return response;
            }),
        ),
      ),
    );
    return;
  }

  // --- Cache-first: generated PWA icons (immutable PNGs) ---
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/icon/')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(request).then(
          (cached) =>
            cached ||
            fetch(request).then((response) => {
              if (isCacheable(response)) cache.put(request, response.clone());
              return response;
            }),
        ),
      ),
    );
    return;
  }

  // Phrase audio is NEVER intercepted: iOS Safari media playback uses
  // Range requests, and a service worker answering them (especially with
  // cached/opaque responses) breaks playback completely on iPhone.

  // --- Network-first: page navigations ---
  // Fresh HTML when online; cached page (or the app shell) when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheable(response)) {
            const copy = response.clone();
            caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('/')),
        ),
    );
    return;
  }

  // --- Network-first: everything else, including all other /api/* ---
  // API data must never be served stale. We do not cache these responses
  // at all; the fetch simply passes through (and fails offline, honestly).
});
