// أدوات عامة صغيرة تُستخدم في كل أجزاء المنصة
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// أعداد عشوائية
export const rint = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
export const rnz = (a, b) => { let v; do { v = rint(a, b); } while (v === 0); return v; };
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function sample(arr, n) { return shuffle(arr).slice(0, n); }
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function today(d = new Date()) {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00'); d.setDate(d.getDate() + n); return today(d);
}
export function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
}
export function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
export function fmtDate(ts) {
  try { return new Date(ts).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'short' }); }
  catch { return today(new Date(ts)); }
}
export function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }

// كسر نسبي مختزل دائمًا
export class Frac {
  constructor(n, d = 1) {
    if (d === 0) throw new Error('مقام صفري');
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d); this.n = n / g; this.d = d / g;
  }
  static of(x) { return x instanceof Frac ? x : new Frac(x, 1); }
  add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
  neg() { return new Frac(-this.n, this.d); }
  val() { return this.n / this.d; }
  eq(o) { o = Frac.of(o); return this.n === o.n && this.d === o.d; }
  isInt() { return this.d === 1; }
  tex() {
    if (this.d === 1) return String(this.n);
    return (this.n < 0 ? '-' : '') + `\\frac{${Math.abs(this.n)}}{${this.d}}`;
  }
  text() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
}

// تنسيق عدد عشري دون أخطاء الفاصلة العائمة
export function dec(x, places = 6) {
  const r = Math.round(x * 10 ** places) / 10 ** places;
  return String(r);
}

// تخزين آمن
export const safeStore = {
  get(k, fallback = null) {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* تجاهل */ } }
};

export function toast(msg, kind = 'info') {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = `toast toast-${kind}`; t.textContent = msg;
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3100);
}

export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

export function readFile(accept = '.json') {
  return new Promise((resolve, reject) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return reject(new Error('لم يتم اختيار ملف'));
      const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsText(f);
    };
    inp.click();
  });
}

export const LEVELS = { 1: 'التأسيس', 2: 'التطبيق', 3: 'الإتقان' };
export const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

// نافذة تأكيد داخل الصفحة (بديل confirm الذي تمنعه بعض البيئات)
export function ask(msg, { ok = 'نعم', cancel = 'إلغاء', danger = false } = {}) {
  return new Promise(resolve => {
    const d = document.createElement('div');
    d.className = 'modal-back';
    d.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true"><p>${esc(msg)}</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-r="0">${esc(cancel)}</button><button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-r="1">${esc(ok)}</button></div></div>`;
    document.body.appendChild(d);
    const done = v => { d.remove(); resolve(v); };
    d.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); else if (e.target === d) done(false); });
    d.addEventListener('keydown', e => { if (e.key === 'Escape') done(false); });
    d.querySelector('[data-r="1"]').focus();
  });
}
