const CACHE_PREFIX = 'pincod-pwa-';
const CACHE_NAME = 'pincod-pwa-v10';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];
const INDEX_FALLBACK = './index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    if (self.registration.navigationPreload) {
      try {
        await self.registration.navigationPreload.enable();
      } catch (err) {}
    }

    const keys = await caches.keys();
    await Promise.all(keys.map((key) => {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) {
        return caches.delete(key);
      }
      return undefined;
    }));

    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const preloadResponse = await event.preloadResponse;
        if (preloadResponse) {
          if (preloadResponse.ok) {
            cache.put(INDEX_FALLBACK, preloadResponse.clone()).catch(() => {});
          }
          return preloadResponse;
        }
      } catch (err) {}

      try {
        const networkResponse = await fetch(new Request(request, { cache: 'reload' }));
        if (networkResponse && networkResponse.ok) {
          cache.put(INDEX_FALLBACK, networkResponse.clone()).catch(() => {});
        }
        return networkResponse;
      } catch (err) {
        const cachedIndex = await cache.match(INDEX_FALLBACK);
        if (cachedIndex) return cachedIndex;
        const cachedRoot = await cache.match('./');
        if (cachedRoot) return cachedRoot;
        return new Response('Offline', {
          status: 503,
          statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);

    const networkFetch = fetch(request).then((networkResponse) => {
      if (networkResponse && networkResponse.ok) {
        cache.put(request, networkResponse.clone()).catch(() => {});
      }
      return networkResponse;
    }).catch(() => undefined);

    if (cachedResponse) {
      networkFetch.catch(() => {});
      return cachedResponse;
    }

    const networkResponse = await networkFetch;
    return networkResponse || Response.error();
  })());
});
