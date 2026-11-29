// لوحة المدرب
// نموذج الصلاحيات: الموقع ثابت (GitHub Pages) بدون خادم؛ لذلك لا يستطيع أحد تغيير ما يراه المتدربون من هذه الصفحة.
// التعديلات هنا تُحفظ كمسودة في متصفح المدرب، ثم تُصدَّر ملف content/overrides.json ويُرفع للمستودع.
// صلاحية النشر الحقيقية = صلاحية الكتابة في مستودع GitHub.
import { COURSE, ALL_LESSONS, SKILLS, esc, md, icon } from './_shared.js';
import { getDraft, saveDraft, clearDraft, isPreview, setPreview, getPublished, DEFAULTS } from '../core/config.js';
import { BOOK_ALL } from '../engine/bank.js';
import { ERRATA } from '../../../content/course.js';
import { download, readFile, toast, uid, LEVELS, LETTERS, pct, ask } from '../core/util.js';

const HIDEABLE = [['lab', 'مختبر الرياضيات'], ['assignments', 'نماذج الواجبات'], ['exams', 'الاختبارات التجريبية'], ['foundation', 'تأسيس الرياضيات'], ['library', 'القوانين والملخصات'], ['mistakes', 'دفتر الأخطاء'], ['plan', 'خطة المذاكرة']];
const TABS = [['pub', 'النشر والصلاحيات'], ['ann', 'الإعلانات'], ['sec', 'الأقسام'], ['exam', 'الاختبارات والدرجات'], ['qb', 'بنك الأسئلة'], ['les', 'الدروس'], ['att', 'المرفقات'], ['stats', 'إحصائيات المتدربين'], ['err', 'ملاحظات الحقيبة'], ['io', 'تصدير واستيراد']];

