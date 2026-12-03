// مسابقة المجموعات: الطالب يرى ترتيب مجموعات شعبته، والمدرب يسجل النقاط وينشرها
import { esc, icon } from './_shared.js';
import { toast, ask, download, fmtDate } from '../core/util.js';
import { currentSection, isTrainer } from '../core/gate.js';
import { current, publishedData, totals, ranked, addPoints, removeEntry, setGroups, pendingCount, publish, getToken, setToken, discardDraft, exportJson } from '../core/groups.js';

const MEDAL = ['🥇', '🥈', '🥉'];
export const SECS = ['25', '27', '28', '29', '30'];

export function boardHTML(t, { big = false } = {}) {
  const r = ranked(t), max = Math.max(1, ...r.map(x => x.pts));
  return `<div class="gboard ${big ? 'gboard-big' : ''}">${r.map((x, i) => `
    <div class="grow">
      <span class="gmedal">${x.pts > 0 && i < 3 ? MEDAL[i] : `<span class="gnum">${i + 1}</span>`}</span>
      <b class="gname">${esc(x.name)}</b>
      <span class="gbar"><span style="width:${Math.max(0, x.pts) / max * 100}%"></span></span>
      <b class="gpts">${x.pts}</b>
    </div>`).join('')}</div>`;
}

const logHTML = (data, sec, del) => {
  const names = data.sections?.[sec]?.groups || [];
  const L = data.log.filter(e => e.sec === sec).sort((a, b) => b.at - a.at).slice(0, del ? 30 : 10);
  if (!L.length) return '<p class="muted small">لا توجد نقاط مسجلة بعد.</p>';
  return `<table class="tbl">${L.map(e => `<tr><td>${esc(names[e.g] || '؟')}</td><td><b style="color:${e.pts < 0 ? 'var(--bad, #c0392b)' : 'var(--green)'}">${e.pts > 0 ? '+' : ''}${e.pts}</b></td><td class="small">${esc(e.reason)}</td><td class="muted small">${fmtDate(e.at)}</td>${del ? `<td><button class="btn btn-sm btn-ghost" data-del="${e.id}" aria-label="حذف">✕</button></td>` : ''}</tr>`).join('')}</table>`;
};

