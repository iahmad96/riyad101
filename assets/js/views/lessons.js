import { COURSE, unitProgress, lessonDone, store, esc, pctBar } from './_shared.js';
import { getConfig } from '../core/config.js';

export function render(el) {
  const cfg = getConfig();
  const examSet = new Set(cfg.examLessons || []);
  el.innerHTML = `
    <div class="page-head"><h1>الدروس</h1><p class="muted">${COURSE.units.length} وحدات حسب ترتيب الحقيبة التدريبية. يكتمل الدرس عند اجتياز اختباره القصير (70% فأكثر).</p>
    ${examSet.size ? `<div class="notice">حدد المدرب الدروس المطلوبة للاختبار القادم وهي مميزة بعلامة <span class="chip chip-book">مطلوب للاختبار</span></div>` : ''}</div>
    ${COURSE.units.map(u => { const p = unitProgress(u); return `
      <section class="card unit-card" id="${u.id}">
        <div class="row"><h2 style="margin:0">الوحدة ${u.n}: ${esc(u.title)}</h2><span class="spacer"></span><span class="chip">الحقيبة ص${u.pages[0]}–${u.pages[1]}</span><span class="chip">${u.hours} ساعات</span></div>
        <p class="muted small" style="margin:6px 0">${esc(u.goal)}</p>
        <div class="row" style="margin-bottom:6px"><div style="flex:1">${pctBar(p.pct)}</div><span class="small muted">${p.done}/${p.total}</span></div>
        <div>${u.lessons.map(l => { const st = store.lesson(l.id); return `
          <a class="lesson-row ${lessonDone(l.id) ? 'done' : ''}" href="#/lesson/${l.id}">
            <span class="num">${lessonDone(l.id) ? '✓' : l.n}</span>
            <span class="lt">${esc(l.title)}<small>ص${l.pages[0]}${l.pages[1] !== l.pages[0] ? '–' + l.pages[1] : ''}${st?.quizBest != null ? ` · أفضل نتيجة ${st.quizBest}%` : st?.opened ? ' · تمت زيارته' : ''}</small></span>
            ${examSet.has(l.id) ? '<span class="chip chip-book">مطلوب للاختبار</span>' : ''}
          </a>`; }).join('')}</div>
        ${(cfg.attachments || []).filter(a => a.unit === u.id).map(a => `<a class="chip" href="${esc(a.url)}" target="_blank" rel="noopener" style="margin-top:8px">📎 ${esc(a.title)}</a>`).join(' ')}
        <div class="row" style="margin-top:10px"><a class="btn btn-sm" href="#/practice?unit=${u.id}">تدريبات الوحدة</a><a class="btn btn-sm" href="#/exams?type=unit&unit=${u.id}">اختبار الوحدة</a><a class="btn btn-sm" href="#/library?unit=${u.id}">ملخص الوحدة</a></div>
      </section>`; }).join('')}`;
  if (location.hash.includes('#u')) { const id = location.hash.split('#').pop(); setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 30); }
}
