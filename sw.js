// The page itself comes from the network first (so a deploy shows on the next open), with the cache as
// the offline fallback. Images and icons come from the cache and refresh in the background.
// API calls are POST, so they never pass through here.
// Version: bump VERSION here and APP_VERSION in index.html together on every deploy.
const VERSION = '3.18.1';
const CACHE = 'budget-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'dust/dust-body-face.png', 'dust/dust-body-noface.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'budget-cfg').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async cache => {
      try {
        // a slow network shouldn't hold the app hostage: after 4 s use the saved copy
        const res = await Promise.race([fetch(e.request.url, { cache: 'no-store' }),
          new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
        if (res.ok) cache.put('index.html', res.clone());
        return res;
      } catch (err) {
        return (await cache.match('index.html')) || (await cache.match('./')) || Response.error();
      }
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request);
    const net = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    if (!hit) return net;
    net.catch(() => {}); // offline: keep serving the cached copy
    return hit;
  }));
});

// Nightly reminder. Pushes carry no data; the worker asks the API how many payments are waiting.
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let body = '오늘 결제, 뭐였는지 알려줘!';
    try {
      const cfg = await (await (await caches.open('budget-cfg')).match('cfg')).json();
      const res = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ token: cfg.token, action: 'pendingCount' }) });
      const { count } = await res.json();
      if (count) body = `메일로 온 결제 ${count}건이 기다리고 있어 🔥 뭐였는지 알려줘!`;
    } catch (err) { /* keep the generic text */ }
    await self.registration.showNotification('먼지장부 · 김먼지', { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'nightly', data: { url: './#pending' } });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) { if ('focus' in w) { await w.navigate(url).catch(() => {}); return w.focus(); } }
    return clients.openWindow(url);
  })());
});
