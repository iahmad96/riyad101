import { needName, recordAttempt } from '../core/attempts.js';
import { COURSE, ALL_LESSONS, lessonById, SKILLS, store, esc, md, icon, pctBar, skillLink } from './_shared.js';
import { buildSet, buildExamSet, makeQ, skillsOfUnit, skillAllowed } from '../engine/bank.js';
import { renderQuestion, grade } from '../engine/runner.js';
import { runSession } from '../engine/session.js';
import { answerMd } from '../core/checker.js';
import { getConfig } from '../core/config.js';
import { fmtTime, shuffle, toast, fmtDate, ask } from '../core/util.js';

let timerId = null;

export function render(el, _, params) {
  clearInterval(timerId);
  const cfg = getConfig(), E = cfg.exam;
  const units = COURSE.units;
  const types = [
    ['lesson', 'اختبار قصير لدرس', `${E.lessonCount} أسئلة · ${E.lessonMinutes} دقائق`],
    ['unit', 'اختبار وحدة', `${E.unitCount} سؤالًا · ${E.unitMinutes} دقيقة`],
    ['midterm', 'نموذج اختبار فصلي', `${E.midtermCount} سؤالًا · ${E.midtermMinutes} دقيقة · الوحدات ${E.midtermUnits.map(u => units.find(x => x.id === u)?.n).join('، ')}`],
    ['final', 'نموذج اختبار نهائي شامل', `${E.finalCount} سؤالًا · ${E.finalMinutes} دقيقة · جميع الوحدات`],
    ['custom', 'اختبار مخصص', 'اختر الوحدات وعدد الأسئلة والمدة']
  ];
  const hist = [...store.state.exams].reverse().slice(0, 8);
  el.innerHTML = `
    <div class="page-head"><h1>الاختبارات التجريبية</h1>
      <div class="notice notice-warn small">هذه نماذج تدريبية. عدد الأسئلة والمدة وتوزيع الدرجات يحددها المدرب ولا يُفترض أنها مطابقة للاختبارات الرسمية.</div></div>
    <form class="card" id="ef">
      <div class="field"><span>نوع الاختبار</span>
        <div class="grid g2">${types.map(([v, t, d], i) => `<label class="check" style="align-items:flex-start"><input type="radio" name="type" value="${v}" ${(params.type || 'unit') === v ? 'checked' : ''}><span><b>${t}</b><br><small class="muted">${d}</small></span></label>`).join('')}</div></div>
      <div class="field" data-for="lesson"><span>الدرس</span><select class="input" name="lesson">${ALL_LESSONS.map(l => `<option value="${l.id}">${esc(l.title)}</option>`).join('')}</select></div>
      <div class="field" data-for="unit"><span>الوحدة</span><select class="input" name="unit">${units.map(u => `<option value="${u.id}" ${params.unit === u.id ? 'selected' : ''}>الوحدة ${u.n}: ${esc(u.title)}</option>`).join('')}</select></div>
      <div data-for="custom">
        <div class="field"><span>الوحدات</span><div class="checks">${units.map(u => `<label class="check"><input type="checkbox" name="cu" value="${u.id}" checked>${u.n}. ${esc(u.title)}</label>`).join('')}</div></div>
        <div class="grid g2"><div class="field"><span>عدد الأسئلة</span><input class="input" type="number" name="cn" min="5" max="60" value="20"></div>
        <div class="field"><span>المدة (دقيقة)</span><input class="input" type="number" name="cm" min="5" max="180" value="40"></div></div>
        ${cfg.examLessons?.length ? `<label class="check"><input type="checkbox" name="onlyReq"> الدروس التي حددها المدرب للاختبار فقط (${cfg.examLessons.length} درس)</label>` : ''}
      </div>
      <div class="field"><span>وضع الاختبار</span>
        <div class="grid g2">
          <label class="check" style="align-items:flex-start"><input type="radio" name="mode" value="train" checked><span><b>وضع التدريب</b><br><small class="muted">تصحيح مباشر وتلميحات وحلول بعد كل سؤال.</small></span></label>
          <label class="check" style="align-items:flex-start"><input type="radio" name="mode" value="sim"><span><b>وضع المحاكاة</b><br><small class="muted">مؤقت زمني، ولا تظهر النتائج أو الحلول حتى نهاية الاختبار.</small></span></label>
        </div></div>
      <button class="btn btn-primary btn-block">${icon('clock')} ابدأ الاختبار</button>
    </form>
    ${hist.length ? `<div class="card"><h2>سجل الاختبارات</h2><div class="tblwrap"><table class="tbl"><tr><th>الاختبار</th><th>الوضع</th><th>الدرجة</th><th>الوقت</th><th>التاريخ</th></tr>
      ${hist.map(h => `<tr><td>${esc(h.title)}</td><td>${h.mode === 'sim' ? 'محاكاة' : 'تدريب'}</td><td><b>${h.pct}%</b> <span class="muted small">(${h.correct}/${h.total})</span></td><td>${fmtTime(h.time)}</td><td class="muted">${fmtDate(h.date)}</td></tr>`).join('')}</table></div></div>` : ''}
    <div id="ex"></div>`;

  const f = el.querySelector('#ef');
  const sync = () => { const t = f.type.value; f.querySelectorAll('[data-for]').forEach(x => { x.hidden = x.dataset.for !== t; }); };
  f.querySelectorAll('[name=type]').forEach(r => r.addEventListener('change', sync)); sync();

  f.addEventListener('submit', e => {
    e.preventDefault();
    const t = f.type.value, mode = f.mode.value;
    let skills = [], count, minutes, title, units = [];
    const req = new Set(cfg.examLessons || []);
    if (t === 'lesson') { const l = lessonById(f.lesson.value); skills = l.skills; count = E.lessonCount; minutes = E.lessonMinutes; title = `اختبار درس: ${l.title}`; units = [l.unit]; }
    if (t === 'unit') { units = [f.unit.value]; count = E.unitCount; minutes = E.unitMinutes; title = `اختبار الوحدة ${COURSE.units.find(u => u.id === units[0]).n}`; }
    if (t === 'midterm') { units = E.midtermUnits; count = E.midtermCount; minutes = E.midtermMinutes; title = 'نموذج اختبار فصلي'; }
    if (t === 'final') { units = COURSE.units.map(u => u.id); count = E.finalCount; minutes = E.finalMinutes; title = 'نموذج اختبار نهائي شامل'; }
    if (t === 'custom') {
      units = [...f.querySelectorAll('[name=cu]:checked')].map(x => x.value);
      if (!units.length) { toast('اختر وحدة واحدة على الأقل', 'bad'); return; }
      count = Math.max(5, Math.min(60, +f.cn.value || 20)); minutes = Math.max(5, Math.min(180, +f.cm.value || 40)); title = 'اختبار مخصص';
    }
    if (!skills.length) {
      skills = units.flatMap(skillsOfUnit);
      if ((t === 'midterm' || t === 'final' || (t === 'custom' && f.onlyReq?.checked)) && req.size) {
        const allowed = new Set(ALL_LESSONS.filter(l => req.has(l.id)).flatMap(l => l.skills));
        const filtered = skills.filter(s => allowed.has(s));
        if (filtered.length) skills = filtered;
      }
    }
    skills = skills.filter(skillAllowed);
    if (!skills.length) { toast('موضوعات هذا الاختبار خارج نطاق الاختبارات. راجعها من الدروس.', 'bad'); return; }
    // توزيع المستويات حسب إعداد المدرب
    const mix = E.levelMix || { 1: 30, 2: 50, 3: 20 };
    const sum = (+mix[1] + +mix[2] + +mix[3]) || 100;
    const bookN = Math.round(count * (E.bookShare ?? 0.35));
    let qs = buildSet({ skills, units, count: bookN, levels: [1, 2, 3], includeBook: true, bookShare: 1 }).filter(q => q.src !== 'gen');
    // تمارين الحقيبة أولًا، ثم أسئلة مولّدة بمهارات غير مكررة قدر الإمكان (مع استبعاد مهارات تمارين الحقيبة)
    const used = new Set(qs.map(q => q.skill));
    const rest = skills.filter(s => !used.has(s));
    qs.push(...buildExamSet({ skills: rest.length >= count - qs.length ? rest : skills, count: count - qs.length, mix }));
    qs = shuffle(qs).slice(0, count);
    f.hidden = true; el.querySelector('.page-head').hidden = true;
    el.querySelectorAll('.card').forEach(c => { if (c !== f) c.hidden = true; });
    const box = el.querySelector('#ex');
    const meta = { title, type: t, mode, minutes, units };
    needName(box, () => { if (mode === 'sim') runSim(box, qs, meta); else runTrain(box, qs, meta); });
  });
  return () => clearInterval(timerId);
}

