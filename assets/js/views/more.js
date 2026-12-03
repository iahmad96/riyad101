import { icon } from '../core/icons.js';
import { sectionHidden } from '../core/config.js';
import { SECTIONS, STUDENT_ONLY, TRAINER_ONLY } from '../app.js';
import { isTrainer, signOut } from '../core/gate.js';

export function render(el) {
  const list = SECTIONS.filter(s => s[0] !== 'home' && !(s[4] && sectionHidden(s[0])) && (!TRAINER_ONLY.includes(s[0]) || isTrainer()) && !(isTrainer() && STUDENT_ONLY.includes(s[0])));
  el.innerHTML = `<div class="page-head"><h1>جميع الأقسام</h1>${isTrainer() ? '<p class="muted">أنت داخل بصفة <b>المدرب</b>.</p>' : ''}</div>
    <div class="grid g3">${list.map(s => `<a class="tile" href="#/${s[0]}"><span class="ti">${icon(s[2])}</span><b>${s[1]}</b></a>`).join('')}</div>
    <p style="margin-top:18px;text-align:center"><button class="btn btn-ghost" id="signOut">تسجيل الخروج (للدخول بشعبة أخرى أو بصفة المدرب)</button></p>`;
  el.querySelector('#signOut').addEventListener('click', () => { if (confirm('تسجيل الخروج؟ تقدمك محفوظ على هذا الجهاز ولن يُحذف.')) signOut(); });
}
