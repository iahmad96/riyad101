// بوابة الدخول: كلمة مرور لكل شعبة + تاريخ انتهاء للمنصة
// ملاحظة: هذه حماية رادعة (تمنع الانتشار العشوائي) وليست حماية أمنية كاملة.
// لتغيير كلمة مرور شعبة: استبدل البصمة (hash) الخاصة بها. يُطلب من طلاب تلك الشعبة إدخال الكلمة الجديدة تلقائيًا.

export const EXPIRES = new Date('2027-01-06T23:59:59+03:00'); // نهاية يوم 6 يناير 2027 بتوقيت السعودية

const SECTIONS = {
  "25": "efb58cd866c701aeb8209eb672da088bfba57975b850a4ad8279a135c4ab20df",
  "27": "446ccaae8a633a10c09ea116b7cfa31aa7b8aca07fd9cea435dc76c547e6af1d",
  "28": "11bf97c9da22690ff851d0d98aa8f411171052580b52175af7e39208901a53dc",
  "29": "568a237777a2e1c8d0c161351402248a9eaf42b08f79474e070096b09a4c6eca",
  "30": "4597d1f0751e6b144d33bb53dec8292d9c6e6fd413a72a2e6b57b11fbba8b4be",
  "guest": "2a4a1fb4e8cdce31140a4484c7c4f5377e0d104fe7fc6c36eb1729284bad8621",
  "trainer": "929e3f5008ba2f096e6e8d9bdabcecd722dfc20906815e12067292da9efc10f5"
};

// دخول الشعب مفتوح بدون كلمة مرور (المدرب يبقى بكلمته). اجعلها false لإرجاع كلمات المرور:
// عندها يُطلب من كل طالب دخل وقت الفتح إدخال كلمة شعبته.
const OPEN_SECTIONS = false;
const OPEN_MARK = 'open';

const KEY = 'riyad101:access:v1';
const NAME = 'riyad101:student-name';
const getName = () => { try { return localStorage.getItem(NAME) || ''; } catch { return ''; } };
const cleanName = v => v.trim().replace(/\s+/g, ' ').slice(0, 60);
const validName = v => cleanName(v).split(' ').length >= 2 && cleanName(v).length >= 5;

async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function saved() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}

// كلمة سر الشعبة تُحفظ على جهاز الطالب لفتح درجاته (درجات كل شعبة مشفّرة بكلمتها)
const GK = 'riyad101:grades-pw';
export const gradesPw = () => { try { const v = JSON.parse(localStorage.getItem(GK) || 'null'); return v && v.s === currentSection() ? v.p : ''; } catch { return ''; } };
export async function setGradesPw(sec, pw) {
  pw = String(pw).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  if (!SECTIONS[sec] || SECTIONS[sec] !== await sha(`riyad101:${sec}:${pw}`)) return false;
  try { localStorage.setItem(GK, JSON.stringify({ s: sec, p: pw })); } catch { /* */ }
  return true;
}

export function currentSection() { return saved()?.section || null; }
export const isTrainer = () => currentSection() === 'trainer';
// زائر (زميل يستعرض المنصة): لا يرى بيانات الطلاب، ولا تُرسل محاولاته، ولا يدخل الاختبار الرسمي
export const isGuest = () => currentSection() === 'guest';
export const GUEST_UNTIL = new Date('2026-12-17T23:59:59+03:00');

const shell = inner => `<div style="min-height:100vh;display:grid;place-items:center;padding:24px">
  <div class="card" style="max-width:420px;width:100%;text-align:center">
    <div style="font-size:42px;font-weight:700;color:var(--accent,#2e7d5b)">∑</div>
    <h1 style="margin:4px 0 2px">رياضيات 101</h1>
    <p class="muted small" style="margin-top:0">الرياضيات للكليات التقنية</p>${inner}</div></div>`;

export function signOut() { try { localStorage.removeItem(KEY); localStorage.removeItem('riyad101:grades-pw'); } catch {} if (/github\.io$/.test(location.hostname)) { location.hash = '#/'; location.reload(); } else location.href = '/__logout'; }

