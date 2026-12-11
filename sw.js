// عامل الخدمة: يجعل المنصة تعمل دون اتصال بعد الزيارة الأولى ويقلل استهلاك البيانات
// الاستراتيجية: صفحات وبرمجيات ومحتوى المنصة «من الشبكة أولًا» (حتى تصل التحديثات فورًا) مع الرجوع للذاكرة بدون إنترنت،
// والمكتبات والخطوط والأيقونات «من الذاكرة» لأنها لا تتغير.
const VERSION = 'riyad101-v64';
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
  if (url.searchParams.has('clock')) return; // قياس وقت الخادم للاختبار الرسمي: من الشبكة دائمًا ولا يُحفظ
  const stable = !sameOrigin || url.pathname.includes('/vendor/') || url.pathname.includes('/assets/icons/');
  if (stable) {
    // ملفات ثابتة: من الذاكرة، وإن لم توجد فمن الشبكة
    e.respondWith(caches.open(VERSION).then(async c => {
      const cached = await c.match(req);
      if (cached) return cached;
      const r = await fetch(req);
      if (r.ok || r.type === 'opaque') c.put(req, r.clone());
      return r;
    }));
    return;
  }
  // ملفات المنصة: الشبكة أولًا (بمهلة 4 ثوانٍ)، ثم الذاكرة عند انقطاع الإنترنت
  e.respondWith(caches.open(VERSION).then(async c => {
    try {
      const r = await Promise.race([fetch(req, { cache: 'no-cache' }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch {
      const cached = await c.match(req);
      if (cached) return cached;
      return fetch(req);
    }
  }));
});
