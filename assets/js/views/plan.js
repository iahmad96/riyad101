import { COURSE, ALL_LESSONS, lessonDone, store, esc, md, icon, weakSkills, FOUNDATION } from './_shared.js';
import { buildSet } from '../engine/bank.js';
import { runSession } from '../engine/session.js';
import { today, addDays, daysBetween, toast } from '../core/util.js';
import { collectItems } from './library.js';

const LV = { weak: 'ضعيف — أحتاج شرحًا مفصلًا', mid: 'متوسط', strong: 'جيد — أحتاج مراجعة وحل مسائل' };

function guessLevel() {
  const ms = Object.keys(store.state.skills).map(k => store.mastery(k)).filter(x => x != null);
  if (!ms.length) return 'mid';
  const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
  return avg < 50 ? 'weak' : avg < 80 ? 'mid' : 'strong';
}

/** بناء الخطة: توزيع الدروس والتدريب والمراجعة والاختبارات على الأيام المتاحة */
export function buildPlan({ examDate, units, minutes, level }) {
  const start = today();
  const days = Math.max(1, daysBetween(start, examDate)); // اليوم الأخير قبل الاختبار
  const lessons = ALL_LESSONS.filter(l => units.includes(l.unit));
  const todo = lessons.filter(l => !lessonDone(l.id));
  const review = lessons.filter(l => lessonDone(l.id));
  const lessonCost = { weak: 40, mid: 30, strong: 20 }[level]; // دقائق للدرس الجديد (شرح + اختبار قصير)
  const plan = [];
  const add = (d, t) => { (plan[d] ||= []).push({ ...t, done: false }); };
  // آخر يومين (أو يوم) للمراجعة السريعة والاختبار التجريبي
  const finalDays = days >= 4 ? 2 : days >= 2 ? 1 : 0;
  const studyDays = Math.max(1, days - finalDays);
  const perDay = Math.max(1, Math.floor((minutes * 0.65) / lessonCost));
  const needDays = Math.ceil(todo.length / perDay);
  // تأسيس أولًا للمستوى الضعيف (إذا سمح الوقت)
  const diagPath = store.state.diagnostic?.path || [];
  if (level === 'weak' && studyDays >= 4 && needDays < studyDays) {
    const f = (diagPath.length ? diagPath : ['f-int', 'f-frac']).slice(0, 2);
    f.forEach(id => add(0, { kind: 'found', ref: id, min: 15, label: `تأسيس: ${FOUNDATION.find(x => x.id === id)?.title}` }));
  }
  // توزيع الدروس غير المكتملة
  const lessonDays = Math.min(studyDays, needDays);
  const compressed = needDays > studyDays;
  todo.forEach((l, i) => {
    const day = Math.min(lessonDays - 1, Math.floor(i * lessonDays / Math.max(1, todo.length)));
    add(day, { kind: 'lesson', ref: l.id, min: lessonCost, label: `ادرس: ${l.title}` });
  });
  // كل يوم دراسة: حل مسائل ومراجعة الأخطاء
  for (let k = 0; k < studyDays; k++) {
    const used = (plan[k] || []).reduce((s, t) => s + t.min, 0);
    const left = Math.max(10, minutes - used);
    const dayUnits = [...new Set((plan[k] || []).filter(t => t.kind === 'lesson').map(t => ALL_LESSONS.find(l => l.id === t.ref).unit))];
    const u = dayUnits[0] || units[k % units.length];
    add(k, { kind: 'practice', ref: u, min: Math.round(left * 0.6), label: `حل مسائل: الوحدة ${COURSE.units.find(x => x.id === u).n}` });
    add(k, { kind: 'mistakes', min: Math.max(5, Math.round(left * 0.15)), label: 'مراجعة دفتر الأخطاء' });
    if (review.length && k >= lessonDays) { const r = review[k % review.length]; add(k, { kind: 'lesson', ref: r.id, min: Math.round(left * 0.25), label: `مراجعة: ${r.title}` }); }
  }
  // اختبار وحدة بعد الانتهاء من دروسها
  units.forEach(u => {
    const idx = plan.findLastIndex(day => day?.some(t => t.kind === 'lesson' && ALL_LESSONS.find(l => l.id === t.ref)?.unit === u));
    const at = Math.min(studyDays - 1, Math.max(0, idx));
    add(at, { kind: 'unitexam', ref: u, min: 20, label: `اختبار تجريبي: الوحدة ${COURSE.units.find(x => x.id === u).n}` });
  });
  for (let k = studyDays; k < days; k++) {
    add(k, { kind: 'quick', min: Math.round(minutes * 0.5), label: 'مراجعة سريعة: الملخصات والقوانين' });
    add(k, { kind: 'mock', min: Math.round(minutes * 0.5), label: 'اختبار تجريبي شامل (وضع المحاكاة)' });
  }
  return { examDate, units, minutes, level, created: start, compressed, days: Array.from({ length: days }, (_, k) => ({ date: addDays(start, k), tasks: plan[k] || [] })) };
}

