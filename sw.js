const CACHE = 'english-learn-v1010';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async cache => {
      const urls = ['./', './index.html', './manifest.json'];
      for (const url of urls) {
        try { await cache.add(url); } catch (err) {}
      }
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  // 页面请求：网络优先，失败回退缓存
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
        return res;
      }).catch(async () => {
        return (await caches.match(e.request)) ||
               (await caches.match('./index.html')) ||
               new Response('离线了，请联网后再试', {
                 status: 503,
                 headers: { 'Content-Type': 'text/plain;charset=utf-8' }
               });
      })
    );
    return;
  }

  // 其他静态资源：缓存优先，失败回退网络
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
        return res;
      }).catch(() => new Response('', { status: 404 }));
    })
  );
});
