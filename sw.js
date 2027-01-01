'use strict';

// Při změně souborů aplikace zvyšte verzi, ať se stará cache smaže.
const CACHE = 'pragotron-v2';
const SHELL = [
    './',
    'index.html',
    'manifest.json',
    'css/style.css',
    'js/config.js',
    'js/sound-engine.js',
    'js/utils.js',
    'js/drum.js',
    'js/clock.js',
    'js/board.js',
    'js/announcer.js',
    'js/storage.js',
    'js/data.js',
    'js/loader.js',
    'js/search.js',
    'js/ui.js',
    'js/main.js',
    'icons/icon-180.png',
    'icons/icon-192.png',
    'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Soubory aplikace: nejdřív síť (čerstvá verze), offline z cache.
// Cizí požadavky (proxy se SŽ daty, fonty) se necachují.
self.addEventListener('fetch', (e) => {
    const req = e.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' || url.origin !== self.location.origin) return;
    e.respondWith(
        fetch(req)
            .then(res => {
                if (res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE).then(c => c.put(req, copy));
                }
                return res;
            })
            .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
    );
});