const href = t => ({ lesson: `#/lesson/${t.ref}`, found: `#/foundation/${t.ref}`, practice: `#/practice?unit=${t.ref}`, mistakes: '#/mistakes', unitexam: `#/exams?type=unit&unit=${t.ref}`, quick: '#/plan?quick=1', mock: '#/exams?type=custom' }[t.kind]);

export function render(el, _, params) {
  if (params.quick) return quick(el);
  const p = store.state.plan;
  const lv = guessLevel();
  el.innerHTML = `
    <div class="page-head"><h1>خطة المذاكرة الذكية</h1><p class="muted">حدد موعد الاختبار ووقتك المتاح، وستُبنى خطة يومية توازن بين شرح الدروس وحل المسائل والمراجعة والاختبارات التجريبية، اعتمادًا على الدروس التي لم تكملها بعد ونتائجك السابقة.</p></div>
    <form class="card" id="pf" ${p ? 'hidden' : ''}>
      <div class="grid g2">
        <div class="field"><span>موعد الاختبار</span><input class="input" type="date" name="date" required min="${addDays(today(), 1)}" value="${p?.examDate || addDays(today(), 14)}"></div>
        <div class="field"><span>الوقت المتاح يوميًا</span><select class="input" name="min">${[20, 30, 45, 60, 90, 120].map(m => `<option value="${m}" ${(p?.minutes || 45) === m ? 'selected' : ''}>${m} دقيقة</option>`).join('')}</select></div>
      </div>
      <div class="field"><span>الوحدات المطلوبة</span><div class="checks">${COURSE.units.map(u => `<label class="check"><input type="checkbox" name="u" value="${u.id}" ${!p || p.units.includes(u.id) ? 'checked' : ''}>${u.n}. ${esc(u.title)}</label>`).join('')}</div></div>
      <div class="field"><span>مستواك الحالي</span><select class="input" name="lv">${Object.entries(LV).map(([k, v]) => `<option value="${k}" ${(p?.level || lv) === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <small class="muted">${Object.keys(store.state.skills).length ? 'اقترحنا المستوى بناءً على أدائك في التدريبات.' : ''}</small></div>
      <button class="btn btn-primary btn-block">${icon('calendar')} أنشئ الخطة</button>
    </form>
    <div id="pv"></div>`;
  const f = el.querySelector('#pf');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const units = [...f.querySelectorAll('[name=u]:checked')].map(x => x.value);
    if (!units.length) { toast('اختر وحدة واحدة على الأقل', 'bad'); return; }
    store.setPlan(buildPlan({ examDate: f.date.value, units, minutes: +f.min.value, level: f.lv.value }));
    render(el, _, {});
  });
  if (p) showPlan(el.querySelector('#pv'), p, () => { f.hidden = false; el.querySelector('#pv').innerHTML = ''; });
}

function showPlan(box, p, edit) {
  const t = today();
  const left = daysBetween(t, p.examDate);
  const all = p.days.flatMap(d => d.tasks), done = all.filter(x => x.done).length;
  box.innerHTML = `
    <div class="card"><div class="row"><div><b>الاختبار: ${esc(p.examDate)}</b><br><span class="muted small">${left > 0 ? `متبقٍ ${left} يومًا` : left === 0 ? 'الاختبار اليوم — بالتوفيق!' : 'انتهى موعد الاختبار'} · ${p.minutes} دقيقة يوميًا · أنجزت ${done}/${all.length} مهمة</span></div><span class="spacer"></span>
      <a class="btn btn-green" href="#/plan?quick=1">${icon('bolt')} وضع المراجعة السريعة</a><button type="button" class="btn" id="edit">تعديل الخطة</button></div>
      ${p.compressed ? '<div class="notice notice-warn small" style="margin-top:10px">الوقت المتاح أقل من المطلوب لتغطية كل الدروس بالشكل المريح، لذلك تم ضغط الخطة. يُنصح بزيادة الوقت اليومي إن أمكن.</div>' : ''}</div>
    ${p.days.map((d, k) => `
      <div class="card" style="${d.date === t ? 'border-color:var(--green);border-width:2px' : d.date < t ? 'opacity:.75' : ''}">
        <div class="row"><b>اليوم ${k + 1}</b><span class="muted small">${esc(d.date)}${d.date === t ? ' · اليوم' : ''}</span><span class="spacer"></span><span class="muted small">${d.tasks.reduce((s, x) => s + x.min, 0)} دقيقة</span></div>
        ${d.tasks.map((x, j) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--border)"><label class="row" style="gap:8px;flex:1"><input type="checkbox" data-d="${k}" data-j="${j}" ${x.done ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--green)"><span style="${x.done ? 'text-decoration:line-through;color:var(--muted)' : ''}">${md(x.label)}</span></label><span class="muted small">${x.min}د</span><a class="btn btn-sm" href="${href(x)}">افتح</a></div>`).join('')}
      </div>`).join('')}`;
  box.querySelector('#edit').addEventListener('click', edit);
  box.querySelectorAll('[data-d]').forEach(c => c.addEventListener('change', () => { p.days[+c.dataset.d].tasks[+c.dataset.j].done = c.checked; store.setPlan(p); showPlan(box, p, edit); }));
}

function quick(el) {
  const p = store.state.plan;
  const units = p?.units || COURSE.units.map(u => u.id);
  const laws = collectItems().filter(i => i.kind === 'law' && units.includes(i.unit));
  const weak = weakSkills(5);
  el.innerHTML = `
    <div class="crumbs"><a href="#/plan">خطة المذاكرة</a></div>
    <div class="page-head"><h1>المراجعة السريعة قبل الاختبار</h1><p class="muted">ثلاث خطوات: (1) راجع القوانين، (2) ركّز على نقاط ضعفك، (3) اختبار سريع من 10 أسئلة.</p></div>
    <div class="card"><h2>1) أهم القوانين (${laws.length})</h2>
      <details><summary>عرض القوانين</summary>${COURSE.units.filter(u => units.includes(u.id)).map(u => `<h3 style="margin-top:12px">الوحدة ${u.n}: ${esc(u.title)}</h3>${laws.filter(i => i.unit === u.id).map(i => `<div class="box box-law" style="margin-bottom:6px"><b>${md(i.title || '')}</b><div class="small">${md(i.x)}</div></div>`).join('')}`).join('')}</details>
      <a class="btn btn-sm" style="margin-top:8px" href="#/library?tab=cards">بطاقات المراجعة</a></div>
    <div class="card"><h2>2) نقاط الضعف</h2>${weak.length ? `<ul>${weak.map(w => `<li>${esc(w.s.name)} — ${w.m}%</li>`).join('')}</ul><a class="btn btn-sm" href="#/practice?mode=weak">تدريب على نقاط الضعف</a>` : '<p class="muted small">لا توجد نقاط ضعف مسجلة.</p>'}
      ${store.dueMistakes().length ? `<p class="small">ولديك ${store.dueMistakes().length} أسئلة مستحقة في <a href="#/mistakes">دفتر الأخطاء</a>.</p>` : ''}</div>
    <div class="card"><h2>3) اختبار سريع</h2><div id="qq"><button type="button" class="btn btn-primary" id="go">ابدأ (10 أسئلة)</button></div></div>`;
  el.querySelector('#go').addEventListener('click', () => runSession(el.querySelector('#qq'), buildSet({ units, count: 10, levels: [1, 2, 3], bookShare: 0.4 }), { title: 'اختبار سريع', mode: 'train', backHref: '#/plan' }));
}
