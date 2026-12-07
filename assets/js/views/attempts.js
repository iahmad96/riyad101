// محاولات الطلاب (للمدرب): قراءة المحاولات من Google Sheet الخاص بالمدرب
import { esc, icon } from './_shared.js';
import { toast, fmtDate, download } from '../core/util.js';
import { configured, getKey, setKey, fetchAttempts } from '../core/attempts.js';

const SECS = ['25', '27', '28', '29', '30'];
// أنواع المحاولات للفرز
const KINDS = [
  ['', 'الكل'],
  ['official', 'الاختبار الرسمي', r => r.kind === 'الاختبار الرسمي'],
  ['mock', 'الاختبارات التجريبية', r => r.kind === 'اختبار تجريبي'],
  ['train', 'التدريبات', r => !['الاختبار الرسمي', 'اختبار تجريبي'].includes(r.kind)]
];

export const SCRIPT = `// منصة رياضيات 101: استقبال محاولات الطلاب
const KEY = 'اكتب-هنا-كلمة-سر-من-اختيارك';

function sheet_(name) {
  name = name || 'المحاولات';
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(['الوقت', 'الشعبة', 'الاسم', 'النوع', 'الموضوع', 'الصحيح', 'من', 'النسبة %', 'المدة (ثانية)', 'المعرف', 'مرات الخروج', 'مدة الخروج (ثانية)', 'وقت الاستلام']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const T = v => { v = String(v); return /^[=+\\-@]/.test(v) ? "'" + v : v; };
  const row = [new Date(d.at), T(String(d.sec).slice(0, 10)), T(String(d.name).slice(0, 60)), T(String(d.kind).slice(0, 30)),
    T(String(d.topic).slice(0, 120)), Number(d.correct) || 0, Number(d.total) || 0, Number(d.pct) || 0, Number(d.secs) || 0, T(String(d.id).slice(0, 40)), d.leaves === '' ? '' : Number(d.leaves) || 0, d.away === '' ? '' : Number(d.away) || 0, new Date()];
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow(row);                       // كل المحاولات
    sheet_('شعبة ' + String(d.sec).slice(0, 10)).appendRow(row); // ورقة لكل شعبة
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}

function doGet(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  if (e.parameter.key !== KEY) return out({ error: 'key' });
  const v = sheet_().getDataRange().getValues();
  v.shift();
  return out({ rows: v.map(r => ({ at: r[0] instanceof Date ? r[0].getTime() : r[0], sec: String(r[1]), name: r[2], kind: r[3], topic: r[4], correct: r[5], total: r[6], pct: r[7], secs: r[8], id: r[9], leaves: r[10], away: r[11], got: r[12] instanceof Date ? r[12].getTime() : '' })) });
}`;

const setupHTML = () => `
  <div class="card">
    <h2>تجهيز التسجيل (مرة واحدة، حوالي 10 دقائق من الكمبيوتر)</h2>
    <ol class="small" style="line-height:2">
      <li>افتح <a href="https://sheets.new" target="_blank" rel="noopener">Google Sheets جديد</a> وسمّه «محاولات رياضيات 101».</li>
      <li>من القائمة: <b>Extensions ← Apps Script</b> (الإضافات ← برمجة التطبيقات).</li>
      <li>احذف الموجود، والصق الكود التالي، وغيّر <b>KEY</b> لكلمة سر من اختيارك، ثم احفظ.</li>
      <li>اضغط <b>Deploy ← New deployment</b>، واختر النوع <b>Web app</b>.</li>
      <li><b>Execute as: Me</b>، و<b>Who has access: Anyone</b>، ثم <b>Deploy</b> ووافق على الصلاحيات.</li>
      <li>انسخ رابط <b>Web app URL</b> (ينتهي بـ <span dir="ltr">/exec</span>) وأرسله لـ Claude ليضيفه للمنصة.</li>
    </ol>
    <div class="row"><b class="small">الكود</b><span class="spacer"></span><button class="btn btn-sm" id="cp">نسخ الكود</button></div>
    <pre class="code" dir="ltr" style="max-height:260px;overflow:auto;font-size:.75rem;background:var(--surface-2);padding:10px;border-radius:10px">${esc(SCRIPT)}</pre>
  </div>`;

