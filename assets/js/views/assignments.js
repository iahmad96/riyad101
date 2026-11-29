import { COURSE, SKILLS, store, esc, md, icon } from './_shared.js';
import { buildSet, skillsOfUnit } from '../engine/bank.js';
import { renderQuestion, grade } from '../engine/runner.js';
import { answerMd } from '../core/checker.js';
import { opt } from '../core/mathx.js';
import { LETTERS, safeStore, toast } from '../core/util.js';

const KEY = 'riyad101:assignment';

export function render(el, _, params) {
  const saved = safeStore.get(KEY, null);
  el.innerHTML = `
    <div class="page-head no-print"><h1>نماذج الواجبات</h1>
      <div class="notice small">هذه النماذج <b>تدريبية</b> وليست الواجبات الرسمية للمقرر إلا إذا اعتمدها المدرب.</div></div>
    <form class="card no-print" id="af">
      <div class="grid g2">
        <div class="field"><span>الوحدة</span><select class="input" name="unit">${COURSE.units.map(u => `<option value="${u.id}" ${(params.unit || saved?.unit) === u.id ? 'selected' : ''}>الوحدة ${u.n}: ${esc(u.title)}</option>`).join('')}</select></div>
        <div class="field"><span>عدد الأسئلة</span><select class="input" name="count"><option>6</option><option selected>10</option><option>15</option></select></div>
        <div class="field"><span>الصعوبة</span><select class="input" name="lv"><option value="grad">متدرجة (تأسيس ← إتقان)</option><option value="1">التأسيس</option><option value="2">التطبيق</option><option value="3">الإتقان</option></select></div>
        <div class="field"><span>أسئلة من تمارين الحقيبة</span><select class="input" name="book"><option value="0.3">نعم (حوالي الثلث)</option><option value="0">لا، أسئلة جديدة فقط</option></select></div>
      </div>
      <button class="btn btn-primary btn-block">${icon('doc')} إنشاء نموذج جديد</button>
    </form>
    <div id="asg"></div>`;
  const f = el.querySelector('#af');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const unit = f.unit.value, count = +f.count.value, lv = f.lv.value;
    let qs;
    if (lv === 'grad') {
      const n1 = Math.round(count * 0.3), n3 = Math.round(count * 0.2), n2 = count - n1 - n3;
      const book = buildSet({ units: [unit], count: Math.round(count * +f.book.value), includeBook: true, bookShare: 1 }).filter(q => q.src !== 'gen');
      const rest = count - book.length;
      qs = [...book, ...buildSet({ units: [unit], count: Math.round(rest * n1 / count) || 1, levels: [1], includeBook: false }),
        ...buildSet({ units: [unit], count: Math.round(rest * n2 / count), levels: [2], includeBook: false }),
        ...buildSet({ units: [unit], count: Math.max(1, rest - Math.round(rest * n1 / count) - Math.round(rest * n2 / count)), levels: [3], includeBook: false })];
      qs = qs.slice(0, count);
      qs.sort((a, b) => (a.src === 'book' ? 0 : a.level) - (b.src === 'book' ? 0 : b.level));
    } else qs = buildSet({ units: [unit], count, levels: [+lv], includeBook: +f.book.value > 0, bookShare: +f.book.value });
    const model = { unit, no: (saved?.no || 0) + 1, date: new Date().toLocaleDateString('ar-SA-u-nu-latn'), qs };
    safeStore.set(KEY, model);
    show(el.querySelector('#asg'), model);
  });
  if (saved?.qs?.length) show(el.querySelector('#asg'), saved);
}

