// Bump VERSION when you change files, so phones drop the old cache.
const VERSION = 'v7';
const SHELL = ['./', 'index.html', 'payload.bin', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Cache first: a cached file never touches the network, so opening the app doesn't re-download
// the 3.7 MB payload each time (saves battery and data). New files arrive when VERSION is bumped.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); // also caches the Google font
    return r;
  }));
});
