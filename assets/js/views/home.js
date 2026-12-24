import { currentSection, isTrainer, isGuest } from '../core/gate.js';
import { COURSE, overall, unitProgress, nextLesson, weakSkills, store, esc, md, icon, pctBar, skillLink, lessonById } from './_shared.js';
import { getConfig, sectionHidden } from '../core/config.js';
import { today, fmtDate } from '../core/util.js';

const act = (href, ic, title, sub) => `<a class="act" href="${href}"><span class="ti">${icon(ic)}</span><span><b>${title}</b><small>${sub}</small></span></a>`;

export function render(el) {
  const o = overall();
  const nx = nextLesson();
  const S = store.state;
  const cfg = getConfig();
  const exams = [...S.exams].reverse().slice(0, 3);
  const weak = weakSkills(4);
  const due = store.dueMistakes().length;
  const dailyDone = S.daily?.date === today();
  // الإعلان يظهر لشعبته فقط (إن حُددت شعب) وحتى تاريخ انتهائه (إن وُجد)
  const sec = currentSection(), now = new Date().toISOString().slice(0, 10);
  const ann = (cfg.announcements || []).filter(a => (isTrainer() || !a.sections?.length || a.sections.includes(sec)) && (!a.until || now <= a.until)).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const tiles = [
    ['lab', 'مختبر الرياضيات', 'أدوات تفاعلية للتجربة', 'lab'], ['assignments', 'نماذج الواجبات', 'حل داخل الموقع أو اطبع', 'doc'],
    ['foundation', 'تأسيس الرياضيات', 'اختبار تشخيصي ومسار علاجي', 'base'], ['library', 'القوانين والملخصات', 'بطاقات مراجعة ومفضلة', 'sigma'],
    ['plan', 'خطة المذاكرة', 'خطة يومية حتى الاختبار', 'calendar']
  ].filter(t => !sectionHidden(t[0]) && !(isTrainer() && ['mistakes', 'plan'].includes(t[0])));
  const T = isTrainer();

  el.innerHTML = `
    ${T ? `<section class="hero">
      <div style="min-width:0">
        <h1>${esc(COURSE.code)} · حساب المدرب</h1>
        <p>من هنا تراجع المحتوى كما يراه الطلاب، وتدير الإعلانات والاختبارات من لوحة المدرب.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <a class="btn" href="#/groups">${icon('trophy')} نقاط المجموعات</a>
          <a class="btn" href="#/class">${icon('screen')} وضع العرض في القاعة</a>
          <a class="btn" href="#/attempts">${icon('doc')} محاولات الطلاب</a>
          <a class="btn" href="#/official">${icon('clock')} معاينة الاختبار الرسمي</a>
          <a class="btn" href="#/admin">${icon('shield')} لوحة المدرب</a>
        </div>
      </div>
    </section>` : `<section class="hero">
      <div class="ring" style="--p:${o.pct}" aria-label="نسبة التقدم ${o.pct}%"><span>${o.pct}%</span></div>
      <div style="min-width:0">
        <h1>${esc(COURSE.code)}</h1>
        <p>أكملت ${o.done} من ${o.total} درسًا (الإكمال يعني اجتياز الاختبار القصير بنسبة 70% فأكثر).</p>
        <a class="btn" href="#/lesson/${nx.id}">${icon('play')} ${S.lastLesson ? 'أكمل من حيث توقفت' : 'ابدأ التعلم'}: ${esc(nx.title)}</a>
      </div>
    </section>`}

    ${ann.map(a => `<div class="card announce"><div class="row"><b>📢 ${esc(a.title)}</b>${isTrainer() && a.sections?.length ? `<span class="muted small">(يظهر لشعبة ${a.sections.join('، ')})</span>` : ''}<span class="spacer"></span><span class="muted small">${esc(a.date || '')}</span></div><div>${md(a.body || '')}</div></div>`).join('')}

    ${T || isGuest() ? '' : '<div id="homeOfficial"></div>'}

    ${T ? '' : `<h2 class="more-h">ماذا تريد أن تفعل الآن؟</h2>
    <div class="actions">
      ${act('#/practice?mode=daily', 'bolt', dailyDone ? 'تدريب إضافي' : 'تدريب اليوم', dailyDone ? `أنجزته اليوم (${S.daily.score}/${S.daily.total})` : '5 أسئلة مختارة لك')}
      ${sectionHidden('mistakes') ? '' : act('#/mistakes', 'alert', 'راجع أخطاءك', due ? `<b>${due}</b> سؤال مستحق اليوم` : 'أخطاؤك تُسجّل تلقائيًا')}
      ${sectionHidden('exams') ? act('#/progress', 'chart', 'تقدمي', 'نقاط قوتك وضعفك') : act('#/exams', 'clock', 'اختبر نفسك', 'اختبار تجريبي بوقت')}
      ${act('#/lessons', 'book', 'المقرر', `${COURSE.units.length} وحدات · ${o.total} درسًا`)}
    </div>

    <div class="grid g2">
      <div class="card">
        <h2>${icon('chart')} آخر نتائج الاختبارات</h2>
        ${exams.length ? `<table class="tbl">${exams.map(e => `<tr><td>${esc(e.title)}</td><td><b>${e.pct}%</b></td><td class="muted small">${fmtDate(e.date)}</td></tr>`).join('')}</table>` : '<p class="muted small">لم تؤدِّ أي اختبار تجريبي بعد.</p>'}
        <a class="btn btn-sm" href="#/exams" style="margin-top:8px">الاختبارات التجريبية</a>
      </div>

    <div class="card">
      <h2>${icon('alert')} مهارات تحتاج إلى مراجعة</h2>
      ${weak.length ? weak.map(w => `<div class="skillbar"><a href="${skillLink(w.id)}">${esc(w.s.name)}</a>${pctBar(w.m, w.m < 50 ? 'mastery-0' : 'mastery-1')}<b>${w.m}%</b></div>`).join('') + `<a class="btn btn-sm" style="margin-top:8px" href="#/practice?mode=weak">تدرّب على نقاط الضعف</a>`
        : `<p class="muted small">ستظهر هنا المهارات الأضعف بعد حلّك لبعض التدريبات. ${S.diagnostic ? '' : 'يمكنك البدء بـ <a href="#/foundation">الاختبار التشخيصي</a> لمعرفة مستواك في المهارات الأساسية.'}</p>`}
    </div>
    </div>`}
    ${T || isGuest() ? '' : '<div id="homeGroups"></div>'}

    ${(cfg.attachments || []).length ? `<div class="card"><h2>${icon('doc')} ملفات من المدرب</h2><ul>${cfg.attachments.map(a => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a></li>`).join('')}</ul></div>` : ''}
    <h2 style="margin-top:18px">الوصول السريع</h2>
    <div class="tiles-sm" style="margin-bottom:16px">${tiles.map(t => `<a class="tile" href="#/${t[0]}"><span class="ti">${icon(t[3])}</span><b>${t[1]}</b><small>${t[2]}</small></a>`).join('')}</div>

    <h2>الوحدات</h2>
    <div class="grid g2">${COURSE.units.map(u => { const p = unitProgress(u); return `
      <a class="card unit-card" href="#/lessons#${u.id}" style="text-decoration:none;color:inherit;display:block">
        <div class="row"><b>الوحدة ${u.n}: ${esc(u.title)}</b></div>
        <div class="muted small" style="margin:4px 0 8px">${u.lessons.length} دروس · الحقيبة ص${u.pages[0]}–${u.pages[1]}</div>
        ${T ? '' : `${pctBar(p.pct)}<div class="small muted" style="margin-top:4px">${p.done}/${p.total} مكتمل</div>`}
      </a>`; }).join('')}</div>
    <p class="muted small center" style="margin-top:18px">المحتوى مبني على ${esc(COURSE.source)}. المنصة تحفظ تقدمك على هذا الجهاز فقط ولا تجمع أي بيانات شخصية.</p>`;

  // بطاقة الاختبار الرسمي للطالب
  const ho = el.querySelector('#homeOfficial');
  if (ho) import('./official.js').then(async O => {
    const S = await O.officialStatusSynced();
    const C = {
      soon: () => `<b>${icon('clock')} اختبارك الرسمي: ${O.dayLabel(S.day)}</b><p class="small muted" style="margin:4px 0 0">في القاعة من جوالك عبر المنصة${O.winLabel(currentSection()) ? '، ' + O.winLabel(currentSection()) : ''}. 20 سؤالًا في 30 دقيقة، محاولة واحدة. احضر وجوالك مشحون ومعك إنترنت.</p>`,
      open: () => `<b>${icon('clock')} اختبارك الرسمي متاح اليوم</b><p class="small" style="margin:4px 0 8px">20 سؤالًا في 30 دقيقة، محاولة واحدة فقط. ابدأ عندما يطلب منك المدرب.</p><a class="btn btn-primary" href="#/official">الذهاب للاختبار</a>`,
      active: () => `<b>${icon('clock')} اختبارك الرسمي جارٍ</b><p class="small" style="margin:4px 0 8px">الوقت مستمر، أكمل الاختبار الآن.</p><a class="btn btn-primary" href="#/official">إكمال الاختبار</a>`,
      done: () => `<b>✅ سلّمت الاختبار الرسمي</b><p class="small muted" style="margin:4px 0 0">نتيجتك: ${S.s.result.correct} من ${S.s.result.total}</p>`
    }[S.st];
    if (C) ho.innerHTML = `<div class="card" style="border-inline-start:4px solid var(--accent)">${C()}</div>`;
  }).catch(() => {});

  // ترتيب مجموعات شعبة الطالب
  const hg = el.querySelector('#homeGroups');
  if (hg) import('../core/groups.js').then(async G => {
    const data = await G.publishedData(); const sec = currentSection();
    if (!data.sections?.[sec] || !data.log.some(e => e.sec === sec)) return;
    const { boardHTML } = await import('./groups.js');
    hg.innerHTML = `<div class="card"><div class="row"><h2 style="margin:0">${icon('trophy')} مسابقة المجموعات · شعبة ${esc(sec)}</h2><span class="spacer"></span><a class="small" href="#/groups">التفاصيل</a></div>${boardHTML(G.totals(data, sec))}</div>`;
  }).catch(() => {});

}
