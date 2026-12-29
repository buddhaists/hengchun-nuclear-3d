// 離線快取。修改任何檔案後，請把 VERSION 加一，使用者才會取得新版。
const VERSION = 'v1', CACHE = 'hengchun26-' + VERSION;
const FILES = ['./', 'index.html', 'manifest.json', 'css/style.css', 'fonts/huninn-subset.woff2',
  'js/main.js', 'js/content.js', 'js/sim.js', 'js/audio.js', 'js/tour.js', 'js/ui/panels.js',
  'js/world/world.js', 'js/world/geo.js', 'js/world/kit.js', 'js/world/terrain.js', 'js/world/plant.js', 'js/world/region.js', 'js/world/people.js', 'js/world/vehicles.js',
  'vendor/three.bundle.js', 'vendor/gsap.min.js', 'vendor/Tone.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hengchun26-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// 網路優先、離線退回快取：上線時總是最新，離線仍可完整使用
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { const res = await fetch(r); if (res.ok && res.status === 200) c.put(r, res.clone()); return res; }
    catch { return (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? await c.match('index.html') : null) || Response.error(); }
  })());
});
