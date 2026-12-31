/* BAC HERO — offline shell */
const V = 'bh-shell-v3';
const SHELL = ['./', './index.html', './config.json', './favicon.svg', './manifest.webmanifest', './apple-touch-icon-180.png', './topics.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // site files: network first, cache as fallback (never serve a stale page while online)
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req, {cache: 'no-store'})
        .then((r) => {
          if (r && r.ok) {
            const cp = r.clone();
            caches.open(V).then((c) => c.put(req, cp)).catch(() => {});
          }
          return r;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('./index.html')))
    );
    return;
  }

  // catalog: network first, cached copy when offline (topics list keeps working)
  if (/workers\.dev$/.test(url.hostname)) {
    if (url.pathname === '/api/catalog') {
      e.respondWith(
        fetch(req, {cache: 'no-store'})
          .then((r) => {
            if (r && r.ok) {
              const cp = r.clone();
              caches.open(V).then((c) => c.put(req, cp)).catch(() => {});
            }
            return r;
          })
          .catch(() => caches.match(req))
      );
    }
    return;
  }

  // fonts and other assets: cache first
  e.respondWith(
    caches.match(req).then((m) => m || fetch(req).then((r) => {
      if (r && r.ok) {
        const cp = r.clone();
        caches.open(V).then((c) => c.put(req, cp)).catch(() => {});
      }
      return r;
    }).catch(() => m))
  );
});
