// يُولَّد من tools/build.mjs، لا تعدّله
const CACHE = 'wazna-2c1867bd6fd8';
const FILES = ["./","css/app.css","fonts/alexandria-arabic-900.woff2","fonts/alexandria-latin-900.woff2","fonts/plex-arabic-400.woff2","fonts/plex-arabic-600.woff2","fonts/plex-latin-400.woff2","fonts/plex-latin-600.woff2","icons/coin.svg","icons/shamikh-192.png","icons/shamikh-512.png","icons/shamikh-maskable.png","icons/shamikh-touch.png","index.html","js/calc.js","js/challenge-math.js","js/challenge.js","js/db.js","js/exercises.js","js/falcon.js","js/food.js","js/foods.js","js/gram.js","js/guide.js","js/main.js","js/me.js","js/online.js","js/parse.js","js/progress.js","js/sky.js","js/store.js","js/today.js","js/train.js","js/ui.js","js/util.js","js/visuals.js","manifest.webmanifest","vendor/zxing-reader.js","vendor/zxing_reader.wasm"];
// cache: 'reload' حتى لا يأخذ ملفًا قديمًا من ذاكرة المتصفح
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('wazna-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