/** يعيد true إذا سُمح بالدخول، وإلا يعرض شاشة القفل وينتظر */
export async function gate() {
  const page = document.body;
  if (Date.now() > EXPIRES.getTime()) {
    page.innerHTML = shell('<h2>انتهت صلاحية المنصة</h2><p>انتهت فترة إتاحة المنصة لهذا الفصل التدريبي. تواصل مع مدرب المقرر.</p>');
    return false;
  }
  const s = saved();
  if (s?.section === 'guest' && (Date.now() > GUEST_UNTIL.getTime() || !SECTIONS.guest)) { try { localStorage.removeItem(KEY); } catch {} return gate(); }
  if (s && (SECTIONS[s.section] === s.hash || (OPEN_SECTIONS && s.hash === OPEN_MARK && s.section !== 'trainer' && SECTIONS[s.section]))) {
    if (s.section === 'trainer' || s.section === 'guest' || getName()) return true;
    return askNameOnly(page); // طالب داخل من قبل ولم يكتب اسمه
  }

  const hidden = [...page.children];
  hidden.forEach(c => { c.dataset.gateHidden = c.hidden ? '1' : ''; c.hidden = true; });
  const box = document.createElement('div');
  box.innerHTML = shell(`
    <form id="gateForm" style="text-align:right;margin-top:12px">
      ${s ? '<div class="fb fb-warn" style="margin-bottom:10px">تغيّرت كلمة مرور شعبتك. اطلب الكلمة الجديدة من المدرب.</div>' : ''}
      <label class="small"><b>الشعبة</b> <span class="muted">(أو «المدرب»)</span></label>
      <select id="gSec" class="ans-in" style="width:100%;margin:4px 0 12px;padding:10px;font:inherit" required>
        <option value="">اختر شعبتك</option>
        ${Object.keys(SECTIONS).map(k => `<option value="${k}" ${s?.section === k ? 'selected' : ''}>${k === 'trainer' ? 'المدرب' : k === 'guest' ? 'زائر (استعراض بدون كلمة مرور)' : 'شعبة ' + k}</option>`).join('')}
      </select>
      <div id="gNameWrap">
        <label class="small"><b>الاسم الثلاثي</b></label>
        <input id="gName" class="ans-in" autocomplete="name" value="${esc(getName())}" placeholder="مثال: محمد أحمد علي" style="width:100%;margin:4px 0 12px;padding:10px;font:inherit">
      </div>
      <div id="gPwWrap">
      <label class="small"><b>كلمة المرور</b></label>
      <input id="gPw" class="ans-in" type="password" autocomplete="off" style="width:100%;margin:4px 0 12px;padding:10px;font:inherit;direction:ltr;text-align:center">
      </div>
      <div id="gMsg"></div>
      <button class="btn btn-primary" style="width:100%" type="submit">دخول</button>
      ${OPEN_SECTIONS ? '' : '<p class="muted small" style="margin-top:12px;text-align:center">كلمة المرور خاصة بشعبتك، لا تشاركها مع غيرك.</p>'}
    </form>`);
  page.appendChild(box);
  const secSel = box.querySelector('#gSec'), nameWrap = box.querySelector('#gNameWrap');
  const pwWrap = box.querySelector('#gPwWrap');
  const syncName = () => { nameWrap.hidden = ['trainer', 'guest'].includes(secSel.value); pwWrap.hidden = secSel.value === 'guest' || (OPEN_SECTIONS && secSel.value !== 'trainer'); };
  secSel.addEventListener('change', syncName); syncName();

  return new Promise(resolve => {
    box.querySelector('#gateForm').addEventListener('submit', async e => {
      e.preventDefault();
      const sec = box.querySelector('#gSec').value;
      const nm = box.querySelector('#gName').value;
      if (!['trainer', 'guest'].includes(sec) && !validName(nm)) { box.querySelector('#gMsg').innerHTML = '<div class="fb fb-warn" style="margin-bottom:10px">اكتب اسمك الثنائي أو الثلاثي.</div>'; return; }
      if (!sec) { box.querySelector('#gMsg').innerHTML = '<div class="fb fb-warn" style="margin-bottom:10px">اختر شعبتك.</div>'; return; }
      if (sec === 'guest') { // الزائر يدخل بدون كلمة مرور (لا يرى بيانات الطلاب)
        if (Date.now() > GUEST_UNTIL.getTime()) { box.querySelector('#gMsg').innerHTML = '<div class="fb fb-warn" style="margin-bottom:10px">انتهت صلاحية دخول الزائر.</div>'; return; }
        localStorage.setItem(KEY, JSON.stringify({ section: 'guest', hash: SECTIONS.guest, at: Date.now() }));
        box.remove();
        hidden.forEach(c => { c.hidden = c.dataset.gateHidden === '1'; delete c.dataset.gateHidden; });
        resolve(true); return;
      }
      if (OPEN_SECTIONS && !['trainer', 'guest'].includes(sec) && SECTIONS[sec]) {
        localStorage.setItem(KEY, JSON.stringify({ section: sec, hash: OPEN_MARK, at: Date.now() }));
        localStorage.setItem(NAME, cleanName(nm));
        box.remove();
        hidden.forEach(c => { c.hidden = c.dataset.gateHidden === '1'; delete c.dataset.gateHidden; });
        resolve(true); return;
      }
      const pw = box.querySelector('#gPw').value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      const h = await sha(`riyad101:${sec}:${pw}`);
      if (SECTIONS[sec] && SECTIONS[sec] === h) {
        if (sec === 'guest' && Date.now() > GUEST_UNTIL.getTime()) { box.querySelector('#gMsg').innerHTML = '<div class="fb fb-warn" style="margin-bottom:10px">انتهت صلاحية دخول الزائر.</div>'; return; }
        localStorage.setItem(KEY, JSON.stringify({ section: sec, hash: h, at: Date.now() }));
        if (!['trainer', 'guest'].includes(sec)) { localStorage.setItem(NAME, cleanName(nm)); try { localStorage.setItem(GK, JSON.stringify({ s: sec, p: pw })); } catch { /* */ } }
        import('./stats.js').then(m => m.statEvent(`login-section-${sec}`, `تسجيل دخول جديد — شعبة ${sec}`)).catch(() => {});
        box.remove();
        hidden.forEach(c => { c.hidden = c.dataset.gateHidden === '1'; delete c.dataset.gateHidden; });
        resolve(true);
      } else {
        box.querySelector('#gMsg').innerHTML = '<div class="fb fb-warn" style="margin-bottom:10px">كلمة المرور غير صحيحة لهذه الشعبة.</div>';
      }
    });
  });
}

