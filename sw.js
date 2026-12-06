const CACHE_NAME = 'oral-practice-offline-v4';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './sql-wasm.js',
  './sql-wasm.wasm',
  './styles/tokens.css',
  './styles/base.css',
  './styles/components.css',
  './styles/pages.css',
  './src/main.js',
  './src/config/constants.js',
  './src/domain/batchParser.js',
  './src/domain/practicePicker.js',
  './src/domain/spellingCycle.js',
  './src/domain/spellingSession.js',
  './src/db/database.js',
  './src/db/idbStore.js',
  './src/db/repositories.js',
  './src/db/schema.js',
  './src/db/sqlLoader.js',
  './src/services/swRegister.js',
  './src/state/appStore.js',
  './src/ui/dom.js',
  './src/ui/components/virtualKeyboard.js',
  './src/ui/pages/managePage.js',
  './src/ui/pages/sentencePage.js',
  './src/ui/pages/spellingPage.js',
  './src/ui/pages/twentyWordsPage.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      for (const asset of CORE_ASSETS) {
        try {
          await cache.add(asset);
        } catch (_) {}
      }
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;

      return fetch(event.request)
        .then(res => {
          if (res && res.status === 200 && (res.type === 'basic' || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(async () => {
          if (event.request.mode === 'navigate') {
            return (await caches.match('./index.html')) || (await caches.match('./'));
          }
          return undefined;
        });
    })
  );
});
