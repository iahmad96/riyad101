import { COURSE, ALL_LESSONS, SKILLS, store, esc, icon, pctBar, overall, lessonDone, masteryClass, skillLink, weakSkills, nextLesson } from './_shared.js';
import { today, addDays, fmtDate, download, readFile, toast, ask } from '../core/util.js';

// رسم خطي لسلسلة واحدة (لون واحد، تلميح عند المرور، جدول بديل)
function lineChart(points, { yMax = 100, unit = '%', label }) {
  if (points.length < 2) return '<p class="muted small">يحتاج الرسم إلى نتيجتين على الأقل.</p>';
  const W = 600, H = 200, P = { l: 34, r: 12, t: 12, b: 26 };
  const X = i => P.l + (i / (points.length - 1)) * (W - P.l - P.r), Y = v => H - P.b - (v / yMax) * (H - P.t - P.b);
  const grid = [0, 25, 50, 75, 100].map(g => g * yMax / 100).map(v => `<line class="gl" x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${P.l - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`).join('');
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
  const step = Math.ceil(points.length / 8);
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${grid}<path class="ln" d="${d}"/>
    ${points.map((p, i) => `<g><circle class="pt" cx="${X(i)}" cy="${Y(p.v)}" r="4.5"/><circle cx="${X(i)}" cy="${Y(p.v)}" r="14" fill="transparent"><title>${esc(p.label)}: ${p.v}${unit}</title></circle></g>${i % step === 0 || i === points.length - 1 ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${esc(p.short)}</text>` : ''}`).join('')}</svg></div>
    <details><summary class="small muted">عرض البيانات كجدول</summary><table class="tbl small">${points.map(p => `<tr><td>${esc(p.label)}</td><td>${p.v}${unit}</td></tr>`).join('')}</table></details>`;
}

function streak() {
  let s = 0, d = today();
  if (!store.state.log[d]?.q && !store.state.log[d]?.min) d = addDays(d, -1);
  while (store.state.log[d] && (store.state.log[d].q || store.state.log[d].min)) { s++; d = addDays(d, -1); }
  return s;
}

export function render(el) {
  const S = store.state, o = overall(), tot = store.totals();
  const acc = tot.questions ? Math.round(tot.correct / tot.questions * 100) : 0;
  const minutes = Object.values(S.log).reduce((s, x) => s + (x.min || 0), 0);
  const days = Array.from({ length: 14 }, (_, k) => addDays(today(), k - 13));
  const dayPts = days.map(d => ({ v: S.log[d]?.q ? Math.round(S.log[d].ok / S.log[d].q * 100) : null, label: d, short: d.slice(5) })).filter(p => p.v != null);
  const examPts = S.exams.slice(-15).map((e, i) => ({ v: e.pct, label: `${e.title} (${fmtDate(e.date)})`, short: String(i + 1) }));
  const sk = Object.keys(S.skills).filter(k => SKILLS[k]);
  const strong = sk.map(k => ({ k, m: store.mastery(k) })).filter(x => x.m >= 80 && S.skills[x.k].a >= 4).sort((a, b) => b.m - a.m).slice(0, 6);
  const weak = weakSkills(6);
  const nx = nextLesson();

  el.innerHTML = `
    <div class="page-head"><h1>تقدمي</h1><p class="muted">الإتقان مبني على أدائك الفعلي في التدريبات والاختبارات، وليس على فتح الدروس فقط.</p></div>
    <div class="grid g4" style="margin-bottom:14px">
      <div class="stat"><b>${o.done}/${o.total}</b><span>دروس مكتملة</span></div>
      <div class="stat"><b>${tot.questions}</b><span>مسألة محلولة</span></div>
      <div class="stat"><b>${acc}%</b><span>نسبة الإجابات الصحيحة</span></div>
      <div class="stat"><b>${Math.round(minutes / 6) / 10}</b><span>ساعات مذاكرة</span></div>
      <div class="stat"><b>${streak()}</b><span>أيام متتالية</span></div>
      <div class="stat"><b>${S.exams.length}</b><span>اختبارات تجريبية</span></div>
    </div>
    <div class="card"><h2>${icon('play')} الخطوة التالية</h2><ul>
      ${!lessonDone(nx.id) ? `<li>أكمل درس <a href="#/lesson/${nx.id}">${esc(nx.title)}</a> واجتز اختباره القصير.</li>` : ''}
      ${weak.length ? `<li>تدرّب على مهارة «<a href="${skillLink(weak[0].id)}">${esc(weak[0].s.name)}</a>» (${weak[0].m}%). <a href="#/practice?mode=weak">تدريب على نقاط الضعف</a></li>` : ''}
      ${store.dueMistakes().length ? `<li>راجع ${store.dueMistakes().length} أسئلة مستحقة في <a href="#/mistakes">دفتر الأخطاء</a>.</li>` : ''}
      ${!S.exams.length ? '<li>جرّب <a href="#/exams">اختبارًا تجريبيًا</a> لقياس مستواك.</li>' : ''}
      ${!S.diagnostic ? '<li>أدِّ <a href="#/foundation">الاختبار التشخيصي</a> للمهارات الأساسية.</li>' : ''}</ul></div>
    <div class="grid g2">
      <div class="card"><h2>نقاط القوة</h2>${strong.length ? strong.map(x => `<div class="skillbar"><span>${esc(SKILLS[x.k].name)}</span>${pctBar(x.m, 'mastery-2')}<b>${x.m}%</b></div>`).join('') : '<p class="muted small">تظهر بعد إتقان مهارة (80% فأكثر مع 4 محاولات على الأقل).</p>'}</div>
      <div class="card"><h2>نقاط الضعف</h2>${weak.length ? weak.map(x => `<div class="skillbar"><a href="${skillLink(x.id)}">${esc(x.s.name)}</a>${pctBar(x.m, masteryClass(x.m))}<b>${x.m}%</b></div>`).join('') : '<p class="muted small">لا توجد نقاط ضعف مسجلة حاليًا.</p>'}</div>
    </div>
    <div class="card"><h2>تطور نتائج الاختبارات التجريبية</h2>${lineChart(examPts, { label: 'نتائج الاختبارات بالنسبة المئوية' })}</div>
    <div class="card"><h2>دقة الإجابات اليومية (آخر 14 يومًا)</h2>${lineChart(dayPts, { label: 'نسبة الإجابات الصحيحة يوميًا' })}</div>
    <div class="card"><h2>مستوى إتقان المهارات</h2>
      <p class="legend"><span><i style="background:var(--bad)"></i>أقل من 50%</span><span><i style="background:#C98A1B"></i>50–79%</span><span><i style="background:var(--green)"></i>80% فأكثر</span></p>
      ${COURSE.units.map(u => { const ids = Object.values(SKILLS).filter(s => s.unit === u.id).map(s => s.id); return `<h3 style="margin-top:12px">الوحدة ${u.n}: ${esc(u.title)}</h3>${ids.map(k => { const m = store.mastery(k); return `<div class="skillbar"><a href="${skillLink(k)}">${esc(SKILLS[k].name)}</a>${m == null ? '<span class="muted small">لم تتدرب بعد</span>' : pctBar(m, masteryClass(m))}<b>${m == null ? '—' : m + '%'}</b></div>`; }).join('')}`; }).join('')}</div>
    <div class="card"><h2>الدروس</h2><div class="tblwrap"><table class="tbl"><tr><th>الدرس</th><th>الحالة</th><th>أفضل نتيجة</th></tr>
      ${ALL_LESSONS.map(l => { const st = store.lesson(l.id); return `<tr><td><a href="#/lesson/${l.id}">${esc(l.title)}</a></td><td>${lessonDone(l.id) ? '<span class="chip chip-ok">مكتمل</span>' : st?.opened ? '<span class="chip">بدأت</span>' : '<span class="muted small">لم يبدأ</span>'}</td><td>${st?.quizBest != null ? st.quizBest + '%' : '—'}</td></tr>`; }).join('')}</table></div></div>
    <div class="card"><h2>سجل المذاكرة</h2>${Object.keys(S.log).length ? `<div class="tblwrap"><table class="tbl"><tr><th>اليوم</th><th>دقائق</th><th>أسئلة</th><th>الدقة</th></tr>${Object.entries(S.log).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 30).map(([d, x]) => `<tr><td>${d}</td><td>${x.min || 0}</td><td>${x.q}</td><td>${x.q ? Math.round(x.ok / x.q * 100) + '%' : '—'}</td></tr>`).join('')}</table></div>` : '<p class="muted small">لا يوجد سجل بعد.</p>'}</div>
    <div class="card"><h2>بياناتي</h2>
      <p class="small muted">يُحفظ تقدمك في هذا المتصفح فقط (LocalStorage) ولا يُرسل لأي خادم. لنقله لجهاز آخر صدّر نسخة احتياطية ثم استوردها هناك.</p>
      <div class="row"><button type="button" class="btn" id="exp">تصدير نسخة احتياطية</button><button type="button" class="btn" id="imp">استيراد نسخة</button><span class="spacer"></span><button type="button" class="btn btn-ghost" id="rst" style="color:var(--bad)">حذف كل التقدم</button></div></div>`;

  el.querySelector('#exp').addEventListener('click', () => download(`riyad101-backup-${today()}.json`, store.exportJSON()));
  el.querySelector('#imp').addEventListener('click', async () => { try { store.importJSON(await readFile()); toast('تم استيراد التقدم', 'ok'); setTimeout(() => render(el), 300); } catch (e) { toast(e.message, 'bad'); } });
  el.querySelector('#rst').addEventListener('click', async () => { if (await ask('سيتم حذف كل تقدمك نهائيًا من هذا الجهاز. هل أنت متأكد؟', { ok: 'حذف', danger: true })) { store.reset(); toast('تم حذف التقدم'); setTimeout(() => render(el), 300); } });
}
