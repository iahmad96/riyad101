// مسابقة المجموعات
// المتدرب: يرى ترتيب مجموعات شعبته ونقاطها فقط.
// المدرب: المجموعات وطلابها، النقاط، تسجيل المسابقات، الملاحظات السلوكية والخصم، التوزيع التلقائي، والنشر.
import { esc, icon } from './_shared.js';
import { toast, ask, download, fmtDate, shuffle } from '../core/util.js';
import { currentSection, isTrainer } from '../core/gate.js';
import {
  current, publishedData, totals, ranked, groupsOf, addPoints, addContest, removeEntry, addNote, removeNote, noteDeduction,
  saveSection, newGroup, pendingCount, publish, getToken, setToken, discardDraft, exportJson, exportBackup,
  getKeyCode, unlock, lock, COLORS, NOTE_TYPES
} from '../core/groups.js';

const MEDAL = ['🥇', '🥈', '🥉'];
export const SECS = ['25', '27', '28', '29', '30'];
const gc = c => `--gc:var(--grp-${COLORS.includes(c) ? c : 'g1'})`;
const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const plural = (n, one, two, many) => n === 1 ? one : n === 2 ? two : `${n} ${many}`;
let noteFilter = 'all', logAll = false;

export function boardHTML(t, { big = false } = {}) {
  if (!t.length) return '<p class="muted small">لا توجد مجموعات بعد.</p>';
  const r = ranked(t), max = Math.max(1, ...r.map(x => x.pts));
  return `<div class="gboard ${big ? 'gboard-big' : ''}">${r.map((x, i) => `
    <div class="grow" style="${gc(x.color)}">
      <span class="gmedal">${x.pts > 0 && i < 3 ? MEDAL[i] : `<span class="gnum">${i + 1}</span>`}</span>
      <b class="gname"><i class="gdot"></i>${esc(x.name)}</b>
      <span class="gbar"><span style="width:${Math.max(0, x.pts) / max * 100}%"></span></span>
      <b class="gpts">${x.pts}</b>
    </div>`).join('')}</div>`;
}

function logHTML(data, sec, trainer) {
  const byId = Object.fromEntries(groupsOf(data, sec).map(g => [g.id, g]));
  const all = data.log.filter(e => e.sec === sec && byId[e.g]).sort((a, b) => b.at - a.at);
  const L = trainer ? (logAll ? all : all.slice(0, 20)) : all.slice(0, 10);
  if (!L.length) return '<p class="muted small">لا توجد نقاط مسجلة بعد.</p>';
  return `<div class="tblwrap"><table class="tbl">${L.map(e => `<tr style="${gc(byId[e.g].color)}">
      <td><i class="gdot"></i> ${esc(byId[e.g].name)}</td>
      <td><b class="${e.pts < 0 ? 'neg' : 'pos'}">${sign(e.pts)}</b></td>
      <td class="small">${esc(e.reason)}</td>
      <td class="muted small" style="white-space:nowrap">${fmtDate(e.at)}</td>
      ${trainer ? `<td><button class="btn btn-sm btn-ghost" data-del="${e.id}" aria-label="حذف">✕</button></td>` : ''}</tr>`).join('')}</table></div>
    ${trainer && all.length > 20 ? `<p class="center" style="margin:8px 0 0"><button class="btn btn-sm" id="logMore">${logAll ? 'عرض أقل' : `عرض كل السجل (${all.length})`}</button></p>` : ''}`;
}

// ===== نافذة نموذج داخل الصفحة =====
function formModal(title, body, { ok = 'حفظ', onSubmit, onMount, extra = '' }) {
  const d = document.createElement('div');
  d.className = 'modal-back';
  d.innerHTML = `<form class="modal modal-wide" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <h2 style="margin:0 0 12px">${esc(title)}</h2>${body}
    <div class="row" style="margin-top:14px">${extra}<span class="spacer"></span>
      <button type="button" class="btn" data-x>إلغاء</button><button class="btn btn-primary">${esc(ok)}</button></div></form>`;
  document.body.appendChild(d);
  const f = d.querySelector('form'), close = () => d.remove();
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) close(); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  f.addEventListener('submit', async e => { e.preventDefault(); if (await onSubmit(new FormData(f), f) !== false) close(); });
  onMount?.(f, close);
  f.querySelector('input:not([type=radio]):not([type=checkbox]),textarea,select')?.focus();
  return close;
}

