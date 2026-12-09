// «درجاتي»: كل طالب يرى درجته فقط بالرمز السري الذي أعطاه له المدرب
// الملف content/grades.json مشفّر: لا يُعرف فيه اسم ولا درجة إلا بالرمز الصحيح
import { esc, toast } from '../core/util.js';

const RK = 'riyad101:grades:code';
const norm = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function open(code, data) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(data.salt), iterations: data.iter, hash: 'SHA-256' }, base, 384));
  const id = [...bits.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
  const rec = data.e[id]; if (!rec) return null;
  const [iv, ct] = rec.split('.');
  const key = await crypto.subtle.importKey('raw', bits.slice(16, 48), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(iv) }, key, b64(ct))));
}

const cell = (v, note) => v == null ? `<b class="muted" style="font-size:1rem">${esc(note || 'لم يُرصد')}</b>` : `<b style="font-size:2rem">${v}</b><span class="muted"> / 20</span>`;

function card(r) {
  const tot = r.m1 != null && r.m2 != null ? r.m1 + r.m2 : null;
  return `<div class="card"><p class="muted small" style="margin:0">شعبة ${esc(r.s)}</p><h2 style="margin:.2em 0 .8em">${esc(r.n)}</h2>
    <div class="grid g3" style="text-align:center">
      <div class="card"><p class="muted small">الشهري الأول</p>${cell(r.m1)}</div>
      <div class="card"><p class="muted small">الشهري الثاني</p>${cell(r.m2, r.n2 || 'لم يُرصد')}</div>
      <div class="card"><p class="muted small">المجموع</p>${tot == null ? '<b class="muted">—</b>' : `<b style="font-size:2rem">${tot}</b><span class="muted"> / 40</span>`}</div>
    </div>
    <p class="small muted">إن كانت لديك ملاحظة على درجتك فراجع المدرب.</p>
    <button class="btn btn-ghost btn-sm" id="gOut">إخفاء الدرجات</button></div>`;
}

export async function render(el) {
  el.innerHTML = `<div class="page-head"><h1>درجاتي</h1><p class="muted">اكتب الرمز السري الذي أعطاك إياه المدرب. الرمز خاص بك فلا تعطه لأحد.</p></div><div id="gBox"></div>`;
  const box = el.querySelector('#gBox');
  let data;
  try { data = await (await fetch('./content/grades.json', { cache: 'no-store' })).json(); }
  catch { box.innerHTML = '<div class="card"><p>تعذّر تحميل الدرجات. تأكد من الاتصال وحاول مرة أخرى.</p></div>'; return; }
  const form = (msg = '') => {
    box.innerHTML = `<div class="card"><form id="gForm" class="row" style="gap:8px"><input class="input" id="gCode" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="مثال: AB3K7QPZ" maxlength="12" style="flex:1;letter-spacing:.15em;font-size:1.1rem"><button class="btn btn-primary">عرض</button></form>
      <label class="small" style="display:block;margin-top:8px"><input type="checkbox" id="gKeep"> تذكّر الرمز على هذا الجهاز (لا تفعّلها على جوال غيرك)</label>
      ${msg ? `<p class="small" style="color:var(--bad,#c33)">${esc(msg)}</p>` : ''}<p class="small muted">آخر تحديث: ${esc(data.updated || '')}</p></div>`;
    box.querySelector('#gForm').addEventListener('submit', async e => {
      e.preventDefault();
      const code = norm(box.querySelector('#gCode').value), keep = box.querySelector('#gKeep').checked;
      if (code.length !== 8) return toast('الرمز 8 خانات', 'bad');
      const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'جاري الفتح…';
      await show(code, keep);
    });
  };
  const show = async (code, keep) => {
    let r = null; try { r = await open(code, data); } catch { /* */ }
    if (!r) { try { localStorage.removeItem(RK); } catch { /* */ } form('الرمز غير صحيح. تأكد منه وحاول مرة أخرى.'); return; }
    try { keep ? localStorage.setItem(RK, code) : localStorage.removeItem(RK); } catch { /* */ }
    box.innerHTML = card(r);
    box.querySelector('#gOut').addEventListener('click', () => { try { localStorage.removeItem(RK); } catch { /* */ } form(); });
  };
  let saved = ''; try { saved = localStorage.getItem(RK) || ''; } catch { /* */ }
  if (saved) { box.innerHTML = '<div class="card"><p class="muted">جاري الفتح…</p></div>'; await show(saved, true); } else form();
}
