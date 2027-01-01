/**
 * Hardened Offline-First Service Worker for "Trường Sinh Tu Đạo" v2 PWA
 * - Network-First for HTML/JS/CSS/JSON so security & feature updates apply immediately (falls back to cache offline)
 * - Cache-First for /assets/* artwork
 * - Never intercepts /api/* or cross-origin requests
 */
const CACHE_NAME = 'tstd-v2-pwa-12';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/bignum.js',
  './js/security.js',
  './js/realms.js',
  './js/data.js',
  './js/audio.js',
  './js/ai-companion.js',
  './js/engine.js',
  './js/canvas-scene.js',
  './js/ui.js',
  './assets/art/icon-180.png',
  './assets/art/icon-192.png',
  './assets/art/icon-512.png',
  './assets/art/icon-maskable-512.png',
  './assets/art/male_mortal.jpg',
  './assets/art/female_mortal.jpg',
  './assets/art/male_spirit.jpg',
  './assets/art/female_spirit.jpg',
  './assets/art/male_immortal.jpg',
  './assets/art/female_immortal.jpg',
  './assets/art/chaos_formless.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Cache-first for static artwork images
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first for HTML, JS, CSS, manifest so updates take effect immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
