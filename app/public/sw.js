/* Entomarium service worker — offline base.
   Strategy: precache app shell + release data JSON; runtime stale-while-revalidate
   for images so browsing/playing works offline after first load. We deliberately do
   NOT precache the full image corpus (spec 8). */
const VERSION = 'entomarium-v0.1.0';
const SHELL = [
  './', './index.html',
  './data/manifest.json', './data/taxa.json', './data/media.json',
  './data/quizzes.json', './data/orders.json', './data/morphology.json',
  './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.allSettled(SHELL.map((u) => c.add(new Request(new URL(u, self.registration.scope), { cache: 'reload' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // navigation: network-first, fall back to cached shell
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try { const r = await fetch(req); return r; }
      catch { const c = await caches.open(VERSION); return (await c.match('./index.html')) || Response.error(); }
    })());
    return;
  }

  // data + assets: stale-while-revalidate
  if (url.pathname.includes('/data/') || url.pathname.includes('/assets/')) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      const cached = await c.match(req);
      const net = fetch(req).then((r) => { if (r && r.status === 200) c.put(req, r.clone()); return r; }).catch(() => cached);
      return cached || net;
    })());
  }
});
