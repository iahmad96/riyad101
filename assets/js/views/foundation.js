import { FOUNDATION, ALL_LESSONS, store, esc, md, icon, pctBar, blocksHTML, mountBlocks, masteryClass } from './_shared.js';
import { makeQ } from '../engine/bank.js';
import { runSession } from '../engine/session.js';
import { shuffle } from '../core/util.js';

const dependents = id => ALL_LESSONS.filter(l => l.prereq.includes(id));

export function render(el, [topic]) {
  if (topic) return renderTopic(el, topic);
  const d = store.state.diagnostic;
  el.innerHTML = `
    <div class="page-head"><h1>تأسيس الرياضيات</h1>
      <p class="muted">قسم علاجي لمعالجة ضعف المهارات الأساسية التي يعتمد عليها المقرر. <span class="badge-enrich">محتوى إثرائي من خارج الحقيبة</span></p></div>
    <div class="card">
      <h2>${icon('bolt')} الاختبار التشخيصي</h2>
      <p>16 سؤالًا قصيرًا (سؤالان لكل مهارة أساسية) يحدد المهارات التي تحتاج إلى تحسين ثم يقترح لك مسارًا علاجيًا.</p>
      ${d ? `<p class="small muted">آخر نتيجة: ${d.score}/${d.total} — ${new Date(d.date).toLocaleDateString('ar-SA-u-nu-latn')}</p>` : ''}
      <button type="button" class="btn btn-primary" id="diag">${d ? 'إعادة الاختبار التشخيصي' : 'ابدأ الاختبار التشخيصي'}</button>
    </div>
    <div id="diagBox"></div>
    ${d?.per ? `<div class="card"><h2>نتيجتك في كل مهارة</h2><div class="grid g2">${FOUNDATION.map(f => { const p = d.per[f.id] || { c: 0, t: 2 }; const ok = p.c === p.t; return `<div class="row"><span>${ok ? '✅' : '❌'}</span><b>${esc(f.title)}</b><span class="spacer"></span><span class="${ok ? '' : 'muted'}">${p.c} من ${p.t}</span></div>`; }).join('')}</div>
      <p class="muted small" style="margin-top:8px">الأسئلة التي أخطأت فيها محفوظة في <a href="#/mistakes">دفتر الأخطاء</a>.</p></div>` : ''}
    ${d?.path?.length ? `<div class="card"><h2>مسارك العلاجي المقترح</h2><ol>${d.path.map(id => { const f = FOUNDATION.find(x => x.id === id); return `<li><a href="#/foundation/${id}">${esc(f.title)}</a> <span class="muted small">— تعتمد عليها: ${dependents(id).slice(0, 3).map(l => esc(l.title)).join('، ') || 'عدة دروس'}</span></li>`; }).join('')}</ol></div>` : ''}
    <h2>المهارات الأساسية</h2>
    <div class="grid g2">${FOUNDATION.map(f => { const m = store.mastery(f.id); return `
      <a class="card" href="#/foundation/${f.id}" style="text-decoration:none;color:inherit;display:block;margin:0">
        <div class="row"><span class="tile" style="min-height:0;padding:0;border:0;background:none"><span class="ti" style="font-weight:700">${esc(f.icon)}</span></span><b>${esc(f.title)}</b><span class="spacer"></span>${m != null ? `<b>${m}%</b>` : '<span class="muted small">لم تبدأ</span>'}</div>
        ${m != null ? pctBar(m, masteryClass(m)) : ''}
        <p class="muted small" style="margin:6px 0 0">تعتمد عليها ${dependents(f.id).length} من دروس المقرر</p></a>`; }).join('')}</div>`;

  el.querySelector('#diag').addEventListener('click', () => {
    const qs = shuffle(FOUNDATION.flatMap(f => [makeQ(f.id, 1), makeQ(f.id, 2)]));
    el.querySelector('.card').hidden = true;
    const opts = {
      title: 'الاختبار التشخيصي', mode: 'practice',
      onFinish: r => {
        if (r.total !== qs.length) return; // جلسة «إعادة التدريب على الأخطاء» لا تغيّر نتيجة التشخيص
        // السؤال غير المُجاب يُحسب خطأ في تحديد المسار
        const per = {};
        r.items.forEach(it => { (per[it.skill] ||= { c: 0, t: 0 }); per[it.skill].t++; if (it.ok === true) per[it.skill].c++; });
        const path = FOUNDATION.map(f => f.id).filter(id => !per[id] || per[id].c < per[id].t);
        store.setDiagnostic({ date: Date.now(), score: r.correct, total: r.total, per, path });
        opts.backHref = '#/foundation?r=' + Date.now();
        opts.backLabel = 'عرض نتيجتي في كل مهارة ومساري العلاجي';
      }
    };
    runSession(el.querySelector('#diagBox'), qs, opts);
  });
}

function renderTopic(el, id) {
  const f = FOUNDATION.find(x => x.id === id);
  if (!f) { el.innerHTML = '<div class="empty"><h2>غير موجود</h2></div>'; return; }
  const deps = dependents(id);
  const m = store.mastery(id);
  el.innerHTML = `
    <div class="crumbs"><a href="#/foundation">تأسيس الرياضيات</a></div>
    <div class="lesson-head"><h1>${esc(f.title)} <span class="badge-enrich">إثرائي</span></h1>
      ${m != null ? `<div class="row"><div style="flex:1">${pctBar(m, masteryClass(m))}</div><b>${m}%</b></div>` : ''}
      ${deps.length ? `<p class="small" style="margin-top:8px"><b>دروس المقرر التي تعتمد على هذه المهارة:</b> ${deps.map(l => `<a class="chip" href="#/lesson/${l.id}">${esc(l.title)}</a>`).join(' ')}</p>` : ''}</div>
    <section id="fb">${blocksHTML(f.blocks)}</section>
    <div class="card" style="margin-top:16px"><h2>تدريب على المهارة</h2><p class="muted small">8 أسئلة متدرجة الصعوبة بقيم جديدة في كل مرة.</p><div id="fs"><button type="button" class="btn btn-primary" id="go">ابدأ التدريب</button></div></div>`;
  mountBlocks(el.querySelector('#fb'), f.blocks);
  el.querySelector('#go').addEventListener('click', () => {
    const qs = [1, 1, 1, 2, 2, 2, 3, 3].map(lv => makeQ(id, lv));
    runSession(el.querySelector('#fs'), qs, { title: f.title, backHref: '#/foundation', restart: () => renderTopic(el, id) });
  });
}
