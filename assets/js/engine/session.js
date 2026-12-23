// جلسة تدريب: سؤال واحد في كل مرة، مع ملخص النتائج وإعادة التدريب على الأخطاء
import { renderQuestion } from './runner.js';
import { makeQ, SKILLS, bookQ, BOOK_ALL } from './bank.js';
import { md } from '../core/mathx.js';
import { esc } from '../core/util.js';
import { needName, recordAttempt } from '../core/attempts.js';

/**
 * @param {HTMLElement} el
 * @param {Array} qs  الأسئلة
 * @param {{title, mode, onFinish(result), onAnswer(q, ok)}} opts
 */
export function runSession(el, qs, opts = {}) {
  let i = 0;
  const res = qs.map(() => null); // نتيجة المحاولة الأولى
  const mode = opts.mode || 'practice';
  let t0 = Date.now();

  const similar = q => {
    if (q.remake) return q.remake();
    if (q.gen && SKILLS[q.gen.skill]) return makeQ(q.gen.skill, q.gen.level);
    if (q.src === 'book') { const b = BOOK_ALL.find(x => `book:${x[0]}:${x[1]}` === q.key); if (b) return bookQ(b); }
    return q;
  };

  function show() {
    const q = qs[i];
    el.innerHTML = `
      <div class="card">
        <div class="row" style="margin-bottom:8px"><b>${esc(opts.title || 'تدريب')}</b><span class="spacer"></span><span class="muted small">السؤال ${i + 1} من ${qs.length}</span></div>
        <div class="bar" style="margin-bottom:12px"><i style="width:${(i / qs.length) * 100}%"></i></div>
        <div class="qslot"></div>
        <div class="row" style="margin-top:12px">
          ${i > 0 ? '<button type="button" class="btn" data-nav="prev">→ السابق</button>' : ''}
          <span class="spacer"></span>
          <button type="button" class="btn btn-primary" data-nav="next">${i < qs.length - 1 ? 'التالي ←' : 'إنهاء وعرض النتيجة'}</button>
        </div>
      </div>`;
    const slot = el.querySelector('.qslot');
    const mount = (qq, replaceIdx) => renderQuestion(slot, qq, {
      mode, number: i + 1,
      onResult: r => { if (r.first && res[i] === null) { res[i] = r.ok; opts.onAnswer?.(qq, r.ok); } },
      onSimilar: () => { const n = similar(qq); if (qq.reviewKey) n.reviewKey = qq.reviewKey; qs[i] = n; mount(n); }
    });
    mount(q);
    let warned = false;
    el.querySelector('[data-nav=next]').addEventListener('click', () => {
      // تنبيه إن اختار المتدرب إجابة ولم يضغط «تحقق» (السؤال يُحسب غير مُجاب)
      if (res[i] === null && !warned) {
        warned = true;
        slot.insertAdjacentHTML('beforeend', '<div class="fb fb-warn" style="margin-top:8px">لم تتحقق من إجابتك بعد، لذلك لن يُحسب هذا السؤال. اضغط «تحقق» أولًا، أو اضغط «التالي» مرة أخرى لتخطيه.</div>');
        return;
      }
      if (i < qs.length - 1) { i++; show(); } else finish();
    });
    el.querySelector('[data-nav=prev]')?.addEventListener('click', () => { i--; show(); });
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function finish() {
    const answered = res.filter(x => x !== null).length;
    const correct = res.filter(x => x === true).length;
    const wrong = qs.filter((_, k) => res[k] === false);
    const skipped = qs.filter((_, k) => res[k] === null);
    const pct = qs.length ? Math.round((correct / qs.length) * 100) : 0;
    opts.onFinish?.({ correct, total: qs.length, answered, pct, wrong, skipped, items: qs.map((q, k) => ({ skill: q.skill, ok: res[k] })) });
    if (opts.record) {
      const names = [...new Set(qs.map(q => q.skillName).filter(Boolean))];
      recordAttempt({ kind: opts.record, topic: opts.topic || (names.slice(0, 3).join('، ') + (names.length > 3 ? ` (+${names.length - 3})` : '')), correct, total: qs.length, secs: (Date.now() - t0) / 1000 });
    }
    el.innerHTML = `
      <div class="card">
        <div class="result-hero"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
          <div><h2>انتهى التدريب</h2><p>إجابات صحيحة من المحاولة الأولى: <b>${correct}</b> من ${qs.length}${skipped.length ? ` · لم تُجب عن ${skipped.length}` : ''}</p></div></div>
        ${wrong.length ? `<h3 style="margin-top:12px">الأسئلة التي أخطأت فيها</h3><ul>${wrong.map(q => `<li>${esc(q.skillName || '')}: ${md(String(q.prompt).slice(0, 140))}</li>`).join('')}</ul>
          <p class="muted small">سُجلت هذه الأسئلة في دفتر الأخطاء وستعود إليك للمراجعة بالتكرار المتباعد.</p>` : (skipped.length ? '' : '<p>ممتاز! لا توجد أخطاء.</p>')}
        ${skipped.length ? `<h3 style="margin-top:12px">أسئلة لم تُحسب (لم تضغط «تحقق»)</h3><ul>${skipped.map(q => `<li>${esc(q.skillName || '')}: ${md(String(q.prompt).slice(0, 140))}</li>`).join('')}</ul>` : ''}
        <div class="row" style="margin-top:12px">
          ${wrong.length ? '<button type="button" class="btn btn-green" data-act="retry">إعادة التدريب على الأخطاء بأسئلة مشابهة</button>' : ''}
          ${opts.restart ? '<button type="button" class="btn" data-act="again">تدريب جديد</button>' : ''}
          ${opts.backHref ? `<a class="btn ${opts.backLabel ? 'btn-primary' : 'btn-ghost'}" href="${opts.backHref}">${esc(opts.backLabel || 'رجوع')}</a>` : ''}
        </div>
      </div>`;
    el.querySelector('[data-act=retry]')?.addEventListener('click', () => runSession(el, wrong.map(similar), { ...opts, title: 'إعادة التدريب على الأخطاء' }));
    el.querySelector('[data-act=again]')?.addEventListener('click', () => opts.restart());
  }
  if (opts.record) needName(el, () => { t0 = Date.now(); show(); }); else show();
}
