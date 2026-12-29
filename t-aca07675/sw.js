// Werkt ook zonder bereik in de gym: eerst het netwerk, anders de bewaarde versie.
const C = 'training-1', F = ['./', 'oefeningen.js', 'figuur.js', 'app.js', 'manifest.webmanifest', 'icoon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method != 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), oud = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok && !r.redirected) c.put(e.request, r.clone()); return r; });
    if (!oud) return net;
    net.catch(() => {});
    return Promise.race([net.catch(() => oud), new Promise(r => setTimeout(r, 2500, oud))]);
  })());
});
