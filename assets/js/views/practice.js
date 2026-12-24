import { COURSE, ALL_LESSONS, lessonById, SKILLS, store, esc, nextLesson, weakSkills } from './_shared.js';
import { buildSet, makeQ, bookQ, bookBySkills, bookByUnit, skillsOfUnit, customQs, skillAllowed, skillTitle } from '../engine/bank.js';
import { runSession } from '../engine/session.js';
import { buildFinalSet, FINAL_TITLE, FINAL_TOPICS, FINAL_COUNT } from '../engine/final-set.js';
import { shuffle, today, LEVELS, pick, toast } from '../core/util.js';

export function render(el, _, params) {
  // أوضاع مباشرة
  if (params.mode === 'daily') return startDaily(el);
  if (params.mode === 'weak') return startWeak(el);
  if (params.mode === 'final') return startFinal(el);
  if (params.book) return startBook(el, params.book);

  const units = COURSE.units;
  el.innerHTML = `
    <div class="page-head"><h1>التدريبات</h1>
    <p class="muted">بنك أسئلة مصنف حسب الوحدة والدرس والمهارة والصعوبة ونوع السؤال. الأسئلة المولدة تتغير قيمها في كل مرة مع الحفاظ على المهارة نفسها، وتمارين الحقيبة مضمّنة.</p></div>
    <div id="pwrap">
    ${quickStarts(params)}
    <div class="card">
      <h2>${FINAL_TITLE}</h2>
      <p class="muted small">${FINAL_COUNT} سؤالًا بشكل الاختبار: اختيار من متعدد ثم صح أو خطأ. الأسئلة تتغير في كل محاولة، ويظهر لك التصحيح بعد كل سؤال.</p>
      <details style="margin-bottom:12px"><summary>مواضيع الاختبار</summary><ul>${FINAL_TOPICS.map(([t, d]) => `<li><b>${t}:</b> ${d}</li>`).join('')}</ul></details>
      <a class="btn btn-green btn-block" href="#/practice?mode=final">ابدأ التدريب على الاختبار النهائي</a>
    </div>
    <form class="card" id="pf"><details class="custom" ${params.unit || params.lesson || params.skill ? 'open' : ''}><summary>تخصيص التدريب (الوحدة، الدرس، المهارة، المستوى…)</summary>
      <div class="field"><span>الوحدة</span>
        <select class="input" name="unit"><option value="">كل الوحدات</option>${units.map(u => `<option value="${u.id}" ${params.unit === u.id ? 'selected' : ''}>الوحدة ${u.n}: ${esc(u.title)}</option>`).join('')}</select></div>
      <div class="field"><span>الدرس</span><select class="input" name="lesson"></select></div>
      <div class="field"><span>المهارة الرياضية</span><select class="input" name="skill"></select></div>
      <div class="field"><span>مستوى التدريب</span>
        <div class="seg" role="radiogroup" data-g="level">${[['mix', 'متدرج'], ['1', 'التأسيس'], ['2', 'التطبيق'], ['3', 'الإتقان']].map(([v, t], i) => `<button type="button" data-v="${v}" class="${i === 0 ? 'on' : ''}">${t}</button>`).join('')}</div>
        <small class="muted" id="lvlDesc"></small></div>
      <div class="grid g2">
        <div class="field"><span>نوع السؤال</span><select class="input" name="type"><option value="">الكل</option><option value="mcq">اختيار من متعدد</option><option value="input">إجابة مكتوبة</option></select></div>
        <div class="field"><span>المصدر</span><select class="input" name="src"><option value="mix">مولّد + تمارين الحقيبة</option><option value="gen">أسئلة مولدة فقط</option><option value="book">تمارين الحقيبة فقط</option></select></div>
        <div class="field"><span>عدد الأسئلة</span><select class="input" name="count"><option>5</option><option selected>10</option><option>15</option><option>20</option></select></div>
      </div>
      <button class="btn btn-primary btn-block">ابدأ التدريب</button>
    </details></form>
    </div>
    <div id="sess"></div>`;

  const f = el.querySelector('#pf');
  const LD = { mix: 'أسئلة من المستويات الثلاثة بالتدريج.', 1: 'التأسيس: أسئلة مباشرة لفهم المفهوم والقانون.', 2: 'التطبيق: مسائل تتطلب تطبيق القوانين وتنفيذ خطوات الحل.', 3: 'الإتقان: مسائل متنوعة تتطلب الربط بين المفاهيم والمهارات.' };
  let level = 'mix';
  const setLD = () => { el.querySelector('#lvlDesc').textContent = LD[level]; };
  f.querySelectorAll('[data-g=level] button').forEach(b => b.addEventListener('click', () => { f.querySelectorAll('[data-g=level] button').forEach(x => x.classList.remove('on')); b.classList.add('on'); level = b.dataset.v; setLD(); }));
  setLD();

  const fillLessons = () => {
    const u = f.unit.value;
    const ls = ALL_LESSONS.filter(l => !u || l.unit === u);
    f.lesson.innerHTML = `<option value="">كل الدروس</option>` + ls.map(l => `<option value="${l.id}" ${params.lesson === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('');
    fillSkills();
  };
  const fillSkills = () => {
    const u = f.unit.value, l = f.lesson.value;
    const sk = Object.values(SKILLS).filter(s => s.unit !== 'found' && skillAllowed(s.id) && (!u || s.unit === u) && (!l || s.lesson === l));
    f.skill.innerHTML = `<option value="">كل المهارات</option>` + sk.map(s => `<option value="${s.id}" ${params.skill === s.id ? 'selected' : ''}>${esc(skillTitle(s))}${store.mastery(s.id) != null ? ` (${store.mastery(s.id)}%)` : ''}</option>`).join('');
  };
  f.unit.addEventListener('change', fillLessons);
  f.lesson.addEventListener('change', fillSkills);
  fillLessons();

  f.addEventListener('submit', e => {
    e.preventDefault();
    const u = f.unit.value, l = f.lesson.value, s = f.skill.value, count = +f.count.value, type = f.type.value, src = f.src.value;
    let skills = (s ? [s] : Object.values(SKILLS).filter(x => x.unit !== 'found' && (!u || x.unit === u) && (!l || x.lesson === l)).map(x => x.id)).filter(skillAllowed);
    if (!skills.length) { toast('هذا الدرس خارج نطاق التدريبات والاختبارات. راجعه من صفحة الدرس.', 'bad'); return; }
    const levels = level === 'mix' ? [1, 2, 3] : [+level];
    let qs;
    if (src === 'book') {
      let pool = bookBySkills(skills).filter(b => !u || b[0] === u).map(b => bookQ(b));
      pool = pool.concat(customQs().filter(q => (!u || q.unit === u) && (!s || q.skill === s)));
      if (!pool.length) { toast('لا توجد تمارين من الحقيبة لهذا الاختيار. جرّب «أسئلة مولدة».', 'bad'); return; }
      qs = shuffle(pool).slice(0, count);
    } else {
      qs = buildSet({ skills, count, levels, includeBook: src === 'mix' && !s, bookShare: 0.3, types: type ? [type] : null });
      if (level === 'mix') qs.sort((a, b) => a.level - b.level); // تدرج الصعوبة
    }
    if (type) qs = qs.filter(q => (type === 'mcq') === (q.ans.type === 'mcq'));
    if (!qs.length) { toast('لم يتم العثور على أسئلة بهذه الخيارات. غيّر نوع السؤال أو المستوى.', 'bad'); return; }
    const wrap = el.querySelector('#pwrap');
    wrap.hidden = true;
    runSession(el.querySelector('#sess'), qs, { title: 'تدريب', record: 'تدريب', restart: () => { el.querySelector('#sess').innerHTML = ''; wrap.hidden = false; }, backHref: '#/practice' });
  });
  if (params.go) f.requestSubmit(); // بدء سريع مباشرة بالاختيارات المحددة في الرابط
}

function startDaily(el) {
  const qs = [];
  const due = store.dueMistakes();
  shuffle(due.filter(m => m.gen && skillAllowed(m.gen.skill))).slice(0, 2).forEach(m => { if (m.gen && SKILLS[m.gen.skill]) qs.push(makeQ(m.gen.skill, m.gen.level)); });
  weakSkills(6).filter(w => skillAllowed(w.id)).slice(0, 3).forEach(w => { if (qs.length < 4) qs.push(makeQ(w.id, 2)); });
  const nl = nextLesson();
  while (qs.length < 5) { const s = pick(nl.skills); qs.push(makeQ(s, qs.length < 3 ? 1 : 2)); }
  el.innerHTML = `<div class="page-head"><h1>التدريب اليومي</h1><p class="muted">مزيج من أخطائك المستحقة للمراجعة ومهاراتك الأضعف ودرس «${esc(nl.title)}».</p></div><div id="sess"></div>`;
  runSession(el.querySelector('#sess'), qs, {
    title: 'تدريب اليوم', record: 'تدريب يومي', backHref: '#/',
    onFinish: r => { store.state.daily = { date: today(), score: r.correct, total: r.total }; store.save(); }
  });
}

function startFinal(el) {
  el.innerHTML = `<div class="page-head"><h1>${FINAL_TITLE}</h1><p class="muted">${FINAL_COUNT} سؤالًا من جميع مواضيع الاختبار. اختر الإجابة ثم اضغط «تحقّق».</p></div><div id="sess"></div>`;
  const start = () => runSession(el.querySelector('#sess'), buildFinalSet(), { title: FINAL_TITLE, record: 'تدريب', topic: FINAL_TITLE, restart: start, backHref: '#/practice' });
  start();
}

function startWeak(el) {
  const w = weakSkills(10).filter(x => skillAllowed(x.id)).slice(0, 6);
  if (!w.length) { el.innerHTML = '<div class="empty"><h2>لا توجد نقاط ضعف مسجلة</h2><p>حل بعض التدريبات أولًا لتحديد المهارات التي تحتاج إلى مراجعة.</p><a class="btn btn-primary" href="#/practice">التدريبات</a></div>'; return; }
  const qs = w.flatMap(x => [makeQ(x.id, 1), makeQ(x.id, 2)]).slice(0, 10);
  el.innerHTML = `<div class="page-head"><h1>تدريب على نقاط الضعف</h1><p class="muted">${w.map(x => esc(skillTitle(x.s))).join('، ')}</p></div><div id="sess"></div>`;
  runSession(el.querySelector('#sess'), qs, { title: 'نقاط الضعف', record: 'تدريب', backHref: '#/progress' });
}

function startBook(el, lessonId) {
  const l = lessonById(lessonId);
  const pool = l ? bookBySkills(l.skills).filter(b => b[0] === l.unit) : [];
  if (!pool.length) { el.innerHTML = '<div class="empty"><h2>لا توجد تمارين</h2></div>'; return; }
  el.innerHTML = `<div class="page-head"><h1>تمارين الحقيبة: ${esc(l.title)}</h1><p class="muted">${pool.length} تمارين بترتيب الحقيبة (يتم خلط ترتيب الخيارات).</p></div><div id="sess"></div>`;
  runSession(el.querySelector('#sess'), pool.map(b => bookQ(b)), { title: 'تمارين الحقيبة', record: 'تمارين الحقيبة', backHref: `#/lesson/${lessonId}` });
}

// أزرار بدء سريع: الطالب يبدأ بضغطة واحدة، والإعدادات التفصيلية مطوية تحتها
function quickStarts(params) {
  if (params.unit || params.lesson || params.skill) return '';
  const nx = nextLesson();
  const nxOk = Object.values(SKILLS).some(s => s.lesson === nx.id && skillAllowed(s.id)); // الدرس داخل نطاق التدريبات
  const weak = weakSkills(1).length;
  const b = (href, text, cls = '') => `<a class="btn ${cls}" href="${href}">${text}</a>`;
  return `<div class="card"><h2 style="margin-top:0">ابدأ بضغطة واحدة</h2><div class="quick">
    ${nxOk ? b(`#/practice?unit=${nx.unit}&lesson=${nx.id}&go=1`, `تدرّب على درسك الحالي: ${esc(nx.title)}`, 'btn-primary') : ''}
    ${b('#/practice?mode=daily', 'تدريب اليوم (5 أسئلة مختارة لك)', 'btn-green')}
    ${weak ? b('#/practice?mode=weak', 'تدرّب على نقاط ضعفك') : ''}
    ${b('#/practice?go=1&r=' + Date.now(), 'تدريب شامل سريع (10 أسئلة من كل الوحدات)')}
  </div></div>`;
}
