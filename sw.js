const OFFLINE_URL = 'offline.html';
const SHELL_CACHE = 'rn-shell-v2';   // версия поднята, чтобы воркер точно обновился
const PAGE_CACHE = 'rn-pages-v1';    // здесь живут сохранённые страницы (главная, статьи)
const DATA_CACHE = 'rn-data-v1';     // здесь — js, стили, картинки

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.add(OFFLINE_URL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== SHELL_CACHE && k !== PAGE_CACHE && k !== DATA_CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;

  // переходы по страницам: сеть → сохранённая копия → офлайн-карточка
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(resp => {
        if (resp && resp.ok && req.method === 'GET') {
          const copy = resp.clone();
          caches.open(PAGE_CACHE).then(c => c.put(req, copy));
        }
        return resp;
      }).catch(() =>
        caches.match(req).then(hit => hit || caches.match(OFFLINE_URL))
      )
    );
    return;
  }

  // js, стили, картинки: сеть, при обрыве — последняя сохранённая копия
  if (req.destination === 'script' || req.destination === 'image' || req.destination === 'style') {
    e.respondWith(
      fetch(req).then(resp => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(DATA_CACHE).then(c => c.put(req, copy));
        }
        return resp;
      }).catch(() => caches.match(req))
    );
  }
});