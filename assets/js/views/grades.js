// «درجاتي»: الطالب يرى درجتي الشهريين للاسم المسجّل به فقط
import { esc, toast } from '../core/util.js';
import { currentSection, setGradesPw } from '../core/gate.js';
import { myGrades } from '../core/grades.js';

const cell = (v, note) => v == null ? `<b class="muted" style="font-size:1rem">${esc(note || 'لم يُرصد')}</b>` : `<b style="font-size:1.6rem">${v}</b><span class="muted"> / 20</span>`;

export function gradesCard(r) {
  const parts = [r.m1, r.m2, r.y];
  const full = r.y != null;
  const tot = r.m1 != null && r.m2 != null ? r.m1 + r.m2 + (r.y ?? 0) : null;
  const max = full ? 60 : 40;
  const box = (label, inner) => `<div class="card" style="padding:10px 4px;margin:0"><p class="muted small" style="margin:0 0 4px">${label}</p>${inner}</div>`;
  return `<div style="display:grid;grid-template-columns:repeat(${full ? 2 : 3},1fr);gap:8px;text-align:center">
      ${box('الشهري الأول', cell(r.m1))}
      ${box('الشهري الثاني', cell(r.m2, r.n2 || 'لم يُرصد'))}
      ${full ? box('أعمال السنة', cell(r.y)) : ''}
      ${box('المجموع', tot == null ? '<b class="muted">—</b>' : `<b style="font-size:1.6rem">${tot}</b><span class="muted"> / ${max}</span>`)}
    </div>${r.b != null ? `<div class="card" style="padding:10px 4px;margin:8px 0 0;text-align:center"><p class="muted small" style="margin:0 0 4px">تدريب زائد</p><b dir="ltr" style="font-size:1.6rem">+${r.b}</b><span class="muted"> / 5</span><p class="muted small" style="margin:4px 0 0">على عدد التدريبات والاختبارات التجريبية: كل 5 محاولات = درجة</p></div>` : ''}`;
}

/** يرسم درجات الطالب داخل box (تُستخدم هنا وفي صفحة «المزيد») */
export async function fillGrades(box) {
  box.innerHTML = '<p class="muted small">جاري تحميل درجاتك…</p>';
  const g = await myGrades();
  if (g.st === 'ok') { box.innerHTML = gradesCard(g.r) + `<p class="small muted">إن كانت لديك ملاحظة على درجتك فراجع المدرب.</p>`; return; }
  if (g.st === 'none') { box.innerHTML = `<p class="small">لم نجد درجة باسم «${esc(g.name)}» في شعبة ${esc(currentSection())}. تأكد أن اسمك مكتوب كما سجّلته في الاختبار (تقدر تعدله من صفحة «المزيد»)، أو راجع المدرب.</p>`; return; }
  if (g.st === 'pw') {
    box.innerHTML = `<p class="small">لعرض درجاتك اكتب كلمة مرور شعبتك مرة واحدة.</p><form class="row" style="gap:8px"><input class="input" type="password" inputmode="numeric" dir="ltr" autocomplete="off" style="flex:1;text-align:center"><button class="btn btn-primary">عرض</button></form>`;
    box.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      if (await setGradesPw(currentSection(), e.target.querySelector('input').value)) fillGrades(box);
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
