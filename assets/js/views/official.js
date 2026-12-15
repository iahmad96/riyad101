// الاختبار الرسمي (في القاعة من جوال الطالب)
import { COURSE, ALL_LESSONS, SKILLS, esc, md, icon } from './_shared.js';
import { buildExamSet } from '../engine/bank.js';
import { renderQuestion, grade } from '../engine/runner.js';
import { fmtTime, toast, ask, shuffle } from '../core/util.js';
import { currentSection, isTrainer } from '../core/gate.js';
import { answerMd } from '../core/checker.js';
import { toMcq } from '../engine/to-mcq.js';
import { recordAttempt, getName, isPending, flush } from '../core/attempts.js';
import { syncClock, clockFresh, serverNow, now } from '../core/clock.js';
import { OFFICIAL, MAKEUP } from '../../../content/official.js';

// هل الطالب الحالي له اختبار بديل؟ (يُحسب عند تحميل الصفحة: الاسم والشعبة من جهازه)
const mkNorm = t => String(t || '').replace(/[\u200e\u200f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const mkEnds = t => { const w = mkNorm(t).split(' '); return w[0] + '|' + w[w.length - 1]; };
const IS_MAKEUP = (() => {
  try {
    if (!MAKEUP || Date.now() > Date.parse(MAKEUP.until) + 2 * 3600e3) return false;
    const sec = JSON.parse(localStorage.getItem('riyad101:access:v1') || 'null')?.section || '';
    const me = localStorage.getItem('riyad101:student-name') || '';
    return (MAKEUP.names[sec] || []).some(n => mkNorm(n) === mkNorm(me) || mkEnds(n) === mkEnds(me));
  } catch { return false; }
})();
const X = IS_MAKEUP ? { ...OFFICIAL, id: MAKEUP.id, title: MAKEUP.title, units: MAKEUP.units, lessons: MAKEUP.lessons, exclude: MAKEUP.exclude || [], retake: null, resit: {}, hold: [], makeup: true } : OFFICIAL;

const KEY = `riyad101:official:${X.id}`;
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
// التاريخ والوقت بتوقيت السعودية للحظة ms (من وقت الخادم عند فتح الاختبار، لا من ساعة الجوال)
export const todayKSA = (ms = now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(ms));
export const nowHM = (ms = now()) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
const pad = t => (t.length === 4 ? '0' + t : t);
export const resitOf = sec => (X.resit || {})[sec] || null;
export const winOf = sec => { const w = resitOf(sec)?.window || (X.windows || {})[sec]; return w && w[0] && w[1] ? [pad(w[0]), pad(w[1])] : null; };
export const timeLabel = t => { const [h, m] = t.split(':').map(Number); const h12 = h % 12 || 12; return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; };
export const winLabel = sec => { const w = winOf(sec); return w ? `من ${timeLabel(w[0])} إلى ${timeLabel(w[1])}` : ''; };
export const dayLabel = d => { const dt = new Date(d + 'T12:00:00+03:00'); return `${DAYS[dt.getUTCDay()]} ${dt.getUTCDate()} ${['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][dt.getUTCMonth()]}`; };
// إعادة الاختبار لطلاب محددين بالاسم (يقرره المدرب)، بحفظ منفصل حتى لا تمنعها المحاولة الأولى
const norm = t => String(t || '').replace(/[\u200e\u200f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
// مطابقة مرنة: تتجاهل الهمزات والمسافات وتكرار الياء، وتقبل تطابق الاسم الأول والأخير
const loose = t => norm(t).replace(/يي/g, 'ي').replace(/\s+/g, '');
const ends = t => { const w = norm(t).split(' '); return w.length > 1 ? loose(w[0]) + '|' + loose(w[w.length - 1]) : loose(t); };
const RC = 'riyad101:official:retake-ok';
const codeOk = () => { try { return !!X.retake?.codeHash && localStorage.getItem(RC) === X.retake.codeHash; } catch { return false; } };
async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
// نموذج رمز الإعادة: يعطيه المدرب للطالب بنفسه
const retakeForm = () => X.retake?.codeHash && now() < Date.parse(X.retake.until) ? `<div class="card"><h3 style="margin-top:0">إعادة الاختبار</h3><p class="small muted">إذا أعطاك المدرب رمز إعادة، اكتبه هنا.</p><div class="row"><input id="rcode" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="رمز الإعادة" style="flex:1"><button class="btn btn-primary" id="rgo">تأكيد</button></div></div>` : '';
function bindRetake(el) {
  el.querySelector('#rgo')?.addEventListener('click', async () => {
    const v = el.querySelector('#rcode').value.trim().toLowerCase();
    const h = await sha('riyad101:retake:' + v);
    if (h !== X.retake.codeHash) { toast('الرمز غير صحيح', 'error'); return; }
    try { localStorage.setItem(RC, h); } catch { /* */ }
    toast('تم. تقدر تبدأ الإعادة الآن'); render(el, []);
  });
}
export const isRetake = () => {
  if (!X.retake) return false;
  // من بدأ الإعادة قبل الإغلاق يكملها ويسلّمها حتى لو انتهى وقت الإعادة (لا تضيع محاولته)
  try { if (JSON.parse(localStorage.getItem(KEY + (resitOf(currentSection()) ? ':resit2' : ':retake')) || 'null')?.started) return true; } catch { /* */ }
  if (now() >= Date.parse(X.retake.until)) return false;
  if (codeOk()) return true;
  const me = getName(), list = X.retake.names[currentSection()] || [];
  return list.some(n => loose(n) === loose(me)) || list.some(n => ends(n) === ends(me));
};
// في يوم إعادة الشعبة: من أُعيد له (إعادة ثانية) يأخذ مفتاحًا جديدًا فيبدأ محاولة جديدة
const key = () => (resitOf(currentSection()) ? KEY + (isRetake() ? ':resit2' : ':resit') : isRetake() ? KEY + ':retake' : KEY);
const load = () => { try { return JSON.parse(localStorage.getItem(key()) || 'null'); } catch { return null; } };
const save = s => { try { localStorage.setItem(key(), JSON.stringify(s)); } catch { /* */ } };

/** حالة الاختبار للطالب الحالي: none | soon | open | closed | done | active */
export function officialStatus() {
  if (!X.ACTIVE) return { st: 'none' };
  const sec = currentSection(), day = resitOf(sec)?.day || X.days[sec];
  if (!day) return { st: 'none' };
  const s = load();
  if (s?.submitted) return { st: 'done', day, s };
  if (s?.started) return { st: 'active', day, s };
  // فتح الاختبار يعتمد على وقت الخادم فقط: تغيير ساعة الجوال لا يفتحه قبل موعده
  const ms = clockFresh() ? serverNow() : null;
  if (ms == null) return { st: 'noclock', day };
  if (X.makeup) return now() < Date.parse(MAKEUP.until) ? { st: 'open', day, retake: true } : { st: 'closed', day };
  if (!resitOf(sec) && isRetake()) return { st: 'open', day, retake: true };
  const t = todayKSA(ms);
  if (t < day) return { st: 'soon', day };
  if (t > day) return { st: 'closed', day };
  if ((X.hold || []).includes(sec)) return { st: 'soon', day, today: true, hold: true };
  const w = winOf(sec);
  if (w) { const n = nowHM(ms); if (n < w[0]) return { st: 'soon', day, today: true }; if (n >= w[1]) return { st: 'closed', day }; }
  return { st: 'open', day };
}

function buildExam() {
  const skills = [...X.units.flatMap(u => Object.values(SKILLS).filter(s => s.unit === u).map(s => s.id)),
    ...X.lessons.flatMap(l => ALL_LESSONS.find(x => x.id === l)?.skills || [])].filter(id => !(X.exclude || []).includes(id));
  const qs = buildExamSet({ skills, count: X.count, mix: { 1: X.levels[1] * 100, 2: X.levels[2] * 100, 3: X.levels[3] * 100 } });
  return X.allMcq ? qs.map(toMcq) : qs;
}

let timerId = null, unbind = null;
function cleanup() { clearInterval(timerId); timerId = null; unbind?.(); unbind = null; }

/** حالة الاختبار بعد قياس الوقت من الخادم (للصفحة الرئيسية) */
export async function officialStatusSynced() { await syncClock(); return officialStatus(); }

export async function render(el, _p, params = {}) {
  cleanup();
  if (!isTrainer() && !clockFresh()) {
    el.innerHTML = '<div class="card"><p class="muted">جارٍ التحقق من وقت الاختبار…</p></div>';
    await syncClock();
  }
  return draw(el, _p, params);
}

function draw(el, _p, params = {}) {
  cleanup();
  const preview = isTrainer();
  const S = preview ? { st: 'open', day: X.days['25'] } : officialStatus();
  const head = `<div class="page-head"><h1>${icon('clock')} الاختبار الرسمي</h1><p class="muted">${esc(X.title)}</p></div>`;
  if (S.st === 'noclock') {
    el.innerHTML = head + '<div class="card"><h2>تعذّر التحقق من وقت الاختبار</h2><p>تأكد أنك متصل بالإنترنت (باقة أو شبكة)، ثم اضغط «حاول مرة أخرى».</p><button class="btn btn-primary" id="clockRetry">حاول مرة أخرى</button></div>';
    el.querySelector('#clockRetry').addEventListener('click', async () => { await syncClock({ force: true }); draw(el, []); });
    return cleanup;
  }
  if (S.st === 'none') { el.innerHTML = head + '<div class="card"><p class="muted">لا يوجد اختبار رسمي حاليًا.</p></div>'; return cleanup; }
  if (S.st === 'soon') { el.innerHTML = head + `<div class="card"><h2>موعد اختبارك: ${S.today ? 'اليوم' : dayLabel(S.day)}${winOf(currentSection()) ? ' ' + winLabel(currentSection()) : ''}</h2><p>الاختبار <b>في القاعة</b> خلال المحاضرة، من جوالك عبر المنصة. احضر وجوالك مشحون ومعك إنترنت. ${S.hold ? '<b>انتظر حتى يأذن المدرب، ثم حدّث الصفحة.</b>' : S.today ? 'يفتح الاختبار هنا في وقته.' : 'استعد من التدريبات ودفتر الأخطاء.'}</p></div>`; return cleanup; }
  if (S.st === 'closed') { el.innerHTML = head + `<div class="card"><h2>انتهى موعد الاختبار</h2><p>كان الاختبار يوم ${dayLabel(S.day)}${winOf(currentSection()) ? ' ' + winLabel(currentSection()) : ''}. تواصل مع المدرب إن كان لديك عذر.</p></div>` + retakeForm(); bindRetake(el); return cleanup; }
  if (S.st === 'done') { doneHTML(el, S.s); if (!isRetake()) { el.insertAdjacentHTML('beforeend', retakeForm()); bindRetake(el); } return cleanup; }
  if (S.st === 'active') { exam(el, S.s, false); return cleanup; }

  // صفحة التعليمات والتعهد
  el.innerHTML = head + `
    ${preview ? '<div class="notice">معاينة المدرب: تقدر تجرب الاختبار بأي وقت، ولن تُسجل محاولتك.</div>' : ''}
    <div class="card">
      <h2>قبل أن تبدأ</h2>
      <ul class="dots" style="line-height:2">
        <li><b>${X.count}</b> سؤالًا في <b>${X.minutes}</b> دقيقة، والوقت يبدأ عند الضغط على «ابدأ».</li>
        <li>${X.allMcq ? 'كل الأسئلة <b>اختيار من متعدد</b>. ' : ''}سؤال واحد في كل مرة، ${X.allowBack ? 'و<b>تقدر ترجع</b> للأسئلة السابقة وتعدّل إجاباتك قبل التسليم.' : '<b>ولا يمكن الرجوع</b> للسؤال السابق.'}</li>
        ${X.oneHint ? '<li>لك <b>تلميح واحد في كل سؤال</b> (زر «تلميح» تحت السؤال).</li>' : ''}
        <li><b>محاولة واحدة فقط.</b> إغلاق الصفحة لا يوقف الوقت، وعند العودة تكمل من حيث توقفت.</li>
        ${X.maxLeaves ? `<li style="color:var(--bad)"><b>الخروج من صفحة الاختبار يُسجَّل</b> (تبديل التطبيق، فتح إشعار أو اتصال، سحب مركز الإشعارات، الضغط على زر القفل). <b>عند الخروج رقم ${X.maxLeaves} يُسلَّم اختبارك تلقائيًا.</b> نوم الشاشة وحده لا يُحتسب خروجًا. قبل أن تبدأ: فعّل «عدم الإزعاج».</li>` : ''}
        <li>لا توجد تلميحات ولا حلول أثناء الاختبار.</li>
        <li>أسئلتك مختلفة عن أسئلة زملائك.</li>
        <li>قد يطلب منك المدرب في المحاضرة حل سؤال مشابه أمامه للتحقق.</li>
      </ul>
      ${preview ? '' : `<p class="small">الاسم: <b>${esc(getName() || '—')}</b> · شعبة ${esc(currentSection())}</p>`}
      <label class="row" style="gap:8px;align-items:flex-start;margin:12px 0"><input type="checkbox" id="pledge" style="margin-top:6px"><span>أتعهد بأن أحل الاختبار بنفسي، دون مساعدة من أي شخص أو من الذكاء الاصطناعي أو أي أداة أخرى.</span></label>
      <button class="btn btn-primary" id="go" disabled>ابدأ الاختبار</button>
    </div>`;
  const pl = el.querySelector('#pledge'), go = el.querySelector('#go');
  pl.addEventListener('change', () => { go.disabled = !pl.checked; });
  go.addEventListener('click', async () => {
    if (!(await ask(`سيبدأ الاختبار الآن ومدته ${X.minutes} دقيقة. هل أنت مستعد؟`, { ok: 'ابدأ' }))) return;
    if (!preview) {
      // تحقق أخير من وقت الخادم لحظة البدء
      if (!(await syncClock({ force: true }))) { toast('تعذّر التحقق من الوقت. تأكد من الإنترنت ثم حاول مرة أخرى.', 'error'); return; }
      if (officialStatus().st !== 'open') { draw(el, []); return; }
    }
    const t0 = now();
    const s = { started: t0, end: t0 + X.minutes * 60000, qs: buildExam(), vals: [], cur: 0, leaves: 0, awayMs: 0, pledge: true };
    if (!preview) save(s);
    exam(el, s, preview);
  });
  return cleanup;
}

function exam(el, s, preview) {
  const persist = () => { if (!preview) save(s); };
  // رصد الخروج من الصفحة
  const MAX = X.maxLeaves || 0; // عند هذا العدد من الخروج يُسلَّم الاختبار تلقائيًا (0 = بدون)
  let done = false;
  // إبقاء الشاشة مضاءة أثناء الاختبار حتى لا ينام الجوال (Screen Wake Lock)
  let wake = null;
  const keepAwake = async () => { try { if ('wakeLock' in navigator && !document.hidden && !done) wake = await navigator.wakeLock.request('screen'); } catch { /* غير مدعوم */ } };
  const releaseAwake = () => { try { wake?.release(); } catch { /* */ } wake = null; };
  // نوم الشاشة لا يُحتسب خروجًا: إذا لم يلمس الطالب الشاشة 25 ثانية قبل الاختفاء نعدّه سكونًا
  const IDLE_MS = 25000;
  let lastTouch = Date.now();
  const touched = () => { lastTouch = Date.now(); };
  ['pointerdown', 'touchstart', 'keydown', 'input', 'scroll'].forEach(ev => document.addEventListener(ev, touched, { passive: true, capture: true }));
  const onHide = () => {
    if (done) return;
    el.classList.add('exam-away');
    if (s.hiddenSince) return;
    s.hiddenSince = Date.now();
    s.sleeping = Date.now() - lastTouch >= IDLE_MS;
    if (s.sleeping) s.sleeps = (s.sleeps || 0) + 1; else s.leaves++;
    persist();
  };
  const onShow = () => {
    if (done) return;
    el.classList.remove('exam-away'); touched(); keepAwake();
    if (s.hiddenSince) {
      if (!s.sleeping) s.awayMs += Date.now() - s.hiddenSince;
      s.hiddenSince = 0; s.sleeping = false; persist();
      if (MAX && s.leaves >= MAX) { submit('leaves'); return; }
      warn();
    }
  };
  const vis = () => (document.hidden ? onHide() : onShow());
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('blur', onHide); window.addEventListener('focus', onShow);
  unbind = () => {
    document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', onHide); window.removeEventListener('focus', onShow);
    ['pointerdown', 'touchstart', 'keydown', 'input', 'scroll'].forEach(ev => document.removeEventListener(ev, touched, { capture: true }));
    releaseAwake();
  };
  keepAwake();

  // عودة بعد إغلاق الصفحة أثناء الاختبار: تُحسب خروجًا واحدًا (إن لم يُحسب عند الإغلاق)
  if (s.resumedOnce) {
    if (s.hiddenSince) { s.awayMs += Date.now() - s.hiddenSince; s.hiddenSince = 0; } else s.leaves++;
  }
  s.resumedOnce = true; persist();

  // علامة مائية باسم الطالب وشعبته (تكشف مصدر أي صورة تنتشر)
  const wmText = preview ? 'معاينة المدرب' : `${getName() || ''} · شعبة ${currentSection() || ''}`;
  const wmSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="150"><text x="130" y="80" text-anchor="middle" transform="rotate(-25 130 75)" font-family="IBM Plex Sans Arabic, sans-serif" font-size="15" fill="#64748b" fill-opacity="0.16">${wmText.replace(/[<&>"]/g, '')}</text></svg>`;
  const wm = `<div class="exam-wm" aria-hidden="true" style="background-image:url('data:image/svg+xml;charset=utf-8,${encodeURIComponent(wmSvg)}')"></div>`;

  el.innerHTML = wm + `
    <div class="exam-bar"><b>الاختبار الرسمي</b><span class="spacer"></span><span class="muted small">الوقت المتبقي</span><span class="timer">--:--</span></div>
    <div id="warn"></div>
    <div class="bar" style="margin:8px 0"><i id="prog"></i></div>
    <div class="qslot"></div>
    <div class="row" style="margin-top:12px">${X.allowBack ? '<button class="btn" id="pv">→ السابق</button>' : ''}<span class="muted small" id="cnt" style="margin-inline:8px"></span><span class="spacer"></span><button class="btn btn-primary" id="nx"></button></div>`;
  const slot = el.querySelector('.qslot'), timer = el.querySelector('.timer'), nx = el.querySelector('#nx');
  // تحذير ظاهر بعد كل خروج، والتسليم التلقائي عند الخروج رقم MAX
  const warn = () => {
    const w = el.querySelector('#warn'); if (!w) return;
    if (!s.leaves) { w.innerHTML = ''; return; }
    w.innerHTML = `<div class="fb fb-bad" style="margin:8px 0">⚠️ خرجت من صفحة الاختبار، وتم تسجيل ذلك عند المدرب (مرة ${s.leaves}${MAX ? ' من ' + MAX : ''}).${MAX ? ` <b>عند الخروج رقم ${MAX} يُسلَّم اختبارك تلقائيًا.</b>` : ''}${preview ? ' (معاينة المدرب)' : ''}</div>`;
  };
  const show = () => {
    const i = s.cur;
    renderQuestion(slot, s.qs[i], { mode: 'sim', number: i + 1, value: s.vals[i] ?? null, onChange: v => { s.vals[i] = v; persist(); },
      oneHint: !!X.oneHint, hintUsed: !!(s.hintsUsed || {})[i], onHint: () => { s.hintsUsed = { ...(s.hintsUsed || {}), [i]: 1 }; persist(); } });
    el.querySelector('#cnt').textContent = `السؤال ${i + 1} من ${s.qs.length}`;
    el.querySelector('#prog').style.width = `${(i / s.qs.length) * 100}%`;
    nx.textContent = i < s.qs.length - 1 ? 'التالي ←' : 'تسليم الاختبار';
    const pv = el.querySelector('#pv'); if (pv) pv.disabled = i === 0;
  };
  el.querySelector('#pv')?.addEventListener('click', () => { if (s.cur > 0) { s.cur--; persist(); show(); } });
  const submit = auto => {
    if (done) return; done = true;
    cleanup();
    el.classList.remove('exam-away');
    if (auto === 'leaves') s.autoReason = 'leaves';
    el.querySelector('.exam-wm')?.remove();
    const results = s.qs.map((q, i) => grade(q, s.vals[i]));
    const correct = results.filter(r => r.ok).length, total = s.qs.length;
    s.submitted = now();
    s.result = { correct, total, pct: Math.round(correct / total * 100) };
    if (preview) { previewReview(el, s, results, correct, total); return; }
    s.receipt = recordAttempt({ kind: 'الاختبار الرسمي', topic: (resitOf(currentSection()) ? X.title + (isRetake() ? ' (إعادة الشعبة · إعادة ثانية)' : ' (إعادة الشعبة)') : isRetake() ? X.title + ' (إعادة)' : X.title) + (auto === 'leaves' ? ' · سُلّم تلقائيًا بسبب الخروج' : '') + (X.oneHint ? ` · تلميحات: ${Object.keys(s.hintsUsed || {}).length}` : ''), correct, total, secs: (s.submitted - s.started) / 1000, leaves: s.leaves, away: Math.round(s.awayMs / 1000) });
    save(s); // نحتفظ بالأسئلة والإجابات في جهاز الطالب لمراجعتها بعد انتهاء اختبار كل الشعب
    if (auto === 'leaves') toast('تم تسليم اختبارك تلقائيًا بسبب تكرار الخروج من الصفحة', 'error');
    else if (auto) toast('انتهى الوقت وتم تسليم الاختبار تلقائيًا');
    render(el, []);
  };
  nx.addEventListener('click', async () => {
    const i = s.cur, blank = grade(s.qs[i], s.vals[i]).blank;
    if (i < s.qs.length - 1) {
      if (!X.allowBack && blank && !(await ask('لم تُجب عن هذا السؤال، ولن تستطيع الرجوع إليه. هل تنتقل للتالي؟', { ok: 'انتقل' }))) return;
      s.cur++; persist(); show();
    } else {
      const left = s.qs.filter((q, k) => grade(q, s.vals[k]).blank).length;
      if (await ask(`${left ? `باقي ${left} سؤال بدون إجابة. ` : ''}تسليم الاختبار الآن؟ لا يمكن التعديل بعد التسليم.`, { ok: 'تسليم' })) submit(false);
    }
  });
  // المؤقت بوقت الخادم: إرجاع ساعة الجوال لا يزيد وقت الاختبار (ويُعاد القياس كل دقيقة)
  const tick = () => { if (!preview && !clockFresh()) syncClock(); const left = (s.end - now()) / 1000; timer.textContent = fmtTime(Math.max(0, left)); timer.classList.toggle('low', left < 60); if (left <= 0) submit(true); };
  timerId = setInterval(tick, 1000); tick();
  if (now() < s.end) {
    if (MAX && s.leaves >= MAX) { submit('leaves'); return; } // رجع بعد إغلاق الصفحة وتجاوز الحد
    warn(); show();
  }
}


// مراجعة المعاينة (للمدرب فقط): كل سؤال مع إجابتك والإجابة الصحيحة والحل
function yourAns(q, v) {
  const t = q.ans.type;
  if (v == null || v === '' || (Array.isArray(v) && v.flat().every(x => String(x ?? '').trim() === ''))) return 'بدون إجابة';
  if (t === 'mcq') return answerMd({ type: 'mcq', options: q.ans.options, correct: v });
  if (t === 'matrix' && Array.isArray(v)) return `$\\begin{bmatrix}${v.map(r => r.map(x => x || '?').join('&')).join('\\\\')}\\end{bmatrix}$`;
  if (t === 'fields' && Array.isArray(v)) return q.ans.fields.map((f, i) => `${f.label}: ${v[i] || '—'}`).join('، ');
  return esc(String(v));
}
function previewReview(el, s, results, correct, total) {
  el.innerHTML = `<div class="card" style="text-align:center"><h2>انتهت المعاينة</h2><p style="font-size:1.2rem">النتيجة: <b>${correct}</b> من ${total}</p><p class="muted small">مرات الخروج: ${s.leaves} (لا يراها الطالب). الطالب يرى مراجعة أسئلته بعد انتهاء اختبار كل الشعب.</p><a class="btn" href="#/official">إعادة المعاينة</a></div>
    <div class="card"><div id="rev"></div></div>`;
  reviewList(el.querySelector('#rev'), s, results);
  window.scrollTo(0, 0);
}
function reviewList(box, s, results) {
  box.innerHTML = `<div class="row"><h2 style="margin:0">مراجعة الأسئلة</h2><span class="spacer"></span><button type="button" class="btn btn-sm" id="onlyWrong">الأخطاء فقط</button></div><div id="sols"></div>`;
  const el = box;
  const sols = box.querySelector('#sols');
  const draw = onlyWrong => {
    sols.innerHTML = s.qs.map((q, i) => {
      const r = results[i];
      if (onlyWrong && r.ok) return '';
      return `<div class="qcard ${r.ok ? 'is-ok' : 'is-bad'}" style="margin-top:12px"><div class="qhead"><span class="qnum">${i + 1}</span><span class="chips"><span class="chip ${r.ok ? 'chip-ok' : 'chip-bad'}">${r.ok ? 'صحيحة' : r.blank ? 'بدون إجابة' : 'خاطئة'}</span><span class="chip">${esc(q.skillName || '')}</span></span></div>
        <div class="qprompt">${md(q.prompt)}</div>${q.visual ? `<div class="qvisual">${q.visual}</div>` : ''}
        ${r.ok ? '' : `<p>إجابتك: ${md(yourAns(q, s.vals[i]))}</p>`}
        <p class="final">الإجابة الصحيحة: ${md(answerMd(q.ans))}</p>
        ${(q.solution || []).length ? `<details><summary>الحل التفصيلي</summary><ol class="steps">${q.solution.map(x => `<li>${md(x)}</li>`).join('')}</ol></details>` : ''}</div>`;
    }).join('') || '<p class="muted">لا توجد أخطاء 👏</p>';
  };
  draw(false);
  let ow = false;
  el.querySelector('#onlyWrong').addEventListener('click', e => { ow = !ow; e.target.textContent = ow ? 'كل الأسئلة' : 'الأخطاء فقط'; draw(ow); });
}
// تفتح المراجعة للطلاب بعد انتهاء آخر شعبة
const reviewOpenAt = () => {
  const ends = Object.entries(X.days).map(([sec, d]) => { const w = winOf(sec); return new Date(`${d}T${w ? w[1] : '23:59'}:00+03:00`).getTime(); });
  return Math.max(...ends) + 10 * 60000;
};
const fmtWhen = ms => new Intl.DateTimeFormat('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));

// صفحة «تم التسليم» مع الدرجة وإيصال يمكن تصويره
function doneHTML(el, s) {
  const r = s.result, mins = Math.max(1, Math.round((s.submitted - s.started) / 60000));
  const when = new Intl.DateTimeFormat('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(s.submitted));
  const pend = s.receipt && isPending(s.receipt);
  const msg = r.pct >= 90 ? 'أداء ممتاز، أحسنت!' : r.pct >= 75 ? 'أداء جيد جدًا.' : r.pct >= 60 ? 'أداء جيد، وتقدر تتحسن بالتدريب.' : 'راجع الدروس وتدرّب على أخطائك، وتقدر تتحسن.';
  el.innerHTML = `${s.autoReason === 'leaves' ? '<div class="fb fb-bad" style="margin-bottom:10px">سُلّم اختبارك تلقائيًا بسبب تكرار الخروج من صفحة الاختبار.</div>' : ''}
    <div class="card done-card">
      <div class="done-check">✓</div>
      <h1 style="margin:6px 0 2px">تم تسليم الاختبار</h1>
      <p class="muted" style="margin:0 0 16px">${esc(X.title)}</p>
      <div class="ring" style="--p:${r.pct};margin:0 auto"><span>${r.pct}%</span></div>
      <p style="font-size:1.25rem;margin:12px 0 4px">درجتك: <b>${r.correct}</b> من ${r.total}</p>
      <p class="muted" style="margin:0 0 16px">${msg}</p>
      <div class="done-receipt">
        <div><span>الاسم</span><b>${esc(getName() || '—')}</b></div>
        <div><span>الشعبة</span><b>${esc(currentSection() || '')}</b></div>
        <div><span>وقت التسليم</span><b>${esc(when)}</b></div>
        <div><span>المدة</span><b>${mins} دقيقة</b></div>
        ${s.receipt ? `<div><span>رقم التأكيد</span><b dir="ltr">${esc(s.receipt.slice(-6).toUpperCase())}</b></div>` : ''}
      </div>
      <p class="small" style="margin-top:14px">${pend ? '⏳ نتيجتك محفوظة في جهازك وستُرسل للمدرب تلقائيًا عند الاتصال بالإنترنت. لا تمسح بيانات المتصفح.' : '✅ أُرسلت نتيجتك للمدرب.'}</p>
      <p class="muted small">لا يمكن إعادة الاختبار. يمكنك تصوير هذه الصفحة كإثبات للتسليم.</p>
      <a class="btn" href="#/">العودة للرئيسية</a>
    </div>
    ${s.qs ? (now() >= reviewOpenAt()
      ? '<div class="card" id="rev"></div>'
      : `<div class="card"><h2>مراجعة أخطائك</h2><p class="muted">تقدر تراجع أسئلتك وإجاباتك والحلول بعد انتهاء اختبار كل الشعب: <b>${fmtWhen(reviewOpenAt())}</b>. لا تمسح بيانات المتصفح حتى تحتفظ بها.</p></div>`) : ''}`;
  const rv = el.querySelector('#rev');
  if (rv) reviewList(rv, s, s.qs.map((q, i) => grade(q, s.vals[i])));
  if (pend) { flush(); setTimeout(() => { if (!isPending(s.receipt)) doneHTML(el, s); }, 4000); }
}