export function render(el, [tab = 'pub']) {
  const d = getDraft();
  const save = (msg = 'حُفظت المسودة') => { saveDraft(d); toast(msg, 'ok'); };
  el.innerHTML = `
    <div class="page-head"><h1>لوحة المدرب</h1>
      <div class="notice small"><b>كيف تعمل الصلاحيات؟</b> هذه النسخة تعمل بدون خادم. أي تعديل هنا يُحفظ <b>كمسودة في متصفحك فقط</b> ولا يصل للمتدربين حتى تصدّر ملف <code>overrides.json</code> وترفعه لمستودع GitHub. لذلك لا يستطيع أي زائر تغيير المنصة من هذه الصفحة، والصلاحية الحقيقية للنشر هي صلاحية الكتابة في المستودع.</div>
      <div class="row"><label class="check"><input type="checkbox" id="prev" ${isPreview() ? 'checked' : ''}> معاينة المسودة في متصفحي (لرؤية التعديلات كما سيراها المتدرب)</label></div></div>
    <div class="toc" role="tablist">${TABS.map(([k, t]) => `<a href="#/admin/${k}" class="${k === tab ? 'chip-ok' : ''}" role="tab">${t}</a>`).join('')}</div>
    <div id="ap"></div>`;
  el.querySelector('#prev').addEventListener('change', e => { setPreview(e.target.checked); toast(e.target.checked ? 'المعاينة مفعلة: أعد تحميل الصفحة لتطبيقها على القائمة' : 'المعاينة متوقفة'); });
  const box = el.querySelector('#ap');
  const T = {
    pub() {
      const p = getPublished();
      box.innerHTML = `<div class="card"><h2>خطوات نشر التعديلات</h2><ol>
        <li>عدّل ما تريد في التبويبات (الإعلانات، الأقسام، الاختبارات، الأسئلة…). يُحفظ كل شيء كمسودة تلقائيًا.</li>
        <li>فعّل «معاينة المسودة» لترى الموقع كما سيظهر للمتدربين.</li>
        <li>من تبويب «تصدير واستيراد» اضغط <b>تصدير overrides.json</b>.</li>
        <li>في مستودع GitHub ارفع الملف داخل مجلد <code>content/</code> مستبدلًا الملف القديم (Add file ← Upload files ← Commit).</li>
        <li>خلال دقيقة أو دقيقتين يتحدث الموقع لجميع المتدربين.</li></ol>
        <p class="small muted">آخر نسخة منشورة: ${p.updatedAt ? esc(new Date(p.updatedAt).toLocaleString('ar-SA-u-nu-latn')) : 'الإعدادات الافتراضية'} · مسودتك: ${d.updatedAt ? esc(new Date(d.updatedAt).toLocaleString('ar-SA-u-nu-latn')) : 'لا توجد تعديلات'}</p></div>
        <div class="card"><h2>متى أحتاج نظام حسابات حقيقي؟</h2><p>عند الرغبة في: تسجيل دخول المتدربين، مزامنة تقدمهم بين الأجهزة، اطلاعك على إحصائياتهم مباشرة، أو تعديل المحتوى من المتصفح دون GitHub. يتطلب ذلك خادمًا وقاعدة بيانات (مثل Supabase أو Firebase) مع تسجيل دخول بصلاحيات مدرب حقيقية على الخادم. الكود مهيأ لذلك (راجع «store.onChange» في ملف store.js والتقرير المرفق).</p></div>`;
    },
    ann() {
      box.innerHTML = `<div class="card"><h2>إعلان جديد</h2><form id="af">
        <div class="field"><span>العنوان</span><input class="input" name="title" required maxlength="120"></div>
        <div class="field"><span>النص (يدعم المعادلات بين $...$)</span><textarea class="input" name="body"></textarea></div>
        <label class="check"><input type="checkbox" name="pinned"> تثبيت في الأعلى</label>
        <button class="btn btn-primary" style="margin-top:8px">إضافة</button></form></div>
        <div class="card"><h2>الإعلانات الحالية</h2>${d.announcements.length ? d.announcements.map((a, i) => `<div class="box" style="margin-bottom:8px"><div class="row"><b>${a.pinned ? '📌 ' : ''}${esc(a.title)}</b><span class="spacer"></span><span class="muted small">${esc(a.date)}</span><button type="button" class="btn btn-sm btn-ghost" data-del="${i}">حذف</button></div><div class="small">${md(a.body)}</div></div>`).join('') : '<p class="muted">لا توجد إعلانات.</p>'}</div>`;
      box.querySelector('#af').addEventListener('submit', e => { e.preventDefault(); const f = e.target; d.announcements.unshift({ id: uid(), title: f.title.value.trim(), body: f.body.value.trim(), pinned: f.pinned.checked, date: new Date().toLocaleDateString('ar-SA-u-nu-latn') }); save('أضيف الإعلان للمسودة'); T.ann(); });
      box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { d.announcements.splice(+b.dataset.del, 1); save(); T.ann(); }));
    },
    sec() {
      box.innerHTML = `<div class="card"><h2>إظهار الأقسام وإخفاؤها</h2><p class="muted small">الأقسام الأساسية (الدروس، التدريبات، التقدم) لا يمكن إخفاؤها.</p>
        <div class="checks">${HIDEABLE.map(([k, t]) => `<label class="check"><input type="checkbox" data-s="${k}" ${d.hiddenSections.includes(k) ? '' : 'checked'}> ${t}</label>`).join('')}</div></div>`;
      box.querySelectorAll('[data-s]').forEach(c => c.addEventListener('change', () => { d.hiddenSections = HIDEABLE.map(h => h[0]).filter(k => !box.querySelector(`[data-s=${k}]`).checked); save(); }));
    },
    exam() {
      const E = d.exam;
      const n = (k, l, min = 1, max = 200) => `<div class="field"><span>${l}</span><input class="input" type="number" min="${min}" max="${max}" data-e="${k}" value="${E[k]}"></div>`;
      box.innerHTML = `<div class="card"><h2>إعدادات الاختبارات التجريبية</h2><p class="muted small">لا تفترض المنصة أنها مطابقة للاختبارات الرسمية؛ اضبطها حسب خطتك.</p>
        <div class="grid g3">${n('lessonCount', 'أسئلة اختبار الدرس')}${n('lessonMinutes', 'مدة اختبار الدرس (دقيقة)')}${n('unitCount', 'أسئلة اختبار الوحدة')}${n('unitMinutes', 'مدة اختبار الوحدة')}${n('midtermCount', 'أسئلة الاختبار الفصلي')}${n('midtermMinutes', 'مدة الاختبار الفصلي')}${n('finalCount', 'أسئلة الاختبار النهائي')}${n('finalMinutes', 'مدة الاختبار النهائي')}${n('totalMarks', 'الدرجة الكلية للاختبار')}</div>
        <div class="field"><span>وحدات الاختبار الفصلي</span><div class="checks">${COURSE.units.map(u => `<label class="check"><input type="checkbox" data-mu="${u.id}" ${E.midtermUnits.includes(u.id) ? 'checked' : ''}> ${u.n}. ${esc(u.title)}</label>`).join('')}</div></div>
        <h3>توزيع الأسئلة حسب المستوى (%)</h3><div class="grid g3">${[1, 2, 3].map(l => `<div class="field"><span>${LEVELS[l]}</span><input class="input" type="number" min="0" max="100" data-lv="${l}" value="${E.levelMix[l]}"></div>`).join('')}</div>
        <div class="field"><span>نسبة أسئلة تمارين الحقيبة في الاختبار (%)</span><input class="input" type="number" min="0" max="100" data-bs value="${Math.round(E.bookShare * 100)}"></div>
        <button type="button" class="btn btn-primary" id="sv">حفظ</button></div>
        <div class="card"><h2>الدروس المطلوبة للاختبار القادم</h2><p class="muted small">تظهر للمتدربين بعلامة «مطلوب للاختبار»، ويُقصر عليها الاختبار الفصلي والنهائي. اتركها فارغة لتشمل كل الدروس.</p>
        ${COURSE.units.map(u => `<h3 style="margin-top:8px">الوحدة ${u.n}</h3><div class="checks">${u.lessons.map(l => `<label class="check"><input type="checkbox" data-el="${l.id}" ${d.examLessons.includes(l.id) ? 'checked' : ''}> ${esc(l.title)}</label>`).join('')}</div>`).join('')}
        <button type="button" class="btn btn-primary" id="sv2" style="margin-top:10px">حفظ الدروس المطلوبة</button></div>`;
      box.querySelector('#sv').addEventListener('click', () => {
        box.querySelectorAll('[data-e]').forEach(i => { E[i.dataset.e] = Math.max(1, Math.round(+i.value || 1)); });
        E.midtermUnits = [...box.querySelectorAll('[data-mu]:checked')].map(x => x.dataset.mu);
        box.querySelectorAll('[data-lv]').forEach(i => { E.levelMix[i.dataset.lv] = Math.max(0, +i.value || 0); });
        E.bookShare = Math.min(1, Math.max(0, (+box.querySelector('[data-bs]').value || 0) / 100));
        save();
      });
      box.querySelector('#sv2').addEventListener('click', () => { d.examLessons = [...box.querySelectorAll('[data-el]:checked')].map(x => x.dataset.el); save(); });
    },
    qb() {
      const sk = Object.values(SKILLS).filter(s => s.unit !== 'found');
      box.innerHTML = `
        <div class="card"><h2>محتوى البنك</h2><ul>
          <li><b>${BOOK_ALL.length}</b> تمرينًا من الحقيبة (ثابتة، في ملف <code>content/bookbank.js</code>).</li>
          <li><b>${sk.length}</b> مهارة لها مولد أسئلة بثلاثة مستويات، يُنتج قيمًا جديدة في كل مرة (ملفات <code>assets/js/engine/gen-*.js</code>).</li>
          <li><b>${d.customQuestions.length}</b> سؤالًا أضفته أنت (تظهر في التدريبات والاختبارات والواجبات).</li></ul></div>
        <div class="card"><h2>إضافة سؤال اختيار من متعدد</h2><form id="qf">
          <div class="grid g3"><div class="field"><span>الوحدة</span><select class="input" name="unit">${COURSE.units.map(u => `<option value="${u.id}">${u.n}. ${esc(u.title)}</option>`).join('')}</select></div>
          <div class="field"><span>المهارة</span><select class="input" name="skill"></select></div>
          <div class="field"><span>المستوى</span><select class="input" name="level">${[1, 2, 3].map(l => `<option value="${l}" ${l === 2 ? 'selected' : ''}>${LEVELS[l]}</option>`).join('')}</select></div></div>
          <div class="field"><span>نص السؤال (المعادلات بين $...$ مثل $x^2 - 9$)</span><textarea class="input" name="prompt" required></textarea></div>
          <div class="grid g2">${[0, 1, 2, 3].map(i => `<div class="field"><span>الخيار ${LETTERS[i]} ${i === 0 ? '' : ''}</span><input class="input" name="o${i}" required placeholder="نص أو $معادلة$"></div>`).join('')}</div>
          <div class="field"><span>الإجابة الصحيحة</span><select class="input" name="correct">${[0, 1, 2, 3].map(i => `<option value="${i}">${LETTERS[i]}</option>`).join('')}</select></div>
          <div class="field"><span>تلميح (اختياري)</span><input class="input" name="hint"></div>
          <div class="field"><span>الحل (اختياري)</span><textarea class="input" name="solution"></textarea></div>
          <div id="qprev" class="box" style="margin-bottom:10px"></div>
          <button class="btn btn-primary">إضافة للبنك</button></form></div>
        <div class="card"><h2>أسئلتك (${d.customQuestions.length})</h2>${d.customQuestions.map((q, i) => `<div class="box" style="margin-bottom:8px"><div class="row"><span class="chip">${esc(COURSE.units.find(u => u.id === q.unit)?.title || '')}</span><span class="chip">${esc(SKILLS[q.skill]?.name || '')}</span><span class="spacer"></span><button type="button" class="btn btn-sm btn-ghost" data-del="${i}">حذف</button></div>${md(q.prompt)}<div class="small">${q.options.map((o, k) => `${k === q.correct ? '✓' : '•'} ${md(o)}`).join(' &nbsp; ')}</div></div>`).join('') || '<p class="muted">لا توجد.</p>'}</div>`;
      const f = box.querySelector('#qf');
      const fill = () => { f.skill.innerHTML = sk.filter(s => s.unit === f.unit.value).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join(''); };
      const prev = () => { box.querySelector('#qprev').innerHTML = `<b>معاينة:</b> ${md(f.prompt.value)}<div class="small">${[0, 1, 2, 3].map(i => `${LETTERS[i]}) ${md(f['o' + i].value)}`).join(' &nbsp; ')}</div>`; };
      f.unit.addEventListener('change', fill); fill();
      f.addEventListener('input', prev); prev();
      f.addEventListener('submit', e => {
        e.preventDefault();
        d.customQuestions.push({ id: uid(), unit: f.unit.value, skill: f.skill.value, lesson: SKILLS[f.skill.value]?.lesson, level: +f.level.value, prompt: f.prompt.value.trim(), options: [0, 1, 2, 3].map(i => f['o' + i].value.trim()), correct: +f.correct.value, hint: f.hint.value.trim(), solution: f.solution.value.trim() });
        save('أضيف السؤال للمسودة'); T.qb();
      });
      box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => { if (await ask('حذف السؤال؟', { ok: 'حذف', danger: true })) { d.customQuestions.splice(+b.dataset.del, 1); save(); T.qb(); } }));
    },
    les() {
      box.innerHTML = `<div class="card"><h2>ملاحظات المدرب على الدروس</h2><p class="muted small">تظهر الملاحظة أعلى الدرس (مثل: «هذا الجزء غير مطلوب»، «راجع ص12 قبل المحاضرة»). لتعديل نص الشرح نفسه أو إضافة دروس جديدة عدّل ملفات <code>content/u1.js</code> … <code>u6.js</code> (الطريقة موضحة في دليل التعديل README).</p>
        ${ALL_LESSONS.map(l => `<div class="field"><span>${esc(l.title)}</span><input class="input" data-ln="${l.id}" value="${esc(d.lessonNotes[l.id] || '')}" placeholder="بدون ملاحظة"></div>`).join('')}
        <button type="button" class="btn btn-primary" id="sv">حفظ الملاحظات</button></div>`;
      box.querySelector('#sv').addEventListener('click', () => { d.lessonNotes = {}; box.querySelectorAll('[data-ln]').forEach(i => { if (i.value.trim()) d.lessonNotes[i.dataset.ln] = i.value.trim(); }); save(); });
    },
    att() {
      box.innerHTML = `<div class="card"><h2>المرفقات والملفات</h2><p class="muted small">ارفع الملف (PDF، عرض تقديمي…) إلى مجلد <code>files/</code> في المستودع، ثم أضف رابطه هنا مثل <code>files/sheet1.pdf</code>، أو ضع رابطًا خارجيًا (Google Drive مثلًا). تظهر المرفقات في الصفحة الرئيسية وصفحة الدروس.</p>
        <form id="tf" class="grid g3"><input class="input" name="title" placeholder="عنوان المرفق" required><input class="input" name="url" placeholder="files/name.pdf أو https://..." required dir="ltr"><select class="input" name="unit"><option value="">عام</option>${COURSE.units.map(u => `<option value="${u.id}">الوحدة ${u.n}</option>`).join('')}</select><button class="btn btn-primary">إضافة</button></form>
        <ul style="margin-top:12px">${d.attachments.map((a, i) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a> <span class="muted small">${a.unit ? 'الوحدة ' + COURSE.units.find(u => u.id === a.unit)?.n : 'عام'}</span> <button type="button" class="btn btn-sm btn-ghost" data-del="${i}">حذف</button></li>`).join('') || '<li class="muted">لا توجد مرفقات.</li>'}</ul></div>`;
      box.querySelector('#tf').addEventListener('submit', e => {
        e.preventDefault(); const f = e.target; const url = f.url.value.trim();
        if (!/^(https:\/\/|files\/)/.test(url)) { toast('الرابط يجب أن يبدأ بـ https:// أو files/', 'bad'); return; }
        d.attachments.push({ id: uid(), title: f.title.value.trim(), url, unit: f.unit.value }); save(); T.att();
      });
      box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { d.attachments.splice(+b.dataset.del, 1); save(); T.att(); }));
    },
    stats() {
      box.innerHTML = `<div class="card"><h2>إحصائيات المتدربين</h2>
        <div class="notice small">الإحصائيات المباشرة تحتاج نظام حسابات وقاعدة بيانات آمنة (غير متوفرة في النسخة الأساسية حفاظًا على الخصوصية). كحل عملي: يطلب المدرب من المتدربين تصدير «نسخة احتياطية» من صفحة «تقدمي» وإرسالها، ثم يستوردها هنا لعرض ملخص مجمّع. تُقرأ الملفات في متصفحك فقط ولا تُرفع لأي مكان.</div>
        <button type="button" class="btn btn-primary" id="ld">استيراد ملفات المتدربين (يمكن اختيار عدة ملفات)</button><div id="st" style="margin-top:12px"></div></div>`;
      box.querySelector('#ld').addEventListener('click', () => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json'; inp.multiple = true;
        inp.onchange = async () => {
          const rows = [];
          for (const file of inp.files) { try { const o = JSON.parse(await file.text()); if (o.app === 'riyad101') rows.push({ name: file.name.replace(/\.json$/, ''), s: o.data }); } catch { /* تجاهل */ } }
          if (!rows.length) { toast('لم يتم العثور على ملفات صالحة', 'bad'); return; }
          const agg = {};
          rows.forEach(r => Object.entries(r.s.skills || {}).forEach(([k, v]) => { (agg[k] ||= { a: 0, c: 0 }); agg[k].a += v.a; agg[k].c += v.c; }));
          const hard = Object.entries(agg).filter(([k, v]) => SKILLS[k] && v.a >= 5).map(([k, v]) => ({ k, p: pct(v.c, v.a) })).sort((a, b) => a.p - b.p).slice(0, 8);
          box.querySelector('#st').innerHTML = `<h3>${rows.length} متدرب</h3><div class="tblwrap"><table class="tbl"><tr><th>الملف</th><th>دروس مكتملة</th><th>أسئلة</th><th>الدقة</th><th>متوسط الاختبارات</th></tr>
            ${rows.map(r => { const at = r.s.attempts || []; const ex = r.s.exams || []; return `<tr><td>${esc(r.name)}</td><td>${Object.values(r.s.lessons || {}).filter(l => l.completed).length}/${ALL_LESSONS.length}</td><td>${at.length}</td><td>${pct(at.filter(a => a.ok).length, at.length)}%</td><td>${ex.length ? Math.round(ex.reduce((s, e) => s + e.pct, 0) / ex.length) + '%' : '—'}</td></tr>`; }).join('')}</table></div>
            <h3 style="margin-top:12px">أصعب المهارات على المجموعة</h3>${hard.map(h => `<div class="skillbar"><span>${esc(SKILLS[h.k].name)}</span><div class="bar"><i style="width:${h.p}%"></i></div><b>${h.p}%</b></div>`).join('') || '<p class="muted small">بيانات غير كافية.</p>'}`;
        };
        inp.click();
      });
    },
    err() {
      box.innerHTML = `<div class="card"><h2>ملاحظات على الحقيبة تحتاج اعتمادك</h2><p class="muted small">رُصدت أثناء تحليل الحقيبة ومراجعة الأمثلة حسابيًا. لم نغيّر أي تمرين في البنك؛ وحيث يلزم عرضنا الصواب في الشرح مع تنبيه واضح للمتدرب.</p>
        <div class="tblwrap"><table class="tbl"><tr><th>الصفحة</th><th>الملاحظة</th></tr>${ERRATA.map(e => `<tr><td>${e.page}</td><td>${esc(e.text)}</td></tr>`).join('')}</table></div></div>`;
    },
    io() {
      box.innerHTML = `<div class="card"><h2>تصدير واستيراد</h2><div class="grid g2">
        <button type="button" class="btn btn-primary" id="ex">${icon('doc')} تصدير overrides.json (للنشر)</button>
        <button type="button" class="btn" id="im">استيراد overrides.json</button>
        <button type="button" class="btn" id="ec">تصدير المحتوى كاملًا (JSON للأرشفة وإعادة الاستخدام)</button>
        <button type="button" class="btn btn-ghost" id="rs" style="color:var(--bad)">حذف المسودة والرجوع للمنشور</button></div></div>`;
      box.querySelector('#ex').addEventListener('click', () => { const out = { ...d }; delete out.version; download('overrides.json', JSON.stringify({ version: 1, ...out }, null, 2)); });
      box.querySelector('#im').addEventListener('click', async () => { try { const o = JSON.parse(await readFile()); saveDraft({ ...structuredClone(DEFAULTS), ...o }); toast('تم الاستيراد إلى المسودة', 'ok'); render(el, ['io']); } catch (e) { toast('ملف غير صالح', 'bad'); } });
      box.querySelector('#ec').addEventListener('click', () => download('riyad101-content.json', JSON.stringify({ course: COURSE, book: BOOK_ALL, errata: ERRATA }, null, 1)));
      box.querySelector('#rs').addEventListener('click', async () => { if (await ask('حذف كل التعديلات غير المنشورة؟', { ok: 'حذف', danger: true })) { clearDraft(); toast('تم'); render(el, ['io']); } });
    }
  };
  (T[tab] || T.pub)();
}
