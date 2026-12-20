/* ArtCoffee service worker: uygulama dosyalarını ve veriyi çevrimdışı için saklar */
const CACHE = 'artcoffee-v10';
const SHELL = ['./', 'index.html', 'privacy.html', 'css/app.css', 'js/app.js', 'js/config.js', 'js/i18n.js', 'manifest.webmanifest',
  'data/places.json', 'data/sources.json', 'data/routes.json', 'assets/icon.svg', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png', 'assets/favicon-32.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Önce ağ, olmazsa önbellek: geliştirirken her zaman güncel dosyalar gelir
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});
