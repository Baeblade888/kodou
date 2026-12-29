// Kodou service worker: network first, cache as the offline fallback.
// Online visitors always get the latest version; offline ones get the last one they loaded.
const CACHE = 'kodou-v1';
const APP = './kodou_mk14_otp.html';
const CORE = [APP, './', './index.html', './manual.html', './manifest.webmanifest', './icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('kodou') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // Leave other origins, non-GET and media range requests to the browser.
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin || req.headers.has('range')) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.status === 200) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}));
      }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || Response.error())
  );
});
