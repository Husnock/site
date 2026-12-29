// Bij een wijziging: verhoog v= hier, in index.html en in app.js (Cloudflare bewaart .js uren).
// Werkt ook zonder bereik in de gym: eerst het netwerk, anders de bewaarde versie.
const C = 'training-4', F = ['./', 'oefeningen.js?v=4', 'figuur.js?v=4', 'app.js?v=4', 'manifest.webmanifest', 'logo-180.png', 'logo-192.png', 'logo-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('training-') && n != C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method != 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), oud = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r.ok && !r.redirected) c.put(e.request, r.clone()); return r; });
    if (!oud) return net;
    net.catch(() => {});
    return Promise.race([net.catch(() => oud), new Promise(r => setTimeout(r, 2500, oud))]);
  })());
});