/** طالب مسجل دخوله من قبل بدون اسم: يكتب اسمه مرة واحدة */
function askNameOnly(page) {
  const hidden = [...page.children];
  hidden.forEach(c => { c.dataset.gateHidden = c.hidden ? '1' : ''; c.hidden = true; });
  const box = document.createElement('div');
  box.innerHTML = shell(`<form id="nameOnly" style="text-align:right;margin-top:12px">
      <p class="small">أصبح تسجيل الدخول يتطلب اسمك، ليتابع المدرب تدريبك. اكتبه مرة واحدة.</p>
      <label class="small"><b>الاسم الثلاثي</b></label>
      <input id="gName" class="ans-in" autocomplete="name" placeholder="مثال: محمد أحمد علي" style="width:100%;margin:4px 0 12px;padding:10px;font:inherit" required>
      <div id="gMsg"></div>
      <button class="btn btn-primary" style="width:100%">متابعة</button></form>`);
  page.appendChild(box);
  return new Promise(resolve => {
    box.querySelector('#nameOnly').addEventListener('submit', e => {
      e.preventDefault();
      const nm = box.querySelector('#gName').value;
      if (!validName(nm)) { box.querySelector('#gMsg').innerHTML = '<div class="fb fb-warn" style="margin-bottom:10px">اكتب اسمك الثنائي أو الثلاثي.</div>'; return; }
      localStorage.setItem(NAME, cleanName(nm));
      box.remove();
      hidden.forEach(c => { c.hidden = c.dataset.gateHidden === '1'; delete c.dataset.gateHidden; });
      resolve(true);
    });
  });
}

const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
