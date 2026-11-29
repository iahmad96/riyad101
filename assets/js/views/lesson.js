import { ALL_LESSONS, lessonById, COURSE, FOUNDATION, SKILLS, blocksHTML, mountBlocks, lessonHead, lessonDone, store, esc, md, icon, renderQuestion, makeQ } from './_shared.js';
import { bookBySkills, bookQ } from '../engine/bank.js';
import { getConfig } from '../core/config.js';
import { shuffle } from '../core/util.js';

export function render(el, [id]) {
  const l = lessonById(id);
  if (!l) { el.innerHTML = '<div class="empty"><h2>الدرس غير موجود</h2><a class="btn" href="#/lessons">قائمة الدروس</a></div>'; return; }
  const u = COURSE.units.find(x => x.id === l.unit);
  const idx = ALL_LESSONS.indexOf(l), prev = ALL_LESSONS[idx - 1], next = ALL_LESSONS[idx + 1];
  store.lessonOpened(l.id);
  const st = store.lesson(l.id);
  const note = getConfig().lessonNotes?.[l.id];
  const pre = l.prereq.map(p => FOUNDATION.find(f => f.id === p)).filter(Boolean);
  const pages = l.pages[0] === l.pages[1] ? `ص ${l.pages[0]}` : `ص ${l.pages[0]}–${l.pages[1]}`;
  const bookEx = bookBySkills(l.skills).filter(b => b[0] === l.unit);

  el.innerHTML = `
    ${lessonHead(l, u)}
    <header class="lesson-head">
      <div class="chips" style="margin-bottom:6px"><span class="chip">الوحدة ${u.n} · الدرس ${l.n}</span><span class="chip chip-book" title="الصفحات المرتبطة في الحقيبة التدريبية">الحقيبة ${pages}</span>
        ${lessonDone(l.id) ? '<span class="chip chip-ok">✓ مكتمل</span>' : st?.quizBest != null ? `<span class="chip">أفضل نتيجة ${st.quizBest}%</span>` : ''}</div>
      <h1>${md(l.title)}</h1>
      <h3 style="margin-top:10px">أهداف الدرس</h3>
      <ul>${l.objectives.map(o => `<li>${md(o)}</li>`).join('')}</ul>
      ${pre.length ? `<div class="prereq small"><b>مهارات سابقة لازمة:</b> ${pre.map(p => { const m = store.mastery(p.id); return `<a class="chip" href="#/foundation/${p.id}">${esc(p.title)}${m != null ? ` · ${m}%` : ''}</a>`; }).join('')}<br><span class="muted">إن شعرت بصعوبة، راجع المهارة من قسم تأسيس الرياضيات أولًا.</span></div>` : ''}
    </header>
    ${note ? `<div class="notice"><b>ملاحظة المدرب:</b> ${md(note)}</div>` : ''}
    <nav class="toc no-print" aria-label="محتويات الدرس"><a href="#" data-jump="explain">الشرح</a><a href="#" data-jump="summary">الملخص</a><a href="#" data-jump="quiz">الاختبار القصير</a>${bookEx.length ? '<a href="#" data-jump="book">تمارين الحقيبة</a>' : ''}</nav>
    <section id="explain">${blocksHTML(l.blocks, { lessonId: l.id })}</section>
    <section class="card" id="summary" style="margin-top:18px">
      <h2>ملخص الدرس</h2><ul class="summary">${l.summary.map(s => `<li>${md(s)}</li>`).join('')}</ul>
      <a class="btn btn-sm" href="#/library?unit=${u.id}">كل قوانين الوحدة</a>
    </section>
    <section class="card" id="quiz">
      <div class="row"><h2 style="margin:0">الاختبار القصير</h2><span class="spacer"></span><button type="button" class="btn btn-sm" id="newQuiz">${icon('refresh')} أسئلة جديدة</button></div>
      <p class="muted small">5 أسئلة. تُحتسب المحاولة الأولى فقط لكل سؤال. يكتمل الدرس عند الحصول على 70% فأكثر.</p>
      <div id="quizBody"></div><div id="quizResult" aria-live="polite"></div>
    </section>
    ${bookEx.length ? `<section class="card" id="book"><h2>تمارين الحقيبة المرتبطة</h2><p class="muted small">${bookEx.length} تمارين من نهاية الوحدة (ص${u.exercisesPage.join('–')}) تخص هذا الدرس.</p><a class="btn" href="#/practice?book=${l.id}">حلّ تمارين الحقيبة لهذا الدرس</a></section>` : ''}
    <nav class="lesson-nav no-print">
      ${prev ? `<a class="btn" href="#/lesson/${prev.id}">→ ${esc(prev.title.length > 30 ? prev.title.slice(0, 30) + '…' : prev.title)}</a>` : '<span></span>'}
      ${next ? `<a class="btn btn-primary" href="#/lesson/${next.id}">${esc(next.title.length > 30 ? next.title.slice(0, 30) + '…' : next.title)} ←</a>` : '<a class="btn btn-primary" href="#/exams">الاختبارات التجريبية ←</a>'}
    </nav>`;

  mountBlocks(el.querySelector('#explain'), l.blocks, { lessonId: l.id });
  el.querySelectorAll('[data-jump]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); el.querySelector('#' + a.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));

  const buildQuiz = () => {
    const qs = [];
    const sk = shuffle(l.skills);
    for (let i = 0; qs.length < 4; i++) qs.push(makeQ(sk[i % sk.length], i < 2 ? 1 : 2));
    if (bookEx.length) qs.push(bookQ(shuffle(bookEx)[0])); else qs.push(makeQ(sk[0], 2));
    const body = el.querySelector('#quizBody'), res = el.querySelector('#quizResult');
    body.innerHTML = qs.map((_, i) => `<div class="qcard-wrap" data-i="${i}"></div>`).join(''); res.innerHTML = '';
    const first = new Array(qs.length).fill(null);
    qs.forEach((q, i) => renderQuestion(body.children[i], q, {
      mode: 'practice', number: i + 1,
      onResult: r => {
        if (r.first) first[i] = r.ok;
        if (first.every(x => x !== null)) {
          const score = Math.round(first.filter(Boolean).length / qs.length * 100);
          store.lessonQuiz(l.id, score);
          res.innerHTML = `<div class="notice ${score >= 70 ? '' : 'notice-warn'}" style="margin-top:12px"><b>نتيجتك: ${score}%</b> — ${score >= 70 ? 'أحسنت! اكتمل الدرس. ' + (next ? `<a href="#/lesson/${next.id}">انتقل للدرس التالي</a>` : '') : 'لم تصل إلى 70% بعد. راجع الأمثلة والأخطاء الشائعة ثم جرّب «أسئلة جديدة». الأسئلة الخاطئة سُجلت في <a href="#/mistakes">دفتر الأخطاء</a>.'}</div>`;
        }
      }
    }));
  };
  el.querySelector('#newQuiz').addEventListener('click', buildQuiz);
  buildQuiz();
}