function show(box, model) {
  const u = COURSE.units.find(x => x.id === model.unit);
  box.innerHTML = `
    <div class="card no-print"><div class="row">
      <b>نموذج رقم ${model.no} — الوحدة ${u.n}</b><span class="spacer"></span>
      <button type="button" class="btn btn-green" data-a="solve">${icon('pencil')} الحل داخل الموقع</button>
      <button type="button" class="btn" data-a="print">طباعة / PDF بدون حلول</button>
      <button type="button" class="btn" data-a="printkey">طباعة مع الإجابات النموذجية</button>
    </div><p class="muted small" style="margin:6px 0 0">لحفظ النموذج PDF: اختر «طباعة» ثم «حفظ كـ PDF» من نافذة الطباعة.</p></div>
    <div class="print-sheet card" id="sheet"></div>
    <div class="print-sheet card" id="key" hidden style="break-before:page"></div>`;
  const sheet = box.querySelector('#sheet'), key = box.querySelector('#key');
  const header = (title) => `<div class="ph"><div class="row"><b>الرياضيات — رياض 101</b><span class="spacer"></span><span>${title}</span></div>
    <div class="row small" style="margin-top:4px"><span>الوحدة ${u.n}: ${esc(u.title)}</span><span class="spacer"></span><span>نموذج ${model.no} · ${esc(model.date)}</span></div>
    <div class="row small print-only" style="margin-top:8px;gap:30px"><span>اسم المتدرب: ......................................</span><span>الرقم التدريبي: ....................</span></div>
    <p class="small muted" style="margin:6px 0 0">نموذج تدريبي وليس الواجب الرسمي إلا إذا اعتمده المدرب.</p></div>`;
  const qBody = (q) => {
    if (q.ans.type === 'mcq') return `<div class="opts">${q.ans.options.map((o, i) => `<div class="opt"><span class="ol">${LETTERS[i]}</span><span>${opt(o)}</span></div>`).join('')}</div>`;
    if (q.ans.type === 'fields') return q.ans.fields.map(fl => `<div class="row small"><span>${md(fl.label)}:</span><span class="answer-lines" style="flex:1"></span></div>`).join('');
    return '<div class="answer-lines"></div><div class="answer-lines"></div>';
  };
  const drawSheet = () => {
    sheet.innerHTML = header('ورقة الأسئلة') + model.qs.map((q, i) => `<div class="pq"><div class="row" style="align-items:flex-start;flex-wrap:nowrap"><b style="flex:none">${i + 1})</b><div style="min-width:0;flex:1">${md(q.prompt)}${q.src === 'book' ? ` <span class="chip chip-book">الحقيبة ص${q.page}</span>` : ''}</div></div>${q.visual ? `<div class="qvisual">${q.visual}</div>` : ''}${qBody(q)}</div>`).join('');
  };
  key.innerHTML = header('الإجابات النموذجية') + `<ol>${model.qs.map(q => `<li class="pq"><b>${md(answerMd(q.ans))}</b>${q.solution?.length ? `<ol class="steps small">${q.solution.map(s => `<li>${md(s)}</li>`).join('')}</ol>` : ''}</li>`).join('')}</ol>`;
  drawSheet();

  box.querySelector('[data-a=print]').addEventListener('click', () => { key.hidden = true; window.print(); });
  box.querySelector('[data-a=printkey]').addEventListener('click', () => { key.hidden = false; window.print(); });
  box.querySelector('[data-a=solve]').addEventListener('click', () => {
    key.hidden = true;
    const vals = model.qs.map(() => null);
    sheet.innerHTML = header('الحل داخل الموقع') + model.qs.map((_, i) => `<div class="qcard-wrap" data-i="${i}"></div>`).join('') +
      `<button type="button" class="btn btn-primary btn-block no-print" id="grade" style="margin-top:14px">تصحيح الواجب</button><div id="gres" aria-live="polite"></div>`;
    model.qs.forEach((q, i) => renderQuestion(sheet.querySelector(`[data-i="${i}"]`), q, { mode: 'sim', number: i + 1, onChange: v => { vals[i] = v; } }));
    sheet.querySelector('#grade').addEventListener('click', () => {
      let c = 0;
      model.qs.forEach((q, i) => {
        const g = grade(q, vals[i]);
        if (g.ok) c++;
        if (!g.blank) store.recordAttempt({ skill: q.skill, lesson: q.lesson, ok: g.ok, src: 'assignment', q, userAns: Array.isArray(vals[i]) ? JSON.stringify(vals[i]) : q.ans.type === 'mcq' ? answerMd({ ...q.ans, correct: vals[i] }) : String(vals[i]), correctAns: answerMd(q.ans) });
        const w = sheet.querySelector(`[data-i="${i}"]`);
        w.querySelector('.qcard').classList.add(g.ok ? 'is-ok' : 'is-bad');
        w.querySelector('.qcard').insertAdjacentHTML('beforeend', `<div class="fb ${g.ok ? 'fb-ok' : 'fb-bad'}">${g.ok ? '✓ صحيحة' : g.blank ? 'لم تُجب' : '✗ خاطئة'} — الإجابة: ${md(answerMd(q.ans))}</div>
          <details class="qsolution"><summary>الحل التفصيلي</summary><ol class="steps">${(q.solution || []).map(s => `<li>${md(s)}</li>`).join('')}</ol></details>`);
      });
      sheet.querySelector('#grade').disabled = true;
      sheet.querySelector('#gres').innerHTML = `<div class="notice" style="margin-top:12px"><b>النتيجة: ${c} من ${model.qs.length} (${Math.round(c / model.qs.length * 100)}%)</b>. الأخطاء أُضيفت إلى دفتر الأخطاء.</div>`;
      toast(`نتيجتك ${c}/${model.qs.length}`, c / model.qs.length >= 0.7 ? 'ok' : 'info');
    });
  });
}
