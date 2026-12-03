// وضع العرض في القاعة: سؤال كبير على البروجكتر + مؤقت + كشف الإجابة + منح نقاط للمجموعات
import { COURSE, SKILLS, esc, md, icon } from './_shared.js';
import { buildSet } from '../engine/bank.js';
import { answerMd } from '../core/checker.js';
import { toast, LETTERS, LEVELS } from '../core/util.js';
import { current, totals, addPoints, pendingCount } from '../core/groups.js';
import { boardHTML, SECS } from './groups.js';

let timerId = null, keyHandler = null;

export function cleanup() {
  clearInterval(timerId); timerId = null;
  if (keyHandler) document.removeEventListener('keydown', keyHandler);
  keyHandler = null;
  document.body.classList.remove('class-mode');
}

export function render(el, _parts, query = {}) {
  cleanup();
  const q0 = new URLSearchParams(typeof query === 'string' ? query : location.hash.split('?')[1] || '');
  const sec0 = q0.get('sec') || SECS[0];
  el.innerHTML = `
    <div class="page-head"><h1>${icon('screen')} وضع العرض في القاعة</h1>
      <p class="muted">اعرض سؤالًا على البروجكتر، وأسرع مجموعة تجيب صح تأخذ النقاط مباشرة.</p></div>
    <form class="card" id="cf">
      <div class="grid g2">
        <label>الشعبة (لمنح النقاط)<select class="input" name="sec">${SECS.map(s => `<option value="${s}" ${s === sec0 ? 'selected' : ''}>شعبة ${s}</option>`).join('')}</select></label>
        <label>الوحدة<select class="input" name="unit">${COURSE.units.map(u => `<option value="${u.id}">الوحدة ${u.n}: ${esc(u.title)}</option>`).join('')}</select></label>
        <label>الدرس<select class="input" name="lesson"><option value="">كل دروس الوحدة</option></select></label>
        <label>المستوى<select class="input" name="level"><option value="">متنوع</option>${[1, 2, 3].map(l => `<option value="${l}">${LEVELS[l]}</option>`).join('')}</select></label>
        <label>المؤقت<select class="input" name="time"><option value="0">بدون مؤقت</option><option value="30">30 ثانية</option><option value="60" selected>دقيقة</option><option value="90">دقيقة ونصف</option><option value="120">دقيقتان</option><option value="180">3 دقائق</option></select></label>
        <label>نقاط الإجابة الصحيحة<select class="input" name="pts"><option>1</option><option selected>2</option><option>3</option><option>5</option></select></label>
      </div>
      <button class="btn btn-primary" style="margin-top:12px">${icon('play')} ابدأ العرض</button>
    </form>`;
  const f = el.querySelector('#cf');
  const fillLessons = () => {
    const u = COURSE.units.find(x => x.id === f.unit.value);
    f.lesson.innerHTML = '<option value="">كل دروس الوحدة</option>' + u.lessons.map(l => `<option value="${l.id}">${l.n}. ${esc(l.title)}</option>`).join('');
  };
  f.unit.addEventListener('change', fillLessons); fillLessons();
  f.addEventListener('submit', e => {
    e.preventDefault();
    const cfg = { sec: f.sec.value, unit: f.unit.value, lesson: f.lesson.value, level: +f.level.value || 0, time: +f.time.value, pts: +f.pts.value };
    cfg.skills = Object.values(SKILLS).filter(s => s.unit === cfg.unit && (!cfg.lesson || s.lesson === cfg.lesson)).map(s => s.id);
    if (!nextQ(cfg)) return toast('هذا الدرس خارج نطاق التقييم. اختر درسًا آخر.', 'bad');
    stage(el, cfg);
  });
  return cleanup;
}

function nextQ(cfg) {
  const levels = cfg.level ? [cfg.level] : [1, 2, 3];
  return buildSet({ skills: cfg.skills, count: 1, levels, includeBook: false })[0] || null;
}

const optHTML = o => String(o).startsWith('t:') ? md(o.slice(2)) : md(`$${o}$`);