export async function render(el, _parts, params = {}) {
  el.innerHTML = `<div class="page-head"><h1>${icon('doc')} محاولات الطلاب <span class="chip-ok small">تجربة</span></h1>
    <p class="muted">كل طالب يكتب اسمه قبل التدريب أو الاختبار التجريبي، وتصلك نتيجة كل محاولة هنا وفي Google Sheet الخاص بك.</p></div>
    <div id="body"></div>`;
  const body = el.querySelector('#body');
  if (!configured()) { body.innerHTML = setupHTML(); bindCopy(body); return; }
  if (!getKey()) return keyForm(body, () => render(el, _parts, params));

  body.innerHTML = '<div class="card"><p class="muted">جارٍ تحميل المحاولات…</p></div>';
  let rows;
  try { rows = await fetchAttempts(); }
  catch (e) {
    if (e.message === 'key') { setKey(''); toast('كلمة السر غير صحيحة', 'bad'); return keyForm(body, () => render(el, _parts, params)); }
    body.innerHTML = `<div class="card"><p>تعذر تحميل المحاولات. تأكد من الإنترنت وحاول مرة أخرى.</p><button class="btn" id="re">إعادة المحاولة</button></div>`;
    body.querySelector('#re').addEventListener('click', () => render(el, _parts, params)); return;
  }
  const sec = SECS.includes(params.sec) ? params.sec : '';
  const q = (params.q || '').trim();
  const kind = KINDS.find(k => k[0] === params.kind) || KINDS[0];
  const list = rows.filter(r => (!sec || r.sec === sec) && (!q || String(r.name).includes(q)) && (!kind[2] || kind[2](r))).sort((a, b) => b.at - a.at);

  // ملخص لكل طالب
  const per = {};
  list.forEach(r => { const k = nameKey(r); (per[k] ||= { sec: r.sec, name: r.name, n: 0, sum: 0, last: 0 }); per[k].n++; per[k].sum += +r.pct || 0; per[k].last = Math.max(per[k].last, r.at); });
  const students = Object.values(per).sort((a, b) => b.n - a.n);
  const link = (s, qq = q, kk = kind[0]) => `#/attempts?${new URLSearchParams({ ...(s ? { sec: s } : {}), ...(qq ? { q: qq } : {}), ...(kk ? { kind: kk } : {}) })}`;

  body.innerHTML = `
    <div class="toc">${KINDS.map(k => `<a href="${link(sec, q, k[0])}" class="${k[0] === kind[0] ? 'chip-ok' : ''}">${k[1]}</a>`).join('')}</div>
    <div class="toc"><a href="${link('')}" class="${!sec ? 'chip-ok' : ''}">كل الشعب</a>${SECS.map(s => `<a href="${link(s)}" class="${s === sec ? 'chip-ok' : ''}">شعبة ${s}</a>`).join('')}</div>
    <form class="card row" id="sf" style="gap:8px"><input class="input" name="q" placeholder="ابحث باسم الطالب" value="${esc(q)}" style="flex:1"><button class="btn">بحث</button><a class="btn btn-ghost" href="${link(sec, '')}">${icon('refresh')}</a></form>
    <div class="grid g3">
      <div class="card"><small class="muted">المحاولات</small><h2 style="margin:0">${list.length}</h2></div>
      <div class="card"><small class="muted">الطلاب</small><h2 style="margin:0">${students.length}</h2></div>
      <div class="card"><small class="muted">متوسط النتيجة</small><h2 style="margin:0">${list.length ? Math.round(list.reduce((s, r) => s + (+r.pct || 0), 0) / list.length) : 0}%</h2></div>
    </div>
    ${dupCard(rows, sec)}
    <div class="card"><h2>الطلاب</h2>${students.length ? `<div style="overflow:auto"><table class="tbl"><tr><th>الاسم</th><th>الشعبة</th><th>المحاولات</th><th>المتوسط</th><th>آخر محاولة</th></tr>
      ${students.map(s => `<tr><td><a href="${link(sec, s.name)}">${esc(s.name)}</a></td><td>${esc(s.sec)}</td><td>${s.n}</td><td><b>${Math.round(s.sum / s.n)}%</b></td><td class="small muted">${fmtDate(s.last)}</td></tr>`).join('')}</table></div>` : '<p class="muted">لا توجد محاولات بعد.</p>'}</div>
    <div class="card"><h2>كل المحاولات</h2>${list.length ? `<div style="overflow:auto"><table class="tbl"><tr><th>الاسم</th><th>الشعبة</th><th>النوع</th><th>الموضوع</th><th>النتيجة</th><th>المدة</th><th>الخروج</th><th>الوقت</th></tr>
      ${list.slice(0, 300).map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.sec)}</td><td class="small">${esc(r.kind)}</td><td class="small">${esc(r.topic)}</td><td><b>${r.correct}/${r.total}</b> <span class="muted small">(${r.pct}%)</span></td><td class="small">${Math.round((+r.secs || 0) / 60)} د</td><td class="small">${r.leaves === '' || r.leaves == null ? '—' : `<b style="color:${+r.leaves ? '#c0392b' : 'var(--green)'}">${r.leaves}</b>${+r.away ? ` <span class="muted">(${r.away} ث)</span>` : ''}`}</td><td class="small muted">${fmtDate(r.at)}</td></tr>`).join('')}</table></div>` : '<p class="muted">لا توجد محاولات بعد.</p>'}</div>
    <div class="card"><h2>تنزيل الدرجات (Excel)</h2>
      <p class="small muted">ملف لكل الطلاب${sec ? ` في شعبة ${sec}` : ''}: سطر لكل طالب، مرتب بالشعبة ثم الاسم.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" data-dl="official">درجات الاختبار الرسمي</button>
        <button class="btn btn-sm" data-dl="all">ملخص كل الطلاب (تدريبات واختبارات)</button>
      </div></div>
    <p class="small muted">الجدول الكامل في Google Sheet «محاولات رياضيات 101» على حسابك. <a href="#" id="lk">تغيير كلمة السر على هذا الجهاز</a></p>`;
  body.querySelector('#sf').addEventListener('submit', e => { e.preventDefault(); location.hash = link(sec, e.target.q.value.trim()); });
  body.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => exportCsv(rows, sec, b.dataset.dl)));
  body.querySelector('#lk').addEventListener('click', e => { e.preventDefault(); setKey(''); render(el, _parts, params); });
}

function keyForm(body, done) {
  body.innerHTML = `<form class="card" id="kf" style="max-width:520px"><h2>كلمة سر المحاولات</h2>
    <p class="muted small">نفس الكلمة التي وضعتها في KEY داخل كود Apps Script. تُحفظ في هذا الجهاز فقط.</p>
    <input class="input" name="k" type="password" required style="width:100%;margin:6px 0 12px"><button class="btn btn-primary">دخول</button></form>`;
  body.querySelector('#kf').addEventListener('submit', e => { e.preventDefault(); setKey(e.target.k.value); done(); });
}

function bindCopy(root) {
  root.querySelector('#cp')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(SCRIPT); toast('نُسخ الكود', 'ok'); } catch { toast('انسخ الكود يدويًا من المربع', 'info'); }
  });
}

// ===== كشف المحاولات المكررة في الاختبار الرسمي =====
const OFF = 'الاختبار الرسمي';
/** توحيد كتابة الاسم: الهمزات، الياء والألف المقصورة، التاء المربوطة، التشكيل، المسافات، «عبد الله/عبدالله»، «بن» */
export function normName(n) {
  return String(n ?? '').normalize('NFKC')
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase()
    .split(' ').filter(t => !['بن', 'ابن', 'بنت'].includes(t)).join(' ')
    .replace(/(^| )(عبد|ابو) /g, '$1$2');
}
const nameKey = r => `${r.sec}|${normName(r.name)}`;
function lev(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
/** اسمان متشابهان (بعد التوحيد): أحدهما بداية الآخر (ثنائي/ثلاثي) أو فرق حرف أو حرفين */
export function similarNames(a, b) {
  if (!a || !b || a === b) return false;
  const [s, l] = [a.split(' '), b.split(' ')].sort((x, y) => x.length - y.length);
  if (s.length >= 2 && s.length < l.length && s.every((t, i) => l[i] === t)) return true;
  return lev(a, b) <= (Math.min(a.length, b.length) >= 12 ? 2 : 1);
}
/** مجموعات مشتبه بها: نفس الطالب بأكثر من محاولة، أو أسماء متشابهة في نفس الشعبة */
export function officialSuspects(rows, sec = '') {
  const by = {};
  rows.filter(r => r.kind === OFF && (!sec || r.sec === sec)).forEach(r => (by[nameKey(r)] ||= []).push(r));
  const out = [];
  for (const L of Object.values(by)) if (L.length > 1) out.push({ type: 'same', list: [...L].sort(firstSeen) });
  const keys = Object.keys(by);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const [s1, n1] = keys[i].split('|'), [s2, n2] = keys[j].split('|');
    if (s1 === s2 && similarNames(n1, n2)) out.push({ type: 'similar', list: [...by[keys[i]], ...by[keys[j]]].sort(firstSeen) });
  }
  return out;
}
const stamp = t => new Intl.DateTimeFormat('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(t));
const receipt = r => String(r.id || '').slice(-6).toUpperCase();

function dupCard(rows, sec) {
  const G = officialSuspects(rows, sec);
  if (!G.length) return '';
  return `<div class="card" style="border-inline-start:4px solid #c0392b"><h2>⚠️ محاولات مكررة محتملة في الاختبار الرسمي (${G.length})</h2>
    <p class="small muted">«نفس الاسم»: الاسم نفسه بعد توحيد الكتابة (الهمزات، التاء المربوطة، المسافات…)، وتُعتمد المحاولة الأولى تلقائيًا في ملف الدرجات.
    «اسم مشابه»: قد يكونان طالبين مختلفين، تأكد بنفسك؛ لا يُدمجان في ملف الدرجات. رقم التأكيد هو نفسه الذي يظهر للطالب بعد التسليم.</p>
    ${G.map(g => `<div class="box" style="margin-bottom:8px"><div class="row"><b>شعبة ${esc(g.list[0].sec)}</b><span class="${g.type === 'same' ? 'chip-bad' : 'chip'} small">${g.type === 'same' ? 'نفس الاسم' : 'اسم مشابه'}</span></div>
      <div style="overflow:auto"><table class="tbl small"><tr><th>#</th><th>الاسم كما كُتب</th><th>النتيجة</th><th>الوقت</th><th>المدة</th><th>الخروج</th><th>رقم التأكيد</th></tr>
      ${g.list.map((r, i) => `<tr><td>${i + 1}${i === 0 ? ' (الأولى)' : ''}</td><td>${esc(r.name)}</td><td><b>${esc(r.correct)}/${esc(r.total)}</b></td><td>${esc(stamp(+r.got || +r.at))}</td><td>${Math.round((+r.secs || 0) / 60)} د</td><td>${esc(r.leaves ?? '')}</td><td dir="ltr">${esc(receipt(r))}</td></tr>`).join('')}
      </table></div></div>`).join('')}</div>`;
}

// ترتيب المحاولات: بوقت وصولها للجدول (يسجله الخادم ولا يمكن للطالب تزويره) إن وُجد، وإلا بالوقت الذي أرسله الجهاز
const firstSeen = (a, b) => (+a.got || +a.at) - (+b.got || +b.at);

// ===== تنزيل الدرجات كملف CSV يفتح في Excel =====
function exportCsv(rows, sec, type) {
  const R = rows.filter(r => !sec || r.sec === sec);
  const by = {};
  R.forEach(r => { (by[nameKey(r)] ||= []).push(r); });
  const similar = {}; // أسماء مشابهة لكل طالب (تنبيه فقط، بدون دمج)
  officialSuspects(rows, sec).filter(g => g.type === 'similar').forEach(g => g.list.forEach(r => g.list.forEach(o => { if (nameKey(o) !== nameKey(r)) (similar[nameKey(r)] ||= new Set()).add(o.name); })));
  const keys = Object.keys(by).sort((a, b) => a.localeCompare(b, 'ar'));
  // منع حقن الصيغ في Excel: نص يبدأ بـ = + - @ يُسبق بفاصلة عليا
  const cell = v => { let t = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  let head, lines;
  if (type === 'official') {
    head = ['الشعبة', 'الاسم', 'الدرجة', 'من', 'النسبة %', 'وقت التسليم', 'المدة (دقيقة)', 'مرات الخروج', 'مدة الخروج (ثانية)', 'عدد المحاولات', 'ملاحظة'];
    lines = keys.map(k => {
      const o = by[k].filter(r => r.kind === 'الاختبار الرسمي').sort(firstSeen);
      if (!o.length) return null;
      const f = o[0]; // المحاولة الأولى هي المعتمدة
      const names = [...new Set(o.map(r => String(r.name).trim()))];
      const note = [o.length > 1 ? `له ${o.length} محاولات (المعتمدة الأولى)` : '', names.length > 1 ? `كُتب اسمه: ${names.join(' / ')}` : '',
        similar[k] ? `اسم مشابه في نفس الشعبة: ${[...similar[k]].join(' / ')}` : '', +f.leaves >= 3 ? 'خروج متكرر من الصفحة' : ''].filter(Boolean).join('، ');
      return [f.sec, f.name, f.correct, f.total, f.pct, stamp(f.at), Math.round((+f.secs || 0) / 60), f.leaves, f.away, o.length, note];
    }).filter(Boolean);
  } else {
    head = ['الشعبة', 'الاسم', 'عدد التدريبات', 'متوسط التدريبات %', 'عدد الاختبارات التجريبية', 'متوسط التجريبية %', 'درجة الاختبار الرسمي', 'آخر نشاط'];
    lines = keys.map(k => {
      const a = by[k], tr = a.filter(r => !['الاختبار الرسمي', 'اختبار تجريبي'].includes(r.kind)), mk = a.filter(r => r.kind === 'اختبار تجريبي');
      const of = a.filter(r => r.kind === 'الاختبار الرسمي').sort(firstSeen)[0];
      const avg = L => (L.length ? Math.round(L.reduce((s, r) => s + (+r.pct || 0), 0) / L.length) : '');
      return [a[0].sec, a[0].name, tr.length, avg(tr), mk.length, avg(mk), of ? `${of.correct}/${of.total}` : '', stamp(Math.max(...a.map(r => +r.at)))];
    });
  }
  if (!lines.length) return toast(type === 'official' ? 'لا توجد محاولات في الاختبار الرسمي بعد' : 'لا توجد محاولات بعد', 'info');
  const csv = '\uFEFF' + [head, ...lines].map(l => l.map(cell).join(',')).join('\r\n');
  download(`${type === 'official' ? 'درجات-الاختبار-الرسمي' : 'ملخص-الطلاب'}${sec ? '-شعبة-' + sec : ''}.csv`, csv, 'text/csv;charset=utf-8');
}
