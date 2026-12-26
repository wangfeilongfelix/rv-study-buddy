const APP_CACHE = 'starroad-app-v16';
const AUDIO_CACHE = 'starroad-audio-v5';

const BASE_URL = new URL('./', self.location.href);
const BASE_PATH = BASE_URL.pathname;
const relUrl = (p) => new URL(p, BASE_URL).href;

const APP_SHELL = [
  relUrl('./'),
  relUrl('./index.html'),
  relUrl('./manifest.json'),
  relUrl('./icon.svg'),
  relUrl('./icon-192.png'),
  relUrl('./icon-512.png'),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then(async (cache) => {
      await cache.addAll(APP_SHELL).catch(() => {});
      // Also parse index.html right during install so hashed JS/CSS bundles are cached BEFORE first offline launch!
      try {
        const res = await fetch(relUrl('./index.html'), { cache: 'no-store' });
        if (res && res.ok) {
          await cache.put(relUrl('./index.html'), res.clone());
          await cache.put(relUrl('./'), res.clone());
          const html = await res.text();
          const assetMatches = [...html.matchAll(/(?:src|href)=["'](\.?\/?assets\/[^"']+)["']/g)];
          const assetUrls = assetMatches.map((m) => relUrl(m[1]));
          if (assetUrls.length) {
            await cache.addAll(assetUrls).catch(() => {});
          }
        }
      } catch {}
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== APP_CACHE && k !== AUDIO_CACHE)
            .map((k) => caches.delete(k))
        )
      ),
      caches.open(AUDIO_CACHE).then((cache) =>
        Promise.all([
          cache.delete(relUrl('audio/manifest.json')),
          cache.delete(relUrl('pokemon-3d/manifest.json')),
          cache.delete(relUrl('models/manifest.json')),
        ])
      ),
    ])
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const relPath = url.pathname.startsWith(BASE_PATH)
    ? url.pathname.slice(BASE_PATH.length)
    : url.pathname.replace(/^\/+/, '');

  // Never cache AI API proxy calls
  if (relPath.startsWith('api/')) return;

  // Audio, 3D GLB models, Draco WASM & 3D thumbnails: cache-first for zero-latency offline playback
  if (
    !relPath.endsWith('manifest.json') &&
    (relPath.startsWith('audio/') ||
      relPath.startsWith('pokemon-3d/') ||
      relPath.startsWith('models/') ||
      relPath.startsWith('draco/'))
  ) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const hasRange = request.headers.has('range');
        const cached = await cache.match(request.url, { ignoreSearch: false });
        if (cached && !hasRange) return cached;
        try {
          const response = await fetch(request);
          if (response && response.status === 200 && !hasRange) {
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch {
          if (cached) return cached;
          return new Response('', { status: 404 });
        }
      })
    );
    return;
  }

  // Built static JS/CSS assets: cache-first across all caches
  if (relPath.startsWith('assets/')) {
    event.respondWith(
      caches.open(APP_CACHE).then(async (cache) => {
        const cached = (await cache.match(request)) || (await caches.match(request));
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.status === 200) {
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch {
          return new Response('', { status: 503 });
        }
      })
    );
    return;
  }

  // HTML navigation & other static files: fast network-first with rock-solid offline fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(request, copy).catch(() => {}));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate' || relPath === '' || relPath === 'index.html') {
          return (
            (await caches.match(relUrl('./index.html'), { ignoreSearch: true })) ||
            (await caches.match(relUrl('./'), { ignoreSearch: true })) ||
            new Response('Offline', { status: 503 })
          );
        }
        return new Response('Offline', { status: 503 });
      })
  );
});