function runTrain(box, qs, meta) {
  const t0 = Date.now();
  const answers = [];
  runSession(box, qs, {
    title: meta.title, mode: 'train',
    onAnswer: (q, ok) => answers.push({ q, ok }),
    onFinish: () => {
      const results = qs.map(q => ({ q, ok: answers.find(a => a.q === q)?.ok ?? false, blank: !answers.find(a => a.q === q) }));
      setTimeout(() => showResults(box, results, meta, (Date.now() - t0) / 1000), 0);
    }
  });
}

function runSim(box, qs, meta) {
  const vals = qs.map(() => null);
  let cur = 0;
  const end = Date.now() + meta.minutes * 60000, t0 = Date.now();
  box.innerHTML = `
    <div class="exam-bar"><b>${esc(meta.title)}</b><span class="spacer"></span><span class="muted small">الوقت المتبقي</span><span class="timer" aria-live="off">--:--</span></div>
    <div class="qdots no-print" role="navigation" aria-label="الأسئلة"></div>
    <div class="qslot"></div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn" data-n="prev">→ السابق</button><button type="button" class="btn" data-n="next">التالي ←</button><span class="spacer"></span><button type="button" class="btn btn-green" data-n="submit">تسليم الاختبار</button></div>`;
  const dots = box.querySelector('.qdots'), slot = box.querySelector('.qslot'), timer = box.querySelector('.timer');
  const isAns = v => v != null && !(Array.isArray(v) ? v.flat().every(x => String(x ?? '').trim() === '') : String(v).trim() === '');
  const drawDots = () => { dots.innerHTML = qs.map((_, i) => `<button type="button" class="qdot ${isAns(vals[i]) ? 'ans' : ''} ${i === cur ? 'cur' : ''}" data-i="${i}" aria-label="السؤال ${i + 1}">${i + 1}</button>`).join(''); };
  const show = () => {
    renderQuestion(slot, qs[cur], { mode: 'sim', number: cur + 1, value: vals[cur], onChange: v => { vals[cur] = v; drawDots(); } });
    drawDots();
  };
  dots.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { cur = +b.dataset.i; show(); } });
  box.querySelector('[data-n=prev]').addEventListener('click', () => { if (cur > 0) { cur--; show(); } });
  box.querySelector('[data-n=next]').addEventListener('click', () => { if (cur < qs.length - 1) { cur++; show(); } });
  const submit = (auto = false) => {
    clearInterval(timerId);
    const results = qs.map((q, i) => { const g = grade(q, vals[i]); return { q, ok: g.ok, blank: g.blank, val: vals[i] }; });
    results.forEach(r => { if (!r.blank) store.recordAttempt({ skill: r.q.skill, lesson: r.q.lesson, ok: r.ok, src: 'exam', q: r.q, userAns: String(Array.isArray(r.val) ? JSON.stringify(r.val) : r.q.ans.type === 'mcq' ? answerMd({ ...r.q.ans, correct: r.val }) : r.val), correctAns: answerMd(r.q.ans) }); });
    if (auto) toast('انتهى الوقت وتم تسليم الاختبار تلقائيًا');
    showResults(box, results, meta, (Date.now() - t0) / 1000);
  };
  box.querySelector('[data-n=submit]').addEventListener('click', async () => {
    const blank = vals.filter(v => !isAns(v)).length;
    if (!(await ask(blank ? `لم تُجب عن ${blank} سؤال. هل تريد التسليم الآن؟` : 'هل تريد تسليم الاختبار؟', { ok: 'تسليم' }))) return;
    submit();
  });
  const tick = () => { const left = (end - Date.now()) / 1000; timer.textContent = fmtTime(left); timer.classList.toggle('low', left < 60); if (left <= 0) submit(true); };
  timerId = setInterval(tick, 1000); tick();
  show();
}

