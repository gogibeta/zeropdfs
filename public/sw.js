const STATIC_CACHE = 'zeropdf-astro-v3';
const RUNTIME_CACHE = 'zeropdf-astro-rt-v3';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(['/', '/manifest.json', '/favicon.svg']))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.pathname.startsWith('/_astro/') || u.hostname.includes('fonts.gstatic.com') || u.hostname.includes('cdn.jsdelivr.net')) {
    e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request).then((r) => { if (r && r.ok) { const cp = r.clone(); caches.open(RUNTIME_CACHE).then((ca) => ca.put(e.request, cp)); } return r; })));
  }
});
