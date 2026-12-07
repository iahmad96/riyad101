// محاولات الطلاب: اسم الطالب قبل التدريب، وإرسال النتيجة لجدول المدرب (Google Sheet)
// إن لم يكن الرابط مضبوطًا أو انقطع الإنترنت: تُحفظ المحاولة في الجهاز وتُرسل لاحقًا تلقائيًا.
import { ATTEMPTS_URL } from '../../../content/attempts-config.js';
import { currentSection, isTrainer } from './gate.js';
import { esc, uid, toast } from './util.js';

const NAME = 'riyad101:student-name';
const QUEUE = 'riyad101:attempts-queue';
const KEY = 'riyad101:attempts-key';

export const getName = () => { try { return localStorage.getItem(NAME) || ''; } catch { return ''; } };
export const setName = v => { try { localStorage.setItem(NAME, v.trim().replace(/\s+/g, ' ').slice(0, 60)); } catch { /* */ } };

/** يطلب اسم الطالب داخل العنصر قبل بدء التدريب (مرة واحدة على الجهاز) */
export function needName(el, go) {
  if (isTrainer() || getName()) return go();
  el.innerHTML = `<form class="card" id="nameForm" style="max-width:520px">
    <h2>اكتب اسمك قبل البدء</h2>
    <p class="muted small">يظهر اسمك ونتيجتك لمدرب المقرر فقط، لمتابعة تدريبك. تكتبه مرة واحدة على هذا الجهاز.</p>
    <input class="input" id="nm" required minlength="5" placeholder="الاسم الثلاثي" autocomplete="name" style="width:100%;margin:6px 0 12px">
    <button class="btn btn-primary">ابدأ التدريب</button></form>`;
  el.querySelector('#nameForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = el.querySelector('#nm').value.trim();
    if (v.split(/\s+/).length < 2) return toast('اكتب اسمك الثنائي أو الثلاثي', 'bad');
    setName(v); go();
  });
  el.querySelector('#nm').focus();
}

const readQ = () => { try { return JSON.parse(localStorage.getItem(QUEUE) || '[]'); } catch { return []; } };
// حد أقصى 200 محاولة معلقة، مع عدم حذف محاولة الاختبار الرسمي أبدًا مهما كثرت التدريبات المعلقة
const OFFICIAL_KIND = 'الاختبار الرسمي';
const writeQ = q => {
  if (q.length > 200) { const keep = q.filter(x => x.kind === OFFICIAL_KIND); q = [...keep, ...q.filter(x => x.kind !== OFFICIAL_KIND).slice(-Math.max(0, 200 - keep.length))].sort((a, b) => a.at - b.at); }
  try { localStorage.setItem(QUEUE, JSON.stringify(q)); } catch { /* */ }
};

/** تسجيل محاولة منتهية */
/** هل ما زالت محاولة بهذا المعرف تنتظر الإرسال؟ */
export const isPending = id => readQ().some(x => x.id === id);

export function recordAttempt({ kind, topic, correct, total, secs, leaves = '', away = '' }) {
  if (isTrainer()) return;
  const a = { id: uid(), at: Date.now(), sec: currentSection() || '', name: getName() || 'بدون اسم', kind, topic: String(topic || '').slice(0, 120), correct, total, pct: total ? Math.round(correct / total * 100) : 0, secs: Math.round(secs || 0), leaves, away };
  writeQ([...readQ(), a]);
  flush();
  return a.id;
}

let flushing = false;
export async function flush() {
  if (!ATTEMPTS_URL || flushing || !navigator.onLine) return;
  flushing = true;
  try {
    let q = readQ();
    while (q.length) {
      const a = q[0];
      await fetch(ATTEMPTS_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(a) });
      q = readQ().filter(x => x.id !== a.id); writeQ(q);
    }
  } catch { /* يعاد لاحقًا */ } finally { flushing = false; }
}

// ===== جهة المدرب =====
export const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setKey = v => { try { v ? localStorage.setItem(KEY, v.trim()) : localStorage.removeItem(KEY); } catch { /* */ } };
export const configured = () => !!ATTEMPTS_URL;

export async function fetchAttempts() {
  const r = await fetch(`${ATTEMPTS_URL}?key=${encodeURIComponent(getKey())}&t=${Date.now()}`);
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  const seen = new Set();
  return (j.rows || []).filter(x => x.id && !seen.has(x.id) && seen.add(x.id));
}
export { esc };
