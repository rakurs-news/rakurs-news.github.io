const OFFLINE_URL = 'offline.html';
const PRECACHE = ['offline.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open('rn-shell-v1').then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== 'rn-shell-v1').map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;

  // переходы по страницам: сначала сеть, при обрыве — офлайн-страница
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // news-data.js и картинки: сеть, а при обрыве — последняя сохранённая копия
  if (req.destination === 'script' || req.destination === 'image' || req.destination === 'style') {
    e.respondWith(
      fetch(req).then(resp => {
        const copy = resp.clone();
        caches.open('rn-data-v1').then(c => c.put(req, copy));
        return resp;
      }).catch(() => caches.match(req))
    );
  }
});
