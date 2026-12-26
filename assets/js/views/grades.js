// «درجاتي»: الطالب يرى درجتي الشهريين للاسم المسجّل به فقط
import { esc, toast } from '../core/util.js';
import { currentSection, setGradesPw } from '../core/gate.js';
import { myGrades } from '../core/grades.js';
import { surveyDue } from '../core/survey.js';
import { surveyForm } from './survey.js';

const cell = (v, note) => v == null ? `<b class="muted" style="font-size:1rem">${esc(note || 'لم يُرصد')}</b>` : `<b style="font-size:1.6rem">${v}</b><span class="muted"> / 20</span>`;

export function gradesCard(r) {
  const full = r.y != null, hasB = r.b != null;
  const tot = r.m1 != null && r.m2 != null ? r.m1 + r.m2 + (r.y ?? 0) + (r.b ?? 0) : null;
  const max = (full ? 60 : 40) + (hasB ? 5 : 0);
  const box = (label, inner, wide) => `<div class="card" style="padding:10px 4px;margin:0${wide ? ';grid-column:1/-1' : ''}"><p class="muted small" style="margin:0 0 4px">${label}</p>${inner}</div>`;
  const n = (full ? 3 : 2) + (hasB ? 1 : 0);
  return `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;text-align:center">
      ${box('الشهري الأول', cell(r.m1))}
      ${box('الشهري الثاني', cell(r.m2, r.n2 || 'لم يُرصد'))}
      ${full ? box('أعمال السنة', cell(r.y)) : ''}
      ${hasB ? box('تدريب زائد', `<b dir="ltr" style="font-size:1.6rem">+${r.b}</b><span class="muted"> / 5</span>`) : ''}
      ${box('المجموع', tot == null ? '<b class="muted">—</b>' : `<b style="font-size:1.6rem">${tot}</b><span class="muted"> / ${max}</span>`, n % 2 === 0)}
    </div>${hasB ? '<p class="muted small" style="margin:6px 0 0;text-align:center">التدريب الزائد: كل 5 تدريبات أو اختبارات تجريبية = درجة، بحد أقصى 5</p>' : ''}`;
}

/** يرسم درجات الطالب داخل box (تُستخدم هنا وفي صفحة «المزيد»). short: رابط للاستبيان بدل النموذج كاملًا */
export async function fillGrades(box, short = false) {
  box.innerHTML = '<p class="muted small">جاري تحميل درجاتك…</p>';
  const g = await myGrades();
  // الدرجة لا تظهر حتى يجاوب الطالب على الاستبيان
  if (g.st === 'ok' && surveyDue()) {
    if (short) box.innerHTML = '<p class="small">درجتك جاهزة. جاوب على استبيان قصير بدون اسمك وتظهر لك مباشرة.</p><a class="btn btn-primary" href="#/grades">ابدأ الاستبيان</a>';
    else surveyForm(box, () => { fillGrades(box); window.scrollTo(0, 0); });
    return;
  }
  if (g.st === 'ok') { box.innerHTML = gradesCard(g.r) + `<p class="small muted">إن كانت لديك ملاحظة على درجتك فراجع المدرب.</p>`; return; }
  if (g.st === 'none') { box.innerHTML = `<p class="small">لم نجد درجة باسم «${esc(g.name)}» في شعبة ${esc(currentSection())}. تأكد أن اسمك مكتوب كما سجّلته في الاختبار (تقدر تعدله من صفحة «المزيد»)، أو راجع المدرب.</p>`; return; }
  if (g.st === 'pw') {
    box.innerHTML = `<p class="small">لعرض درجاتك اكتب كلمة مرور شعبتك مرة واحدة.</p><form class="row" style="gap:8px"><input class="input" type="password" inputmode="numeric" dir="ltr" autocomplete="off" style="flex:1;text-align:center"><button class="btn btn-primary">عرض</button></form>`;
    box.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      if (await setGradesPw(currentSection(), e.target.querySelector('input').value)) fillGrades(box, short);
      else toast('كلمة المرور غير صحيحة لهذه الشعبة', 'bad');
    });
    return;
  }
  box.innerHTML = '<p class="small">تعذّر تحميل الدرجات. تأكد من الاتصال وحاول مرة أخرى.</p>';
}

export async function render(el) {
  el.innerHTML = `<div class="page-head"><h1>درجاتي</h1><p class="muted">درجاتك في الاختبارين الشهريين وأعمال السنة والتدريب الزائد.</p></div><div class="card" id="gBox"></div>`;
  await fillGrades(el.querySelector('#gBox'));
}
