// Offline support for the home-screen app. Everything the game needs is cached on first visit; after that
// each file is served from the cache at once and refreshed in the background, so an update shows up on the
// next launch. Bump VERSION to drop old caches.
const VERSION = 'one-line-1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'game/game.js', 'engine/compose.js', 'engine/draw.js', 'engine/geom.js', 'engine/shape.js',
  'shapes/objects.json', 'shapes/walker.svg', 'shapes/cat.svg', 'shapes/crocodile.svg', 'shapes/cactus.svg',
  'shapes/rock.svg', 'shapes/hill.svg', 'shapes/flower.svg',
  'fonts/fonts.css', 'fonts/caveat-latin.woff2', 'icons/icon.svg', 'icons/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
