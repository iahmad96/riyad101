import { SKILLS, store, esc, md, icon, lessonById, skillLink } from './_shared.js';
import { makeQ, bookQ, BOOK_ALL } from '../engine/bank.js';
import { runSession } from '../engine/session.js';
import { today, fmtDate, ask } from '../core/util.js';

// إعادة بناء سؤال للمراجعة: سؤال مشابه بقيم جديدة إن أمكن، وإلا السؤال الأصلي
function reviewQ(m) {
  let q;
  if (m.id.startsWith('book:')) { const b = BOOK_ALL.find(x => `book:${x[0]}:${x[1]}` === m.id); if (b) q = bookQ(b); }
  if (!q && m.gen && SKILLS[m.gen.skill]) q = makeQ(m.gen.skill, m.gen.level);
  if (!q) return null;
  q.reviewKey = m.id;
  return q;
}

export function render(el, _, params) {
  let tab = params.tab || 'due';
  const draw = () => {
    const all = Object.values(store.state.mistakes).sort((a, b) => b.t - a.t);
    const due = store.dueMistakes();
    const list = tab === 'due' ? due : tab === 'done' ? all.filter(m => m.resolved) : all.filter(m => !m.resolved);
    el.innerHTML = `
      <div class="page-head"><h1>دفتر الأخطاء الشخصي</h1>
        <p class="muted">يُسجَّل هنا تلقائيًا كل سؤال تخطئ فيه من المحاولة الأولى. تعود إليك الأسئلة بنظام <b>التكرار المتباعد</b>: بعد يوم، ثم يومين، ثم 4، ثم 8، ثم 16 يومًا؛ وأي خطأ يعيد السؤال إلى البداية. بعد 5 مراجعات صحيحة متتالية يُعتبر الخطأ معالجًا.</p></div>
      <div class="card"><div class="row">
        <div><b style="font-size:1.4rem">${due.length}</b> <span class="muted">مستحقة للمراجعة اليوم</span></div><span class="spacer"></span>
        <button type="button" class="btn btn-green" id="rev" ${due.length ? '' : 'disabled'}>${icon('refresh')} ابدأ مراجعة اليوم</button></div></div>
      <div class="seg" role="tablist" style="margin-bottom:12px">${[['due', `المستحقة (${due.length})`], ['open', `قيد المعالجة (${all.filter(m => !m.resolved).length})`], ['done', `تم إتقانها (${all.filter(m => m.resolved).length})`]].map(([v, t]) => `<button type="button" data-tab="${v}" class="${tab === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div id="sess"></div>
      <div id="ml">${list.length ? list.map(m => {
        const l = m.lesson && lessonById(m.lesson);
        return `<div class="card">
          <div class="chips" style="margin-bottom:6px"><span class="chip">${esc(SKILLS[m.skill]?.name || 'مهارة')}</span><span class="chip chip-bad">أخطأت ${m.count} ${m.count > 1 ? 'مرات' : 'مرة'}</span>
            ${m.resolved ? '<span class="chip chip-ok">تم إتقانه</span>' : `<span class="chip">المراجعة ${m.due <= today() ? 'اليوم' : 'في ' + esc(m.due)}</span><span class="chip">المرحلة ${m.box}/5</span>`}<span class="chip">${fmtDate(m.t)}</span></div>
          <div class="qprompt">${md(m.prompt)}</div>
          <table class="tbl small"><tr><th style="width:110px">إجابتك</th><td class="chip-bad" style="background:none">${md(m.userAns || '—')}</td></tr><tr><th>الإجابة الصحيحة</th><td>${md(m.correctAns || '')}</td></tr>
          ${m.why ? `<tr><th>تفسير الخطأ</th><td>${md(m.why)}</td></tr>` : ''}</table>
          ${m.solution?.length ? `<details><summary class="small">الحل التفصيلي</summary><ol class="steps small">${m.solution.map(s => `<li>${md(s)}</li>`).join('')}</ol></details>` : ''}
          <div class="row" style="margin-top:8px">
            ${l ? `<a class="btn btn-sm" href="#/lesson/${l.id}">الدرس: ${esc(l.title.slice(0, 28))}</a>` : SKILLS[m.skill] ? `<a class="btn btn-sm" href="${skillLink(m.skill)}">مراجعة المهارة</a>` : ''}
            ${SKILLS[m.skill] ? `<button type="button" class="btn btn-sm btn-green" data-sim="${esc(m.id)}">3 أسئلة مشابهة</button>` : ''}
            <span class="spacer"></span><button type="button" class="btn btn-sm btn-ghost" data-del="${esc(m.id)}">حذف</button></div>
        </div>`; }).join('') : `<div class="empty">${tab === 'due' ? 'لا توجد أسئلة مستحقة للمراجعة اليوم. 👍' : 'لا توجد عناصر.'}</div>`}</div>`;
    el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
    el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => { if (await ask('حذف هذا العنصر من دفتر الأخطاء؟', { ok: 'حذف', danger: true })) { store.deleteMistake(b.dataset.del); draw(); } }));
    el.querySelectorAll('[data-sim]').forEach(b => b.addEventListener('click', () => {
      const m = store.state.mistakes[b.dataset.sim];
      const lv = m.gen?.level || 1;
      el.querySelector('#ml').hidden = true;
      runSession(el.querySelector('#sess'), [1, 2, 3].map(k => makeQ(m.skill, Math.min(3, Math.max(1, lv + k - 2)))), { title: 'أسئلة مشابهة', backHref: '#/mistakes?x=' + Date.now() });
    }));
    el.querySelector('#rev').addEventListener('click', () => {
      const qs = store.dueMistakes().map(reviewQ).filter(Boolean);
      el.querySelector('#ml').hidden = true;
      runSession(el.querySelector('#sess'), qs, {
        title: 'مراجعة اليوم (تكرار متباعد)', mode: 'review',
        onAnswer: (q, ok) => store.reviewMistake(q.reviewKey, ok),
        backHref: '#/mistakes?x=' + Date.now()
      });
    });
  };
  draw();
}
