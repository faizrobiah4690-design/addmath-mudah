const CACHE_NAME = 'addmath-mudah-v6.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './css/styles.css?v=5.1',
  './css/games-arcade.css?v=5.1',
  './css/tuition-studio.css?v=6.0',
  './manifest.json',
  './assets/icon-192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('/assets/posters/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const revalidate = fetch(req)
            .then((resp) => {
              if (resp && resp.ok && resp.status === 200) {
                cache.put(req, resp.clone()).catch(() => {});
              }
              return resp;
            })
            .catch(() => cached || new Response('Offline', { status: 503, statusText: 'Offline' }));
          if (cached) {
            if (typeof event.waitUntil === 'function') event.waitUntil(revalidate);
            return cached;
          }
          return revalidate;
        })
      )
    );
    return;
  }

  const isShellAsset =
    req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    /\.(html?|js|css|json)$/i.test(url.pathname);

  if (!isShellAsset) return;

  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(() =>
        caches.open(CACHE_NAME).then((cache) =>
          cache.match(req).then((cached) => {
            if (cached) return cached;
            if (req.mode === 'navigate') {
              return cache.match('./index.html').then(
                (fallback) => fallback || new Response('Offline', { status: 503, statusText: 'Offline' })
              );
            }
            return new Response('Offline', { status: 503, statusText: 'Offline' });
          })
        )
      )
  );
});
