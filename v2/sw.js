const CACHE = 'sc-v1';

self.addEventListener('install', e => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const own = url.origin === location.origin;
  const firebaseJs =
    url.origin === 'https://www.gstatic.com' &&
    url.pathname.startsWith('/firebasejs/');

  if (!own && !firebaseJs) return;

  const cacheReady = caches.open(CACHE);

  const network = fetch(own ? req.url : req, own ? { cache: 'no-cache' } : {})
    .then(async res => {
      if ((res.ok || res.type === 'opaque') && !res.redirected) {
        const cache = await cacheReady;
        await cache.put(req.url, res.clone());
      }
      return res;
    });

  e.waitUntil(network.catch(() => {}));

  e.respondWith(
    cacheReady
      .then(cache => cache.match(req.url))
      .then(saved => saved || network)
      .catch(async () => {
        const cache = await cacheReady;
        const old = await cache.match(req.url, { ignoreSearch: true });
        return old || new Response('Sem internet. Liga-te e tenta outra vez.', {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});
