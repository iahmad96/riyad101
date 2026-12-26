// محاولات الطلاب (للمدرب): قراءة المحاولات من Google Sheet الخاص بالمدرب
import { esc, icon } from './_shared.js';
import { toast, fmtDate, download } from '../core/util.js';
import { SURVEY_COLS } from '../../../content/survey.js';
import { configured, getKey, setKey, fetchAttempts } from '../core/attempts.js';

export const SECS = ['25', '27', '28', '29', '30'];
// أنواع المحاولات للفرز
const KINDS = [
  ['', 'الكل'],
  ['official', 'الاختبار الرسمي', r => r.kind === 'الاختبار الرسمي'],
  ['mock', 'الاختبارات التجريبية', r => r.kind === 'اختبار تجريبي'],
  ['train', 'التدريبات', r => !['الاختبار الرسمي', 'اختبار تجريبي'].includes(r.kind) && !String(r.kind).startsWith('ملغى')]
];

export const SCRIPT = `// منصة رياضيات 101: استقبال محاولات الطلاب
const KEY = 'اكتب-هنا-كلمة-سر-من-اختيارك';

function sheet_(name) {
  name = name || 'المحاولات';
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(['الوقت', 'الشعبة', 'الاسم', 'النوع', 'الموضوع', 'الصحيح', 'من', 'النسبة %', 'المدة (ثانية)', 'المعرف', 'مرات الخروج', 'مدة الخروج (ثانية)']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.type === 'msg') return tgMsg_(d);    // رسالة «تواصل مع المدرب» تذهب لتيليجرام
  if (d.type === 'survey') return survey_(d); // الاستبيان: ورقة مستقلة بدون أسماء
  const T = v => { v = String(v); return /^[=+\\-@]/.test(v) ? "'" + v : v; };
  const row = [new Date(d.at), T(String(d.sec).slice(0, 10)), T(String(d.name).slice(0, 60)), T(String(d.kind).slice(0, 30)),
    T(String(d.topic).slice(0, 120)), Number(d.correct) || 0, Number(d.total) || 0, Number(d.pct) || 0, Number(d.secs) || 0, T(String(d.id).slice(0, 40)), d.leaves === '' ? '' : Number(d.leaves) || 0, d.away === '' ? '' : Number(d.away) || 0];
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow(row);                       // كل المحاولات
    sheet_('شعبة ' + String(d.sec).slice(0, 10)).appendRow(row); // ورقة لكل شعبة
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}

// ===== الاستبيان (بدون أسماء) =====
const SURVEY_COLS = ${JSON.stringify(SURVEY_COLS)};
const SURVEY_N = ${SURVEY_COLS.length - 5}; // عدد أسئلة الاختيار

function surveySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('الاستبيان');
  if (!sh) { sh = ss.insertSheet('الاستبيان'); sh.appendRow(SURVEY_COLS); sh.setFrozenRows(1); }
  return sh;
}

function survey_(d) {
  const T = v => { v = String(v == null ? '' : v).slice(0, 500); return /^[=+\\-@]/.test(v) ? "'" + v : v; };
  const a = [], x = [];
  for (let i = 0; i < SURVEY_N; i++) { const n = Number((d.a || [])[i]); a.push(n >= 1 && n <= 5 ? n : ''); }
  for (let i = 0; i < 2; i++) x.push(T((d.x || [])[i]));
  const row = [T(String(d.day).slice(0, 10)), T(String(d.sec).slice(0, 10))].concat(a, x, [T(String(d.id).slice(0, 40))]);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { surveySheet_().appendRow(row); } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}

// تشغَّل مرة واحدة من المحرر بعد وضع TG_TOKEN: تتحقق من الرمز وتحفظ رقم محادثتك تلقائيًا (أرسل للبوت أي رسالة قبلها)
function tgSetup() {
  const P = PropertiesService.getScriptProperties();
  const api = 'https://api.telegram.org/bot' + String(P.getProperty('TG_TOKEN') || '').trim() + '/';
  const r = JSON.parse(UrlFetchApp.fetch(api + 'getUpdates', { muteHttpExceptions: true }).getContentText());
  if (!r.ok) throw new Error('الرمز TG_TOKEN غير صحيح: ' + r.description);
  const u = r.result.reverse().find(x => x.message);
  if (!u) throw new Error('افتح البوت في تيليجرام واضغط Start وأرسل له أي رسالة، ثم شغّل tgSetup مرة ثانية');
  P.setProperty('TG_CHAT', String(u.message.chat.id));
  UrlFetchApp.fetch(api + 'sendMessage', { method: 'post', payload: { chat_id: String(u.message.chat.id), text: '✅ تم ربط البوت بمنصة رياضيات 101' } });
  Logger.log('تم الربط. رقم المحادثة: ' + u.message.chat.id);
}

// يرسل رسالة الطالب للمدرب على تيليجرام. الرمز في: إعدادات المشروع ← خصائص النص البرمجي (TG_TOKEN)، ورقم المحادثة TG_CHAT تحفظه tgSetup
function tgMsg_(d) {
  const P = PropertiesService.getScriptProperties();
  const token = P.getProperty('TG_TOKEN'), chat = P.getProperty('TG_CHAT');
  if (!token || !chat) return ContentService.createTextOutput('no-bot');
  const c = CacheService.getScriptCache(), dev = 'm:' + String(d.dev).slice(0, 40);
  const n = Number(c.get(dev) || 0), all = Number(c.get('m:all') || 0);
  if (n >= 3 || all >= 40) return ContentService.createTextOutput('limit'); // 3 لكل جهاز و40 للكل في الساعة
  c.put(dev, String(n + 1), 3600); c.put('m:all', String(all + 1), 3600);
  const text = '📩 رسالة من المنصة\\nالشعبة: ' + String(d.sec).slice(0, 10) + '\\nالاسم: ' + String(d.name).slice(0, 60) + '\\n\\n' + String(d.text).slice(0, 800);
  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', { method: 'post', payload: { chat_id: chat, text: text }, muteHttpExceptions: true });
  return ContentService.createTextOutput('ok');
}

function doGet(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  if (e.parameter.key !== KEY) return out({ error: 'key' });
  if (e.parameter.what === 'survey') {
    const s = surveySheet_().getDataRange().getValues();
    s.shift();
    return out({ survey: s.map(r => ({ sec: String(r[1]), a: r.slice(2, 2 + SURVEY_N), x: r.slice(2 + SURVEY_N, 4 + SURVEY_N), id: r[4 + SURVEY_N] })) });
  }
  const v = sheet_().getDataRange().getValues();
  v.shift();
  return out({ rows: v.map(r => ({ at: r[0] instanceof Date ? r[0].getTime() : r[0], sec: String(r[1]), name: r[2], kind: r[3], topic: r[4], correct: r[5], total: r[6], pct: r[7], secs: r[8], id: r[9], leaves: r[10], away: r[11] })) });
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
  list.forEach(r => { const k = `${r.sec}|${r.name}`; (per[k] ||= { sec: r.sec, name: r.name, n: 0, sum: 0, last: 0 }); per[k].n++; per[k].sum += +r.pct || 0; per[k].last = Math.max(per[k].last, r.at); });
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

export function keyForm(body, done) {
  body.innerHTML = `<form class="card" id="kf" style="max-width:520px"><h2>كلمة سر المحاولات</h2>
    <p class="muted small">نفس الكلمة التي وضعتها في KEY داخل كود Apps Script. تُحفظ في هذا الجهاز فقط.</p>
    <input class="input" name="k" type="password" required style="width:100%;margin:6px 0 12px"><button class="btn btn-primary">دخول</button></form>`;
  body.querySelector('#kf').addEventListener('submit', e => { e.preventDefault(); setKey(e.target.k.value); done(); });
}

/** خطوات تحديث كود Apps Script الحالي (نفس الرابط) */
export function codeCard(body) {
  body.innerHTML = `<div class="card"><h2>حدّث كود Apps Script أولًا</h2>
    <ol class="small" style="line-height:2">
      <li>افتح جدول «محاولات رياضيات 101»، ثم <b>Extensions ← Apps Script</b>.</li>
      <li>انسخ قيمة <b>KEY</b> الحالية عندك.</li>
      <li>استبدل الكود كله بالكود التالي، وارجع حط نفس <b>KEY</b>، ثم احفظ.</li>
      <li><b>Deploy ← Manage deployments</b>، ثم علامة القلم، ثم <b>Version: New version</b>، ثم <b>Deploy</b>. كذا يبقى الرابط نفسه.</li>
    </ol>
    <div class="row"><b class="small">الكود</b><span class="spacer"></span><button class="btn btn-sm" id="cp">نسخ الكود</button></div>
    <pre class="code" dir="ltr" style="max-height:260px;overflow:auto;font-size:.75rem;background:var(--surface-2);padding:10px;border-radius:10px">${esc(SCRIPT)}</pre></div>`;
  bindCopy(body);
}

function bindCopy(root) {
  root.querySelector('#cp')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(SCRIPT); toast('نُسخ الكود', 'ok'); } catch { toast('انسخ الكود يدويًا من المربع', 'info'); }
  });
}

// ===== تنزيل الدرجات كملف CSV يفتح في Excel =====
function exportCsv(rows, sec, type) {
  const R = rows.filter(r => !sec || r.sec === sec);
  const by = {};
  R.forEach(r => { const k = `${r.sec}|${String(r.name).trim()}`; (by[k] ||= []).push(r); });
  const keys = Object.keys(by).sort((a, b) => a.localeCompare(b, 'ar'));
  // منع حقن الصيغ في Excel: نص يبدأ بـ = + - @ يُسبق بفاصلة عليا
  const cell = v => { let t = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const stamp = t => new Intl.DateTimeFormat('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(t));
  let head, lines;
  if (type === 'official') {
    head = ['الشعبة', 'الاسم', 'الدرجة', 'من', 'النسبة %', 'وقت التسليم', 'المدة (دقيقة)', 'مرات الخروج', 'مدة الخروج (ثانية)', 'عدد المحاولات', 'ملاحظة'];
    lines = keys.map(k => {
      const o = by[k].filter(r => r.kind === 'الاختبار الرسمي').sort((a, b) => a.at - b.at);
      if (!o.length) {
        const c = by[k].find(r => String(r.kind).startsWith('ملغى'));
        return c ? [c.sec, c.name, 'ملغاة', c.total, '', stamp(c.at), Math.round((+c.secs || 0) / 60), c.leaves, c.away, 1, 'أُلغيت الدرجة بقرار المدرب'] : null;
      }
      const f = o[0]; // المحاولة الأولى هي المعتمدة
      const note = [o.length > 1 ? `له ${o.length} محاولات (المعتمدة الأولى)` : '', +f.leaves >= 3 ? 'خروج متكرر من الصفحة' : ''].filter(Boolean).join('، ');
      return [f.sec, f.name, f.correct, f.total, f.pct, stamp(f.at), Math.round((+f.secs || 0) / 60), f.leaves, f.away, o.length, note];
    }).filter(Boolean);
  } else {
    head = ['الشعبة', 'الاسم', 'عدد التدريبات', 'متوسط التدريبات %', 'عدد الاختبارات التجريبية', 'متوسط التجريبية %', 'درجة الاختبار الرسمي', 'آخر نشاط'];
    lines = keys.map(k => {
      const a = by[k], tr = a.filter(r => !['الاختبار الرسمي', 'اختبار تجريبي'].includes(r.kind) && !String(r.kind).startsWith('ملغى')), mk = a.filter(r => r.kind === 'اختبار تجريبي');
      const of = a.filter(r => r.kind === 'الاختبار الرسمي').sort((x, y) => x.at - y.at)[0];
      const avg = L => (L.length ? Math.round(L.reduce((s, r) => s + (+r.pct || 0), 0) / L.length) : '');
      return [a[0].sec, a[0].name, tr.length, avg(tr), mk.length, avg(mk), of ? `${of.correct}/${of.total}` : '', stamp(Math.max(...a.map(r => +r.at)))];
    });
  }
  if (!lines.length) return toast(type === 'official' ? 'لا توجد محاولات في الاختبار الرسمي بعد' : 'لا توجد محاولات بعد', 'info');
  const csv = '\uFEFF' + [head, ...lines].map(l => l.map(cell).join(',')).join('\r\n');
  download(`${type === 'official' ? 'درجات-الاختبار-الرسمي' : 'ملخص-الطلاب'}${sec ? '-شعبة-' + sec : ''}.csv`, csv, 'text/csv;charset=utf-8');
}
