// الوقت الموثوق للاختبار الرسمي: يُؤخذ من ساعة خادم الموقع (ترويسة Date في رد GitHub Pages) لا من ساعة الجوال،
// حتى لا ينفتح الاختبار قبل موعده ولا يطول وقته لو غيّر الطالب ساعة جواله.
// بعد القياس يُحسب الوقت المنقضي بعدّاد المتصفح (performance.now) الذي لا يتأثر بتغيير ساعة الجهاز.

const PROBE = new URL('../../../manifest.webmanifest', import.meta.url).href;
const MAX_AGE = 60000;  // يُعاد القياس إذا مضت دقيقة على آخر قياس
const DRIFT = 5000;     // أو إذا تغيّرت ساعة الجهاز (أو نام الجوال) بأكثر من 5 ثوانٍ منذ آخر قياس

let base = null; // { server, perf, wall }
let pending = null;

const wait = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));

/** هل القياس الحالي حديث وما زال صالحًا؟ */
export function clockFresh() {
  if (!base) return false;
  const perfGone = performance.now() - base.perf, wallGone = Date.now() - base.wall;
  return perfGone < MAX_AGE && Math.abs(wallGone - perfGone) < DRIFT;
}

/** يقيس الوقت من الخادم. يعيد true عند النجاح. طلب القياس لا يمر بذاكرة عامل الخدمة (انظر sw.js). */
export function syncClock({ force = false } = {}) {
  if (!force && clockFresh()) return Promise.resolve(true);
  if (pending) return pending;
  pending = (async () => {
    try {
      for (const method of ['HEAD', 'GET']) { // GET احتياطًا لو رُفض HEAD
        try {
          const t0 = performance.now();
          const r = await Promise.race([fetch(`${PROBE}?clock=${Math.random().toString(36).slice(2)}`, { method, cache: 'no-store' }), wait(8000)]);
          const t1 = performance.now();
          const d = Date.parse(r.headers.get('date') || '');
          if (!Number.isFinite(d)) continue;
          const age = Number(r.headers.get('age')) || 0; // لو جاء الرد من ذاكرة شبكة التوزيع
          base = { server: d + age * 1000 + (t1 - t0) / 2, perf: t1, wall: Date.now() };
          return true;
        } catch { /* جرّب الطريقة التالية */ }
      }
      return false;
    } finally { pending = null; }
  })();
  return pending;
}

/** وقت الخادم الآن بالمللي ثانية، أو null إن لم يُقَس بعد */
export function serverNow() {
  return base ? Math.round(base.server + (performance.now() - base.perf)) : null;
}

/** أفضل وقت متاح: وقت الخادم إن وُجد، وإلا ساعة الجهاز (للعرض والمؤقت فقط، لا لفتح الاختبار) */
export const now = () => serverNow() ?? Date.now();

// عند العودة للصفحة (مثلًا بعد تغيير الساعة من الإعدادات) يُعاد القياس
document.addEventListener('visibilitychange', () => { if (!document.hidden && base && !clockFresh()) syncClock({ force: true }); });