export async function render(el, [secParam]) {
  if (!isTrainer()) return renderStudent(el);
  const sec = SECS.includes(secParam) ? secParam : SECS[0];
  const data = await current();
  const t = totals(data, sec), n = pendingCount();
  el.innerHTML = `
    <div class="page-head"><h1>${icon('trophy')} مسابقة المجموعات</h1>
      <p class="muted">سجّل النقاط لكل مجموعة، ثم انشرها ليراها طلاب الشعبة.</p></div>
    <div class="toc">${SECS.map(s => `<a href="#/groups/${s}" class="${s === sec ? 'chip-ok' : ''}">شعبة ${s}</a>`).join('')}</div>
    ${n ? `<div class="notice" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>لديك <b>${n}</b> تعديل غير منشور. الطلاب لن يروه حتى تنشر.</span><span class="spacer"></span><button class="btn btn-primary btn-sm" id="pub">نشر الآن</button></div>` : ''}
    <div class="card">
      <div class="row" style="flex-wrap:wrap;gap:8px"><h2 style="margin:0">ترتيب شعبة ${sec}</h2><span class="spacer"></span><a class="btn btn-sm" href="#/class?sec=${sec}">${icon('screen')} وضع العرض في القاعة</a></div>
      ${boardHTML(t)}
    </div>
    <div class="card">
      <h2>إضافة نقاط</h2>
      <label class="small"><b>السبب</b></label>
      <input class="input" id="reason" value="مشاركة" style="width:100%;margin:4px 0 10px">
      <div class="gadd">${t.map(x => `<div class="gadd-row"><b>${esc(x.name)}</b><span class="spacer"></span>
        ${[1, 2, 5, -1].map(p => `<button class="btn btn-sm ${p < 0 ? 'btn-ghost' : ''}" data-g="${x.g}" data-p="${p}">${p > 0 ? '+' : ''}${p}</button>`).join('')}</div>`).join('')}</div>
    </div>
    <div class="card"><h2>آخر النقاط</h2>${logHTML(data, sec, true)}</div>
    <details class="card"><summary><b>إعداد مجموعات شعبة ${sec}</b></summary>
      <p class="muted small">اكتب اسم كل مجموعة في سطر. حذف مجموعة من آخر القائمة يخفي نقاطها.</p>
      <textarea class="input" id="names" rows="8" style="width:100%">${esc((data.sections?.[sec]?.groups || []).join('\n'))}</textarea>
      <button class="btn btn-primary btn-sm" id="saveNames" style="margin-top:8px">حفظ الأسماء</button>
    </details>
    <details class="card" ${getToken() ? '' : 'open'}><summary><b>إعداد النشر</b> ${getToken() ? '<span class="chip-ok small">مفعّل على هذا الجهاز</span>' : ''}</summary>
      <p class="small">النشر يحتاج «رمز وصول» من GitHub يُحفظ في هذا الجهاز فقط. أنشئه مرة واحدة:</p>
      <ol class="small">
        <li>افتح <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">صفحة إنشاء الرمز في GitHub</a>.</li>
        <li>الاسم: <b>math101</b>، والمدة: حتى نهاية الترم.</li>
        <li>Repository access: اختر <b>Only select repositories</b> ثم <b>riyad101</b>.</li>
        <li>Permissions ← Repository permissions ← <b>Contents</b>: اختر <b>Read and write</b>.</li>
        <li>اضغط <b>Generate token</b>، وانسخ الرمز والصقه هنا.</li>
      </ol>
      <input class="input" id="tok" type="password" placeholder="github_pat_..." value="${esc(getToken())}" style="width:100%;direction:ltr">
      <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" id="saveTok">حفظ الرمز</button>${getToken() ? '<button class="btn btn-ghost btn-sm" id="delTok">حذف الرمز من هذا الجهاز</button>' : ''}</div>
      <p class="muted small" style="margin-top:8px">لا تشارك الرمز مع أحد. بديل بدون رمز: <a href="#" id="dl">نزّل ملف النقاط</a> وأرسله لـ Claude لينشره.</p>
      ${n ? '<p class="small"><a href="#" id="discard">تجاهل كل التعديلات غير المنشورة</a></p>' : ''}
    </details>`;

  const rerender = () => render(el, [sec]);
  el.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => {
    const g = +b.dataset.g, p = +b.dataset.p;
    addPoints(sec, g, p, el.querySelector('#reason').value.trim());
    toast(`${p > 0 ? '+' : ''}${p} لـ ${t[g].name}`, 'ok'); rerender();
  }));
  el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (await ask('حذف هذه النقاط؟', { ok: 'حذف', danger: true })) { removeEntry(b.dataset.del); rerender(); }
  }));
  el.querySelector('#saveNames').addEventListener('click', async () => {
    const names = el.querySelector('#names').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (names.length < 2) return toast('أدخل مجموعتين على الأقل', 'bad');
    await setGroups(sec, names); toast('حُفظت الأسماء (انشر لتظهر للطلاب)', 'ok'); rerender();
  });
  el.querySelector('#saveTok').addEventListener('click', () => { setToken(el.querySelector('#tok').value); toast('حُفظ الرمز على هذا الجهاز', 'ok'); rerender(); });
  el.querySelector('#delTok')?.addEventListener('click', () => { setToken(''); rerender(); });
  el.querySelector('#dl').addEventListener('click', async e => { e.preventDefault(); download('groups.json', await exportJson()); });
  el.querySelector('#discard')?.addEventListener('click', async e => { e.preventDefault(); if (await ask('تجاهل كل التعديلات غير المنشورة؟', { ok: 'تجاهل', danger: true })) { discardDraft(); rerender(); } });
  el.querySelector('#pub')?.addEventListener('click', async e => {
    const b = e.target; b.disabled = true; b.textContent = 'جارٍ النشر…';
    try { await publish(); toast('نُشرت النقاط. تظهر للطلاب خلال دقيقة أو دقيقتين.', 'ok'); rerender(); }
    catch (err) {
      const m = { 'no-token': 'أضف رمز الوصول أولًا من «إعداد النشر».', auth: 'رمز الوصول غير صالح أو منتهي. أنشئ رمزًا جديدًا.', conflict: 'تعارض مؤقت، حاول مرة أخرى.' }[err.message] || 'تعذر النشر. تأكد من الإنترنت وحاول مرة أخرى.';
      toast(m, 'bad'); b.disabled = false; b.textContent = 'نشر الآن';
    }
  });
}

async function renderStudent(el) {
  const sec = currentSection();
  const data = await publishedData();
  if (!data.sections?.[sec]) { el.innerHTML = '<div class="page-head"><h1>مسابقة المجموعات</h1></div><div class="card"><p class="muted">لم تبدأ المسابقة في شعبتك بعد.</p></div>'; return; }
  el.innerHTML = `
    <div class="page-head"><h1>${icon('trophy')} مسابقة المجموعات</h1><p class="muted">ترتيب مجموعات شعبة ${esc(sec)}. النقاط يسجلها المدرب على الأنشطة والمشاركات طوال الترم.</p></div>
    <div class="card">${boardHTML(totals(data, sec))}</div>
    <div class="card"><h2>آخر النقاط</h2>${logHTML(data, sec, false)}</div>`;
}