function showResults(box, results, meta, seconds) {
  clearInterval(timerId);
  const total = results.length, correct = results.filter(r => r.ok).length, blank = results.filter(r => r.blank).length;
  recordAttempt({ kind: 'اختبار تجريبي', topic: meta.title, correct, total, secs: seconds });
  const marks = getConfig().exam.totalMarks || 100;
  const pct = Math.round((correct / total) * 100);
  const by = (key) => { const m = {}; results.forEach(r => { const k = r.q[key]; if (!k) return; (m[k] ||= { c: 0, t: 0 }); m[k].t++; if (r.ok) m[k].c++; }); return m; };
  const bySkill = by('skill'), byLesson = by('lesson');
  store.addExam({ title: meta.title, type: meta.type, mode: meta.mode, correct, total, pct, time: Math.round(seconds), bySkill });
  const weakS = Object.entries(bySkill).filter(([, v]) => v.c / v.t < 0.7).map(([k]) => k);
  const weakL = [...new Set(weakS.map(s => SKILLS[s]?.lesson).filter(Boolean))].map(lessonById).filter(Boolean);
  box.innerHTML = `
    <div class="card">
      <div class="result-hero"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
        <div><h1 style="font-size:1.25rem">${esc(meta.title)}</h1>
          <p>الدرجة: <b>${Math.round((correct / total) * marks * 10) / 10} من ${marks}</b><br>
          صحيحة: <b class="chip chip-ok">${correct}</b> خاطئة: <b class="chip chip-bad">${total - correct - blank}</b> ${blank ? `بدون إجابة: <b class="chip">${blank}</b>` : ''}<br>
          الوقت المستغرق: <b>${fmtTime(seconds)}</b>${meta.minutes && meta.mode === 'sim' ? ` من ${meta.minutes}:00` : ''}</p></div></div>
    </div>
    <div class="card"><h2>تحليل الأداء حسب الدرس</h2>
      ${Object.entries(byLesson).map(([k, v]) => { const l = lessonById(k); const p = Math.round(v.c / v.t * 100); return `<div class="skillbar"><a href="#/lesson/${k}">${esc(l?.title || k)}</a>${pctBar(p, p < 50 ? 'mastery-0' : p < 80 ? 'mastery-1' : 'mastery-2')}<b>${v.c}/${v.t}</b></div>`; }).join('')}
      <h2 style="margin-top:14px">تحليل الأداء حسب المهارة</h2>
      ${Object.entries(bySkill).map(([k, v]) => { const p = Math.round(v.c / v.t * 100); return `<div class="skillbar"><a href="${skillLink(k)}">${esc(SKILLS[k]?.name || k)}</a>${pctBar(p, p < 50 ? 'mastery-0' : p < 80 ? 'mastery-1' : 'mastery-2')}<b>${v.c}/${v.t}</b></div>`; }).join('')}
    </div>
    <div class="card"><h2>التوصيات</h2>
      ${weakL.length ? `<p>راجع هذه الدروس قبل الاختبار القادم:</p><ul>${weakL.map(l => `<li><a href="#/lesson/${l.id}">${esc(l.title)}</a> <span class="muted small">(الحقيبة ص${l.pages[0]})</span></li>`).join('')}</ul>
        <button type="button" class="btn btn-green" id="remedial">${icon('bolt')} اختبار علاجي يركز على نقاط الضعف</button>` : '<p>أداء ممتاز في جميع المهارات (70% فأكثر). استمر في التدريب على مستوى الإتقان.</p>'}
    </div>
    <div class="card"><div class="row"><h2 style="margin:0">الحلول التفصيلية</h2><span class="spacer"></span><button type="button" class="btn btn-sm" id="onlyWrong">الأخطاء فقط</button></div><div id="sols"></div></div>
    <div class="row"><a class="btn" href="#/exams">اختبار جديد</a><a class="btn btn-ghost" href="#/progress">تقدمي</a></div>`;

  const sols = box.querySelector('#sols');
  const drawSols = (onlyWrong) => {
    sols.innerHTML = '';
    results.forEach((r, i) => {
      if (onlyWrong && r.ok) return;
      const w = document.createElement('div'); w.className = 'qcard-wrap'; w.style.marginTop = '12px'; sols.appendChild(w);
      w.innerHTML = `<div class="qcard ${r.ok ? 'is-ok' : 'is-bad'}"><div class="qhead"><span class="qnum">${i + 1}</span><span class="chips"><span class="chip ${r.ok ? 'chip-ok' : 'chip-bad'}">${r.ok ? 'صحيحة' : r.blank ? 'بدون إجابة' : 'خاطئة'}</span><span class="chip">${esc(r.q.skillName || '')}</span>${r.q.src === 'book' ? `<span class="chip chip-book">الحقيبة ص${r.q.page}</span>` : ''}</span></div>
        <div class="qprompt">${md(r.q.prompt)}</div>${r.q.visual ? `<div class="qvisual">${r.q.visual}</div>` : ''}
        <p class="final">الإجابة الصحيحة: ${md(answerMd(r.q.ans))}</p>
        <details><summary>الحل التفصيلي</summary><ol class="steps">${(r.q.solution || []).map(s => `<li>${md(s)}</li>`).join('')}</ol>${r.q.why ? `<div class="note-mistake"><b>خطأ شائع:</b> ${md(r.q.why)}</div>` : ''}</details></div>`;
    });
  };
  drawSols(false);
  let ow = false;
  box.querySelector('#onlyWrong').addEventListener('click', e => { ow = !ow; e.target.textContent = ow ? 'كل الأسئلة' : 'الأخطاء فقط'; drawSols(ow); });
  box.querySelector('#remedial')?.addEventListener('click', () => {
    const qs = shuffle(weakS.flatMap(s => [makeQ(s, 1), makeQ(s, 2)])).slice(0, 10);
    runSession(box, qs, { title: 'اختبار علاجي', mode: 'train', backHref: '#/exams' });
    window.scrollTo(0, 0);
  });
  window.scrollTo(0, 0);
}
