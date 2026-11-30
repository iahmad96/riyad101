// عامل الخدمة: يجعل المنصة تعمل دون اتصال بعد الزيارة الأولى ويقلل استهلاك البيانات
// الاستراتيجية: ملفات الموقع «من الذاكرة ثم التحديث بالخلفية»، وإعدادات المدرب «من الشبكة أولًا».
const VERSION = 'riyad101-v4';
const CORE = ['./', './index.html', './assets/css/app.css', './assets/js/app.js', './assets/js/core/gate.js', './vendor/katex/katex.min.js', './vendor/katex/katex.min.css', './manifest.webmanifest', './assets/icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;
  // إعدادات المدرب: الشبكة أولًا حتى تصل التحديثات فورًا
  if (url.pathname.endsWith('/content/overrides.json')) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req)));
    return;
  }
  // باقي الملفات: من الذاكرة فورًا مع تحديثها في الخلفية
  e.respondWith(caches.open(VERSION).then(async c => {
    const cached = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => cached);
    return cached || net;
  }));
});