export async function render(el, [secParam]) {
  if (!isTrainer()) return renderStudent(el);
  const sec = SECS.includes(secParam) ? secParam : SECS[0];
  const data = await current();
  const groups = groupsOf(data, sec), t = totals(data, sec), r = ranked(t), n = pendingCount();
  const priv = data.priv, locked = data.locked;
  const studentsOf = id => priv?.students?.[id] || [];
  const notes = priv ? priv.notes.filter(x => x.sec === sec && groups.some(g => g.id === x.g)).sort((a, b) => b.at - a.at) : [];
  if (noteFilter !== 'all' && !groups.some(g => g.id === noteFilter)) noteFilter = 'all';
  const shownNotes = notes.filter(x => noteFilter === 'all' || x.g === noteFilter);
  const rerender = () => render(el, [sec]);
  const needKey = () => toast('أدخل مفتاح البيانات الخاصة أولًا (أعلى الصفحة).', 'bad');

  el.innerHTML = `
    <div class="page-head"><h1>${icon('trophy')} مسابقة المجموعات</h1>
      <p class="muted">المتدربون يرون ترتيب المجموعات ونقاطها فقط. أسماء الطلاب والملاحظات تظهر لك وحدك.</p></div>
    <div class="toc">${SECS.map(s => { const c = groupsOf(data, s).length; return `<a href="#/groups/${s}" class="${s === sec ? 'chip-ok' : ''}">شعبة ${s}${c ? ` <span class="muted">· ${c}</span>` : ''}</a>`; }).join('')}</div>
    ${n ? `<div class="notice" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>لديك <b>${n}</b> ${n === 1 ? 'تعديل' : 'تعديلات'} غير منشورة. المتدربون لن يروها حتى تنشر.</span><span class="spacer"></span><button class="btn btn-primary btn-sm" id="pub">نشر الآن</button></div>` : ''}
    ${locked ? `<form class="card notice-warn" id="keyForm" style="border:1px solid var(--warn)">
      <h2 style="margin-top:0">${icon('lock')} أسماء الطلاب والملاحظات مقفلة على هذا الجهاز</h2>
      <p class="small">أدخل «مفتاح البيانات الخاصة» مرة واحدة على هذا الجهاز. تقدر تسجّل النقاط بدون المفتاح، لكن الأسماء والملاحظات وتعديل المجموعات تحتاجه.</p>
      <div class="row"><input class="input" id="keyIn" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" style="flex:1;min-width:200px;direction:ltr;text-align:center;font-family:monospace">
      <button class="btn btn-primary">فتح</button></div></form>` : ''}

    <div class="card">
      <div class="row"><h2 style="margin:0">ترتيب شعبة ${sec}</h2><span class="spacer"></span>
        ${groups.length ? `<button class="btn btn-sm btn-primary" id="contest">تسجيل مسابقة</button>` : ''}
        <a class="btn btn-sm" href="#/class?sec=${sec}">${icon('screen')} وضع العرض</a></div>
      ${groups.length ? boardHTML(t) : `<div class="empty">لا توجد مجموعات في شعبة ${sec} بعد.<br><span class="small">اضغط «توزيع تلقائي» والصق أسماء طلاب الشعبة ليتم تقسيمهم إلى مجموعات من 6 إلى 8، أو أضف المجموعات يدويًا.</span>
        <div class="row" style="justify-content:center;margin-top:12px"><button class="btn btn-primary btn-sm" data-act="split">توزيع تلقائي</button><button class="btn btn-sm" data-act="addGroup">إضافة مجموعة</button></div></div>`}
      ${groups.length ? `<label class="small row" style="margin-top:12px;gap:8px"><b>سبب النقاط السريعة</b><input class="input" id="reason" value="مشاركة" style="flex:1;min-width:140px;min-height:36px"></label>` : ''}
    </div>

    ${groups.length ? `<div class="gcards">${groups.map(g => {
      const x = t.find(y => y.g === g.id), rank = r.findIndex(y => y.g === g.id) + 1;
      const st = studentsOf(g.id), cnt = st.length, ok = cnt >= 6 && cnt <= 8;
      const nc = priv ? priv.notes.filter(m => m.g === g.id).length : 0;
      return `<article class="gcard" style="${gc(x.color)}">
        <div class="row" style="align-items:flex-start;flex-wrap:nowrap">
          <div style="min-width:0;flex:1"><h3 style="margin:0">${esc(g.name)}</h3>
            <div class="chips" style="margin-top:4px"><span class="chip">المركز ${rank}</span>
              ${locked ? '<span class="chip">🔒 الطلاب</span>' : `<span class="chip ${ok ? 'chip-ok' : 'chip-warn'}">${cnt} طلاب${ok || !cnt ? '' : cnt < 6 ? ' · أقل من 6' : ' · أكثر من 8'}</span>`}
              ${nc ? `<span class="chip chip-bad">${plural(nc, 'ملاحظة', 'ملاحظتان', 'ملاحظات')}</span>` : ''}</div></div>
          <div class="gbig">${x.pts}<small>نقطة</small></div></div>
        ${locked ? '' : `<ul class="gstudents">${cnt ? st.map(s => `<li>${esc(s)}</li>`).join('') : '<li class="none">لم تُضف أسماء بعد</li>'}</ul>`}
        <div class="gquick">
          ${[1, 2, 5, -1].map(p => `<button class="btn btn-sm ${p < 0 ? 'q-neg' : 'q-pos'}" data-g="${g.id}" data-p="${p}">${sign(p)}</button>`).join('')}
          <button class="btn btn-sm btn-ghost" data-act="custom" data-g="${g.id}">نقاط مع سبب</button>
          <button class="btn btn-sm q-note" data-act="note" data-g="${g.id}">ملاحظة</button>
          <button class="btn btn-sm btn-ghost" data-act="edit" data-g="${g.id}">تعديل</button>
        </div></article>`;
    }).join('')}</div>

    <div class="card">
      <div class="row"><h2 style="margin:0">ملاحظات السلوك</h2><span class="spacer"></span>
        ${locked ? '' : `<select class="input" id="nf" style="width:auto;min-height:36px" aria-label="تصفية حسب المجموعة"><option value="all">كل المجموعات</option>${groups.map(g => `<option value="${g.id}" ${noteFilter === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`}
        <button class="btn btn-sm" data-act="note">ملاحظة جديدة</button></div>
      ${locked ? '<p class="muted small">الملاحظات مقفلة على هذا الجهاز.</p>' : shownNotes.length ? `<ul class="gnotes">${shownNotes.map(m => {
        const g = groups.find(y => y.id === m.g), ded = noteDeduction(data, m.id);
        return `<li style="${gc(g.color)}"><span class="gded ${ded ? 'neg' : 'muted'}">${ded ? sign(ded) : '—'}</span>
          <div style="min-width:0"><b><i class="gdot"></i> ${esc(g.name)}</b> · <span class="gkind">${esc(m.k)}</span>
            ${m.text ? `<div>${esc(m.text)}</div>` : ''}<div class="muted small">${fmtDate(m.at)}${ded ? '' : ' · بدون خصم'}</div></div>
          <button class="btn btn-sm btn-ghost" data-delnote="${m.id}">حذف</button></li>`;
      }).join('')}</ul>` : `<p class="muted small">${notes.length ? 'لا توجد ملاحظات لهذه المجموعة.' : 'لا توجد ملاحظات بعد. اضغط «ملاحظة» في بطاقة المجموعة لتسجيل إزعاج أو عدم التزام، مع خصم درجات إن أردت.'}</p>`}
    </div>

    <div class="card"><h2>سجل النقاط</h2>${logHTML(data, sec, true)}</div>

    <details class="card"><summary><b>إدارة مجموعات شعبة ${sec}</b></summary>
      <div class="row" style="margin-top:10px"><button class="btn btn-sm" data-act="addGroup">إضافة مجموعة</button><button class="btn btn-sm" data-act="split">توزيع تلقائي من جديد</button></div>
    </details>` : ''}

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
    </details>
    ${locked ? '' : `<details class="card"><summary><b>البيانات الخاصة والنسخة الاحتياطية</b></summary>
      <p class="small">أسماء الطلاب والملاحظات محفوظة في المنصة مشفّرة، والمفتاح محفوظ على هذا الجهاز. على أي جهاز جديد أدخل المفتاح مرة واحدة.</p>
      <div class="row"><button class="btn btn-sm" id="backup">تنزيل نسخة احتياطية (فيها الأسماء)</button><button class="btn btn-sm btn-ghost" id="lockBtn">قفل هذا الجهاز (حذف المفتاح منه)</button></div>
    </details>`}`;

  // ===== الأحداث =====
  el.querySelector('#keyForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'جارٍ التحقق…';
    let res; try { res = await unlock(el.querySelector('#keyIn').value); } catch (err) { res = `${err?.name || 'Error'}: ${err?.message || err}`; }
    if (res === true) { toast('فُتحت البيانات الخاصة على هذا الجهاز', 'ok'); rerender(); return; }
    b.disabled = false; b.textContent = 'فتح';
    const msg = res === false ? 'المفتاح غير صحيح' : res === 'short' ? 'المفتاح ناقص: يجب أن يكون 20 حرفًا ورقمًا' : res === 'nocrypto' ? 'هذا المتصفح لا يدعم فك التشفير' : 'تعذّر فك التشفير على هذا المتصفح';
    toast(msg, 'bad');
    let box = el.querySelector('#keyErr');
    if (!box) { box = document.createElement('p'); box.id = 'keyErr'; box.className = 'small'; box.style.cssText = 'margin:8px 0 0;color:var(--bad);direction:ltr;text-align:right'; e.target.appendChild(box); }
    box.textContent = typeof res === 'string' && !['short', 'nocrypto'].includes(res) ? `${msg} (${res})` : msg;
  });
  const reasonOf = p => { const v = el.querySelector('#reason')?.value.trim() || 'مشاركة'; return p < 0 && v === 'مشاركة' ? 'خصم' : v; };
  el.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.g, p = +b.dataset.p;
    addPoints(sec, g, p, reasonOf(p));
    toast(`${sign(p)} لـ ${groups.find(x => x.id === g).name}`, 'ok'); rerender();
  }));
  el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (await ask('حذف هذه النقاط من السجل؟', { ok: 'حذف', danger: true })) { removeEntry(b.dataset.del); rerender(); }
  }));
  el.querySelectorAll('[data-delnote]').forEach(b => b.addEventListener('click', async () => {
    if (await ask('حذف الملاحظة؟ الدرجات المخصومة معها ترجع للمجموعة.', { ok: 'حذف', danger: true })) { await removeNote(b.dataset.delnote); toast('حُذفت الملاحظة', 'ok'); rerender(); }
  }));
  el.querySelector('#logMore')?.addEventListener('click', () => { logAll = !logAll; rerender(); });
  el.querySelector('#nf')?.addEventListener('change', e => { noteFilter = e.target.value; rerender(); });
  el.querySelector('#contest')?.addEventListener('click', () => contestDialog(sec, groups, rerender));
  el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.act, g = b.dataset.g;
    if (a === 'custom') return customDialog(sec, groups.find(x => x.id === g), rerender);
    if (locked) return needKey();
    if (a === 'note') return noteDialog(sec, groups, g, rerender);
    if (a === 'edit') return groupDialog(sec, data, g, rerender);
    if (a === 'addGroup') return groupDialog(sec, data, null, rerender);
    if (a === 'split') return splitDialog(sec, data, rerender);
  }));
  el.querySelector('#saveTok').addEventListener('click', () => { setToken(el.querySelector('#tok').value); toast('حُفظ الرمز على هذا الجهاز', 'ok'); rerender(); });
  el.querySelector('#delTok')?.addEventListener('click', () => { setToken(''); rerender(); });
  el.querySelector('#dl').addEventListener('click', async e => {
    e.preventDefault();
    try { download('groups.json', await exportJson()); } catch { toast('أدخل مفتاح البيانات الخاصة أولًا', 'bad'); }
  });
  el.querySelector('#backup')?.addEventListener('click', async () => download(`نسخة-المجموعات-${new Date().toISOString().slice(0, 10)}.json`, await exportBackup()));
  el.querySelector('#lockBtn')?.addEventListener('click', async () => {
    if (await ask('حذف المفتاح من هذا الجهاز؟ ستحتاج إدخاله مرة أخرى لرؤية الأسماء والملاحظات.', { ok: 'قفل', danger: true })) { lock(); rerender(); }
  });
  el.querySelector('#discard')?.addEventListener('click', async e => { e.preventDefault(); if (await ask('تجاهل كل التعديلات غير المنشورة؟', { ok: 'تجاهل', danger: true })) { discardDraft(); rerender(); } });
  el.querySelector('#pub')?.addEventListener('click', async e => {
    const b = e.target; b.disabled = true; b.textContent = 'جارٍ النشر…';
    try { await publish(); toast('نُشرت النقاط. تظهر للمتدربين خلال دقيقة أو دقيقتين.', 'ok'); rerender(); }
    catch (err) {
      const m = { 'no-token': 'أضف رمز الوصول أولًا من «إعداد النشر».', auth: 'رمز الوصول غير صالح أو منتهي. أنشئ رمزًا جديدًا.', conflict: 'تعارض مؤقت، حاول مرة أخرى.', locked: 'أدخل مفتاح البيانات الخاصة أولًا لنشر تعديلات الأسماء والملاحظات.' }[err.message] || 'تعذر النشر. تأكد من الإنترنت وحاول مرة أخرى.';
      toast(m, 'bad'); b.disabled = false; b.textContent = 'نشر الآن';
    }
  });
}

// ===== النوافذ =====
function contestDialog(sec, groups, done) {
  formModal('تسجيل مسابقة أو فعالية', `
    <label class="small"><b>اسم الفعالية</b><input class="input" name="r" required placeholder="مثال: مسابقة ضرب المصفوفات" style="margin-top:4px"></label>
    <div class="row small" style="margin:10px 0 6px"><span class="muted">تعبئة سريعة:</span><button type="button" class="btn btn-sm" data-fill="1">+1 للجميع</button><button type="button" class="btn btn-sm" data-fill="0">تصفير</button></div>
    <div class="gscores">${groups.map(g => `<label style="${gc(g.color)}"><span><i class="gdot"></i> ${esc(g.name)}</span><input class="input" type="number" step="1" inputmode="numeric" name="g_${g.id}" value="0" aria-label="نقاط ${esc(g.name)}"></label>`).join('')}</div>
    <p class="muted small" style="margin-bottom:0">اكتب نقاط كل مجموعة. المجموعات ذات الصفر لا تُسجَّل.</p>`, {
    ok: 'حفظ النتائج',
    onMount: f => f.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => f.querySelectorAll('.gscores input').forEach(i => { i.value = b.dataset.fill; }))),
    onSubmit: fd => {
      const reason = String(fd.get('r')).trim();
      const rows = groups.map(g => ({ g: g.id, pts: parseInt(fd.get('g_' + g.id), 10) || 0 })).filter(x => x.pts);
      if (!rows.length) { toast('لم تُدخل أي نقاط', 'bad'); return false; }
      addContest(sec, reason, rows); toast(`سُجّلت نتائج «${reason}»`, 'ok'); done();
    }
  });
}

function customDialog(sec, g, done) {
  formModal(`نقاط لـ ${g.name}`, `
    <label class="small"><b>عدد النقاط</b> <span class="muted">(السالب للخصم)</span><input class="input" type="number" step="1" name="p" value="3" required style="margin-top:4px"></label>
    <label class="small" style="display:block;margin-top:10px"><b>السبب</b><input class="input" name="r" placeholder="مثال: حل الواجب كاملًا" style="margin-top:4px"></label>`, {
    ok: 'إضافة',
    onSubmit: fd => {
      const p = parseInt(fd.get('p'), 10) || 0;
      if (!p) { toast('أدخل رقمًا غير الصفر', 'bad'); return false; }
      addPoints(sec, g.id, p, String(fd.get('r')).trim() || (p < 0 ? 'خصم' : 'مشاركة')); toast(`${sign(p)} لـ ${g.name}`, 'ok'); done();
    }
  });
}

function noteDialog(sec, groups, gid, done) {
  gid = gid || groups[0].id;
  formModal('تسجيل ملاحظة', `
    <label class="small"><b>المجموعة</b><select class="input" name="g" style="margin-top:4px">${groups.map(g => `<option value="${g.id}" ${g.id === gid ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
    <div class="small" style="margin-top:10px"><b>نوع الملاحظة</b><div class="gpicks">${NOTE_TYPES.map((k, i) => `<label class="gpick"><input type="radio" name="k" value="${esc(k)}" ${i ? '' : 'checked'}><span>${esc(k)}</span></label>`).join('')}</div></div>
    <label class="small" style="display:block;margin-top:10px"><b>التفاصيل</b> <span class="muted">(اختياري، تظهر لك فقط)</span><textarea class="input" name="text" rows="2" placeholder="مثال: كثرة الكلام أثناء الشرح بعد التنبيه مرتين" style="margin-top:4px"></textarea></label>
    <div class="small" style="margin-top:10px"><b>خصم من الدرجات</b><div class="gpicks">${[0, 1, 2, 3, 5].map(v => `<label class="gpick"><input type="radio" name="p" value="${v}" ${v === 1 ? 'checked' : ''}><span>${v ? '−' + v : 'بدون خصم'}</span></label>`).join('')}</div></div>
    <p class="muted small" style="margin-bottom:0">المتدربون يرون الخصم في السجل باسم «خصم سلوك» فقط، بدون النوع أو التفاصيل. حذف الملاحظة يُرجع الدرجات.</p>`, {
    ok: 'حفظ الملاحظة',
    onSubmit: async fd => {
      const g = String(fd.get('g')), k = String(fd.get('k') || 'أخرى'), p = parseInt(fd.get('p'), 10) || 0;
      await addNote(sec, g, k, String(fd.get('text')).trim(), p);
      const name = groups.find(x => x.id === g).name;
      toast(p ? `سُجّلت الملاحظة وخُصم ${p} من ${name}` : `سُجّلت الملاحظة على ${name}`, 'ok'); done();
    }
  });
}

const withStudents = (data, sec) => groupsOf(data, sec).map(g => ({ ...g, students: [...(data.priv?.students?.[g.id] || [])] }));

function groupDialog(sec, data, gid, done) {
  const all = withStudents(data, sec), isNew = !gid;
  const g = isNew ? newGroup(all.length, all.map(x => x.color)) : all.find(x => x.id === gid);
  let color = g.color || 'g1';
  formModal(isNew ? 'مجموعة جديدة' : 'تعديل المجموعة', `
    <label class="small"><b>اسم المجموعة</b><input class="input" name="n" required value="${esc(g.name)}" style="margin-top:4px"></label>
    <div class="small" style="margin-top:10px"><b>اللون</b><div class="gswatches">${COLORS.map(c => `<button type="button" class="gsw" style="${gc(c)}" data-c="${c}" aria-pressed="${c === color}" aria-label="لون"></button>`).join('')}</div></div>
    <label class="small" style="display:block;margin-top:10px"><b>الطلاب</b> <span class="muted">(اسم في كل سطر)</span><textarea class="input" name="st" rows="8" style="margin-top:4px">${esc(g.students.join('\n'))}</textarea></label>
    <p class="muted small" id="cnt" style="margin-bottom:0"></p>`, {
    ok: isNew ? 'إضافة' : 'حفظ',
    extra: isNew ? '' : '<button type="button" class="btn btn-sm btn-ghost" style="color:var(--bad)" id="delG">حذف المجموعة</button>',
    onMount: (f, close) => {
      const ta = f.querySelector('[name=st]'), cnt = f.querySelector('#cnt');
      const upd = () => { const k = ta.value.split('\n').filter(s => s.trim()).length; cnt.textContent = `${k} طلاب` + (k && (k < 6 || k > 8) ? ' · الحجم المقترح من 6 إلى 8' : ''); };
      ta.addEventListener('input', upd); upd();
      f.querySelectorAll('.gsw').forEach(b => b.addEventListener('click', () => { color = b.dataset.c; f.querySelectorAll('.gsw').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
      f.querySelector('#delG')?.addEventListener('click', async () => {
        if (!await ask(`حذف «${g.name}» مع كل نقاطها وملاحظاتها؟`, { ok: 'حذف', danger: true })) return;
        await saveSection(sec, all.filter(x => x.id !== g.id)); close(); toast('حُذفت المجموعة', 'ok'); done();
      });
    },
    onSubmit: async fd => {
      const ng = { id: g.id, name: String(fd.get('n')).trim() || g.name, color, students: String(fd.get('st')).split('\n').map(s => s.trim()).filter(Boolean) };
      await saveSection(sec, isNew ? [...all, ng] : all.map(x => x.id === g.id ? ng : x));
      toast(isNew ? 'أُضيفت المجموعة' : 'حُفظت التعديلات', 'ok'); done();
    }
  });
}

function splitDialog(sec, data, done) {
  const all = withStudents(data, sec), has = all.length > 0;
  formModal(`توزيع شعبة ${sec} تلقائيًا`, `
    <label class="small"><b>أسماء كل طلاب الشعبة</b> <span class="muted">(اسم في كل سطر)</span><textarea class="input" name="all" rows="9" required style="margin-top:4px">${esc(all.flatMap(g => g.students).join('\n'))}</textarea></label>
    <label class="small" style="display:block;margin-top:10px"><b>حجم المجموعة</b><select class="input" name="size" style="margin-top:4px"><option value="6">6 طلاب</option><option value="7" selected>7 طلاب</option><option value="8">8 طلاب</option></select></label>
    <label class="row small" style="margin-top:10px;gap:6px"><input type="checkbox" name="shuffle" checked> توزيع عشوائي (وإلا حسب ترتيب القائمة)</label>
    <p class="small" id="prev" style="margin:8px 0 0"></p>
    ${has ? `<label class="row small" style="margin-top:8px;gap:6px;color:var(--bad)"><input type="checkbox" name="ok"> أفهم أن هذا يستبدل المجموعات الحالية ويمسح نقاط وملاحظات شعبة ${sec}</label>` : ''}`, {
    ok: 'إنشاء المجموعات',
    onMount: f => {
      const ta = f.querySelector('[name=all]'), sz = f.querySelector('[name=size]'), pv = f.querySelector('#prev');
      const upd = () => {
        const k = ta.value.split('\n').filter(s => s.trim()).length; if (!k) { pv.textContent = ''; return; }
        const m = Math.max(1, Math.round(k / +sz.value)), lo = Math.floor(k / m), hi = Math.ceil(k / m);
        pv.textContent = `${k} طالبًا ← ${m} مجموعات، في كل مجموعة ${lo === hi ? lo : lo + ' أو ' + hi} طلاب`;
      };
      ta.addEventListener('input', upd); sz.addEventListener('change', upd); upd();
    },
    onSubmit: async fd => {
      if (has && !fd.get('ok')) { toast('أكّد الاستبدال أولًا', 'bad'); return false; }
      let names = String(fd.get('all')).split('\n').map(s => s.trim()).filter(Boolean);
      if (names.length < 2) { toast('أدخل أسماء الطلاب', 'bad'); return false; }
      if (fd.get('shuffle')) names = shuffle(names);
      const k = Math.max(1, Math.round(names.length / +fd.get('size')));
      const gs = Array.from({ length: k }, (_, i) => ({ ...newGroup(i), color: COLORS[i % 8] }));
      names.forEach((s, i) => gs[i % k].students.push(s));
      await saveSection(sec, gs, { resetPoints: true }); toast(`أُنشئت ${k} مجموعات`, 'ok'); done();
    }
  });
}

async function renderStudent(el) {
  const sec = currentSection();
  const data = await publishedData();
  if (!groupsOf(data, sec).length) { el.innerHTML = '<div class="page-head"><h1>مسابقة المجموعات</h1></div><div class="card"><p class="muted">لم تبدأ المسابقة في شعبتك بعد.</p></div>'; return; }
  el.innerHTML = `
    <div class="page-head"><h1>${icon('trophy')} مسابقة المجموعات</h1><p class="muted">ترتيب مجموعات شعبة ${esc(sec)}. النقاط يسجلها المدرب على الأنشطة والمشاركات طوال الترم.</p></div>
    <div class="card">${boardHTML(totals(data, sec))}</div>
    <div class="card"><h2>آخر النقاط</h2>${logHTML(data, sec, false)}</div>`;
}