async function stage(el, cfg) {
  document.body.classList.add('class-mode');
  let n = 0, q = null, awarded = new Set();
  const data = await current();
  const groups = data.sections?.[cfg.sec]?.groups || [];

  const show = async () => {
    clearInterval(timerId);
    q = nextQ(cfg); n++; awarded = new Set();
    const d = await current();
    el.innerHTML = `
      <div class="cstage">
        <div class="cbar">
          <b>سؤال ${n}</b><span class="muted">· شعبة ${cfg.sec} · ${esc(q.skillName || '')}</span>
          <span class="spacer"></span>
          ${cfg.time ? `<span class="ctimer" id="tm">${fmt(cfg.time)}</span>` : ''}
          <button class="btn btn-sm btn-ghost" id="fs" title="ملء الشاشة">⛶</button>
          <button class="btn btn-sm btn-ghost" id="end">إنهاء</button>
        </div>
        <div class="cq">${md(q.prompt)}</div>
        ${q.visual ? `<div class="qvisual cvis">${q.visual}</div>` : ''}
        ${q.ans.type === 'mcq' ? `<div class="copts">${q.ans.options.map((o, i) => `<div class="copt" data-i="${i}"><span class="cl">${LETTERS[i]}</span><span>${optHTML(o)}</span></div>`).join('')}</div>` : ''}
        <div id="rev" hidden class="crev">
          <div class="cans"><span class="muted">الإجابة:</span> <b>${md(answerMd(q.ans))}</b></div>
          ${(q.solution || []).length ? `<ol class="csol">${q.solution.map(s => `<li>${md(s)}</li>`).join('')}</ol>` : ''}
        </div>
        <div class="row cact">
          <button class="btn btn-primary" id="show">كشف الإجابة</button>
          <button class="btn" id="next">السؤال التالي ←</button>
        </div>
        <div class="card cawards">
          <div class="row"><b>منح ${cfg.pts} ${cfg.pts === 1 ? 'نقطة' : 'نقاط'} لمجموعة أجابت صح:</b><span class="spacer"></span>${pendingCount() ? `<a class="small" href="#/groups/${cfg.sec}">${pendingCount()} غير منشورة ← نشر</a>` : ''}</div>
          <div class="cgroups">${groups.map(gr => `<button class="btn" data-g="${gr.id}">${esc(gr.name)}</button>`).join('')}</div>
          <details style="margin-top:8px"><summary class="small">الترتيب الحالي</summary>${boardHTML(totals(d, cfg.sec))}</details>
        </div>
      </div>`;
    const reveal = () => {
      el.querySelector('#rev').hidden = false;
      clearInterval(timerId);
      if (q.ans.type === 'mcq') el.querySelector(`.copt[data-i="${q.ans.correct}"]`)?.classList.add('copt-ok');
    };
    el.querySelector('#show').addEventListener('click', reveal);
    el.querySelector('#next').addEventListener('click', show);
    el.querySelector('#end').addEventListener('click', () => { cleanup(); location.hash = `#/groups/${cfg.sec}`; });
    el.querySelector('#fs').addEventListener('click', () => { const r = document.documentElement; document.fullscreenElement ? document.exitFullscreen?.() : r.requestFullscreen?.().catch(() => {}); });
    el.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => {
      const g = b.dataset.g, nm = groups.find(x => x.id === g)?.name || '';
      if (awarded.has(g)) return toast('هذه المجموعة أخذت نقاط هذا السؤال', 'info');
      awarded.add(g); addPoints(cfg.sec, g, cfg.pts, 'نشاط صفي');
      b.classList.add('btn-green'); b.textContent = `${nm} ✓ +${cfg.pts}`;
    }));
    if (cfg.time) {
      let left = cfg.time; const tm = el.querySelector('#tm');
      timerId = setInterval(() => {
        left--; tm.textContent = fmt(Math.max(0, left));
        if (left <= 10) tm.classList.add('ctimer-low');
        if (left <= 0) { clearInterval(timerId); tm.textContent = 'انتهى الوقت'; beep(); }
      }, 1000);
    }
  };
  keyHandler = e => {
    if (e.target.closest('input,select,textarea')) return;
    if (e.key === 'Enter') el.querySelector('#show')?.click();
    if (e.key === 'ArrowLeft' || e.key === ' ') { e.preventDefault(); show(); }
  };
  document.addEventListener('keydown', keyHandler);
  show();
}

const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function beep() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 660; g.gain.value = 0.15; o.start(); o.stop(a.currentTime + 0.6); } catch { /* */ }
}
