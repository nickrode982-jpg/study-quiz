// Bump VERSION when you change files, so phones drop the old cache.
const VERSION = 'v8';
const SHELL = ['./', 'index.html', 'payload.bin', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-180.png'];

// 'reload' skips the browser's own cache, which can still hold the previous payload for ten minutes.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Serve from cache at once, refresh the cache in the background (also caches the Google font).
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
