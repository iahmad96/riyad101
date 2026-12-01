// قسم «إثراء»: قصة كل وحدة بعيدًا عن الحسابات
import { esc, icon } from './_shared.js';
import { COURSE } from '../../../content/course.js';
import { ENRICH, ENRICH_INTRO } from '../../../content/enrich.js';

const badge = '<span class="chip" style="background:var(--green-soft);color:var(--green);border-radius:99px;padding:2px 10px;font-size:.78rem">محتوى إثرائي من خارج الحقيبة</span>';

export function render(el, [unitId]) {
  const item = ENRICH.find(x => x.unit === unitId);
  if (item) return renderUnit(el, item);
  el.innerHTML = `<div class="page-head"><h1>إثراء: قصة الرياضيات</h1>
      <p class="muted">بعيدًا عن الأرقام: ماذا تتعلم في كل وحدة، ومن أين جاءت الفكرة، وأين تقابلها في حياتك.</p>${badge}</div>
    <div class="card"><h2>${esc(ENRICH_INTRO.title)}</h2>${ENRICH_INTRO.text.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="grid g3">${ENRICH.map(x => { const u = COURSE.units.find(v => v.id === x.unit);
      return `<a class="tile" href="#/enrich/${x.unit}"><span class="ti">${icon('star')}</span><small>الوحدة ${u ? u.n : ''}</small><b>${esc(x.title)}</b><small>${esc(x.tag)}</small></a>`; }).join('')}</div>`;
}

function renderUnit(el, x) {
  const u = COURSE.units.find(v => v.id === x.unit);
  const i = ENRICH.indexOf(x), next = ENRICH[i + 1];
  el.innerHTML = `<div class="crumbs"><a href="#/enrich">إثراء</a></div>
    <div class="page-head"><small class="muted">الوحدة ${u ? u.n : ''}</small><h1>${esc(x.title)}</h1><p class="muted">${esc(x.tag)}</p></div>
    <div class="card"><h2>ماذا أتعلم؟</h2>${x.what.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="card"><h2>القصة: كيف وُلدت الفكرة؟</h2>
      <ol class="enr-time">${x.story.map(([when, txt]) => `<li><b>${esc(when)}</b><span>${esc(txt)}</span></li>`).join('')}</ol></div>
    <div class="card"><h2>أين أستخدمها؟</h2>
      <div class="grid g2">${x.uses.map(([t, d]) => `<div class="enr-use"><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')}</div></div>
    <div class="card" style="border-inline-start:4px solid var(--green)"><h2>فكرة تتأمل فيها</h2><p>${esc(x.think)}</p></div>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      ${u ? `<a class="btn" href="#/lessons">دروس الوحدة ${u.n}</a>` : ''}
      ${next ? `<a class="btn btn-primary" href="#/enrich/${next.unit}">التالي: ${esc(next.title)}</a>` : `<a class="btn btn-primary" href="#/enrich">العودة لقسم الإثراء</a>`}
    </div>`;
}
