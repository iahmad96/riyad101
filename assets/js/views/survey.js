// الاستبيان: نموذج الطالب (يظهر داخل «درجاتي» قبل الدرجة)، وصفحة النتائج للمدرب
import { esc, icon } from './_shared.js';
import { toast } from '../core/util.js';
import { SURVEY, QUESTIONS } from '../../../content/survey.js';
import { getDraft, saveDraft, submitSurvey, fetchSurvey } from '../core/survey.js';
import { getKey, setKey } from '../core/attempts.js';
import { keyForm, codeCard, SECS } from './attempts.js';

const question = (x, val) => {
  const opts = x.options || SURVEY.scale;
  return `<fieldset class="sv-q" data-q="${x.id}"><legend>${esc(x.q)}</legend>
    <div class="sv-opts" style="--n:${opts.length}">${opts.map((o, i) => `<label><input type="radio" name="${x.id}" value="${i + 1}"${val === i + 1 ? ' checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div></fieldset>`;
};

/** يرسم الاستبيان داخل box، وينادي done بعد الإرسال */
export function surveyForm(box, done) {
  const ans = getDraft();
  box.innerHTML = `<form id="svForm" novalidate>
    <h2 style="margin-top:0">قبل ما تشوف درجتك، قيّم تجربتك</h2>
    <p class="muted small">درجتك جاهزة وتظهر مباشرة بعد الإرسال، ولا تتأثر بإجاباتك. اسمك ما يُرسل مع الاستبيان، ويوصل للمدرب إجاباتك ورقم شعبتك وتاريخ اليوم فقط، فجاوب بصراحة.</p>
    ${SURVEY.groups.map(([title, qs]) => `<h3 class="sv-h">${esc(title)}</h3>${qs.map(x => question(x, ans[x.id])).join('')}`).join('')}
    <h3 class="sv-h">بكلامك (اختياري)</h3>
    ${SURVEY.texts.map(t => `<label class="sv-t"><span>${esc(t.q)}</span><textarea class="input" name="${t.id}" rows="3" maxlength="${SURVEY.maxText}">${esc(ans[t.id] || '')}</textarea></label>`).join('')}
    <div class="row" style="margin-top:12px"><span class="small muted" id="svCount" aria-live="polite"></span><span class="spacer"></span><button class="btn btn-primary">أرسل واعرض درجتي</button></div>
  </form>`;
  const form = box.querySelector('#svForm');
  const count = () => { form.querySelector('#svCount').textContent = `جاوبت على ${QUESTIONS.filter(x => ans[x.id]).length} من ${QUESTIONS.length}`; };
  count();
  form.addEventListener('input', e => {
    const t = e.target;
    ans[t.name] = t.type === 'radio' ? +t.value : t.value;
    t.closest('.sv-q')?.classList.remove('miss');
    saveDraft(ans); count();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const miss = QUESTIONS.filter(x => !ans[x.id]);
    form.querySelectorAll('.sv-q').forEach(f => f.classList.toggle('miss', miss.some(x => x.id === f.dataset.q)));
    if (miss.length) {
      const f = form.querySelector('.sv-q.miss');
      f.scrollIntoView({ behavior: 'smooth', block: 'center' }); f.querySelector('input').focus({ preventScroll: true });
      return toast(miss.length === 1 ? 'باقي سؤال واحد ما جاوبت عليه' : `باقي ${miss.length} أسئلة ما جاوبت عليها`, 'bad');
    }
    submitSurvey(ans);
    toast('شكرًا لك، وصلت إجاباتك', 'ok');
    done();
  });
}

// ===== نتائج الاستبيان (للمدرب) =====
export async function render(el, _parts, params = {}) {
  el.innerHTML = `<div class="page-head"><h1>${icon('chart')} نتائج الاستبيان</h1>
    <p class="muted">إجابات الطلاب بدون أسماء. كل طالب يجاوب قبل ما تظهر له درجاته.</p></div><div id="body"></div>`;
  const body = el.querySelector('#body'), again = () => render(el, _parts, params);
  if (!getKey()) return keyForm(body, again);
  body.innerHTML = '<div class="card"><p class="muted">جارٍ تحميل النتائج…</p></div>';
  let rows;
  try { rows = await fetchSurvey(); }
  catch (e) {
    if (e.message === 'key') { setKey(''); toast('كلمة السر غير صحيحة', 'bad'); return keyForm(body, again); }
    if (e.message === 'old-script') { codeCard(body); return; }
    body.innerHTML = '<div class="card"><p>تعذر تحميل النتائج. تأكد من الإنترنت وحاول مرة أخرى.</p><button class="btn" id="re">إعادة المحاولة</button></div>';
    body.querySelector('#re').addEventListener('click', again); return;
  }
  const sec = SECS.includes(params.sec) ? params.sec : '';
  const list = rows.filter(r => !sec || r.sec === sec);
  const vals = i => list.map(r => +r.a[i]).filter(v => v >= 1);
  const avg = L => (L.length ? L.reduce((s, v) => s + v, 0) / L.length : 0);
  let i = -1;
  const groups = SURVEY.groups.map(([title, qs]) => {
    const all = [];
    const lines = qs.map(x => {
      const v = vals(++i);
      if (x.options) return `<tr><td>${esc(x.q)}</td><td class="small">${x.options.map((o, k) => `${esc(o)}: <b>${v.filter(n => n === k + 1).length}</b>`).join(' · ')}</td></tr>`;
      all.push(...v);
      return `<tr><td>${esc(x.q)}</td><td style="white-space:nowrap"><b>${avg(v).toFixed(1)}</b> <span class="muted small">من 5</span></td></tr>`;
    }).join('');
    return `<div class="card"><div class="row"><h2 style="margin:0">${esc(title)}</h2><span class="spacer"></span><b>${avg(all).toFixed(1)} من 5</b></div><table class="tbl">${lines}</table></div>`;
  }).join('');
  const texts = SURVEY.texts.map((t, k) => {
    const L = list.map(r => String(r.x[k] || '').trim()).filter(Boolean);
    return `<div class="card"><h2>${esc(t.q)}</h2>${L.length ? `<ul>${L.map(v => `<li style="overflow-wrap:anywhere">${esc(v)}</li>`).join('')}</ul>` : '<p class="muted">لا توجد ملاحظات بعد.</p>'}</div>`;
  }).join('');
  body.innerHTML = `
    <div class="toc"><a href="#/survey" class="${sec ? '' : 'chip-ok'}">كل الشعب</a>${SECS.map(s => `<a href="#/survey?sec=${s}" class="${s === sec ? 'chip-ok' : ''}">شعبة ${s}</a>`).join('')}</div>
    <div class="card"><small class="muted">عدد الردود</small><h2 style="margin:0">${list.length}</h2></div>
    ${list.length ? groups + texts : '<div class="card"><p class="muted">لا توجد ردود بعد.</p></div>'}
    <p class="small muted">الردود كاملة في ورقة «الاستبيان» داخل Google Sheet «محاولات رياضيات 101».</p>`;
}
