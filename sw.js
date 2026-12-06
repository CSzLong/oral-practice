const CACHE_NAME = 'oral-practice-offline-v1';
const CORE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './sql-wasm.js',
    './sql-wasm.wasm'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async cache => {
            for (const asset of CORE_ASSETS) {
                try {
                    await cache.add(asset);
                } catch (_) {
                    // 若未放置本地 sql-wasm 文件，跳过不影响其余核心文件缓存
                }
            }
            return self.skipWaiting();
        })
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;
            return fetch(event.request)
                .then(res => {
                    if (res && res.status === 200 && res.type === 'basic') {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
                    }
                    return res;
                })
                .catch(() => cached);
        })
    );
});