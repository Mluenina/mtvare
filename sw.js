/* mtvare: opens the app without internet. Shop data is never stored here. */
const CACHE = 'mtvare-v1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mtvare-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url), home = new URL('./', self.location).pathname;
  /* the page: newest version first, the saved copy only when offline */
  if (r.mode === 'navigate' && u.origin === location.origin && (u.pathname === home || u.pathname === home + 'index.html')) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy))); }
      return res;
    }).catch(() => caches.match('./')));
    return;
  }
  /* icons and app details: the saved copy when offline */
  if (u.origin === location.origin && /\/(manifest\.json|icon-\d+\.png)$/.test(u.pathname)) {
    e.respondWith(fetch(r).catch(() => caches.match(r.url)));
    return;
  }
  /* fonts: keep a copy */
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); }
      return res;
    })));
  }
});
