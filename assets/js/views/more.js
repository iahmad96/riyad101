import { icon } from '../core/icons.js';
import { sectionHidden } from '../core/config.js';
import { SECTIONS, STUDENT_ONLY, TRAINER_ONLY } from '../app.js';
import { isTrainer, isGuest, signOut, currentSection } from '../core/gate.js';
import { GUEST_HIDE, NAV_GROUPS } from '../app.js';
import { getName, setName } from '../core/attempts.js';
import { toast, esc } from '../core/util.js';

export function render(el) {
  const list = SECTIONS.filter(s => s[0] !== 'home' && !(s[4] && sectionHidden(s[0])) && (!TRAINER_ONLY.includes(s[0]) || isTrainer()) && !(isTrainer() && STUDENT_ONLY.includes(s[0])) && !(isGuest() && GUEST_HIDE.includes(s[0])));
  el.innerHTML = `<div class="page-head"><h1>جميع الأقسام</h1>${isGuest() ? '<p class="muted">أنت داخل بصفة <b>زائر</b> لاستعراض المنصة. لا تظهر لك بيانات الطلاب، ولا تُسجَّل محاولاتك.</p>' : isTrainer() ? '<p class="muted">أنت داخل بصفة <b>المدرب</b>.</p>' : `<p class="muted">شعبة ${esc(currentSection() || '')} · الاسم: <b id="nmShow">${esc(getName() || '—')}</b> <a href="#" id="nmEdit" class="small">تغيير</a></p><form id="nmForm" hidden class="row" style="gap:8px"><input class="input" name="n" value="${esc(getName())}" style="flex:1"><button class="btn btn-sm btn-primary">حفظ</button></form>`}</div>
    ${isTrainer() || isGuest() ? '' : '<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">درجاتي</h3><div id="myGrades"></div></div>'}
    ${NAV_GROUPS.map(([title, ids]) => { const items = ids.map(id => list.find(s => s[0] === id)).filter(Boolean); return items.length ? `<h2 class="more-h">${title}</h2><div class="tiles-sm">${items.map(s => `<a class="tile" href="#/${s[0]}"><span class="ti">${icon(s[2])}</span><b>${s[1]}</b></a>`).join('')}</div>` : ''; }).join('')}
    <p style="margin-top:18px;text-align:center"><button class="btn btn-ghost" id="signOut">تسجيل الخروج (للدخول بشعبة أخرى أو بصفة المدرب)</button></p>`;
  const gb = el.querySelector('#myGrades'); if (gb) import('./grades.js').then(m => m.fillGrades(gb, true));
  el.querySelector('#nmEdit')?.addEventListener('click', e => { e.preventDefault(); el.querySelector('#nmForm').hidden = false; });
  el.querySelector('#nmForm')?.addEventListener('submit', e => {
    e.preventDefault(); const v = e.target.n.value.trim();
    if (v.split(/\s+/).length < 2) return toast('اكتب اسمك الثنائي أو الثلاثي', 'bad');
    setName(v); el.querySelector('#nmShow').textContent = v; e.target.hidden = true; toast('تم تغيير الاسم', 'ok'); if (gb) import('./grades.js').then(m => m.fillGrades(gb, true));
  });
  el.querySelector('#signOut').addEventListener('click', () => { if (confirm('تسجيل الخروج؟ تقدمك محفوظ على هذا الجهاز ولن يُحذف.')) signOut(); });
}
