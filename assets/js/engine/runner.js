// عرض سؤال واحد وتصحيحه: اختيار من متعدد، إدخال عددي/جبري، مجموعات، مصفوفات، خانات متعددة
import { md, opt, tex } from '../core/mathx.js';
import { check, answerMd } from '../core/checker.js';
import { store } from '../core/store.js';
import { esc, LETTERS } from '../core/util.js';

// لوحة الرموز: صف علوي للمتغيرات والأسس (أخضر)، ثم الأرقام بترتيب الآلة الحاسبة (يسار) والعمليات (يمين)
const TOP = {
  num: ['^', '√', 'π'],
  expr: ['x', 'y', 'x²', '^', '√', 'π'],
  fields: ['x', 'y', 'x²', '^', '√', 'π'],
  set: ['{', '}', ',', '∅', 'a', 'b'],
  roots: ['x', ',', '±', '^', '√'],
};
const PAD = [
  ['7', '8', '9', '+', '−'],
  ['4', '5', '6', '×', '÷'],
  ['1', '2', '3', '(', ')'],
  ['0', '.', '⌫', '/'],
];
function previewTex(s) {
  let t = String(s).replace(/\{/g, '\\{').replace(/\}/g, '\\}') // أقواس المجموعات أولًا حتى لا تُفسد أقواس الأسس والجذور
    .replace(/\*/g, '\\times ').replace(/×/g, '\\times ').replace(/÷/g, '\\div ')
    .replace(/−/g, '-').replace(/\^(-?\d+|\w)/g, '^{$1}').replace(/√(\d+|\w)/g, '\\sqrt{$1}')
    .replace(/∅/g, '\\phi ').replace(/π/g, '\\pi ').replace(/±/g, '\\pm ');
  return t;
}

function keyboardHTML(type) {
  const OPS = '+−×÷()/';
  const btn = (k, cls = '') => `<button type="button" class="mk${cls}" data-k="${esc(k)}" aria-label="${k === '⌫' ? 'حذف' : esc(k)}">${esc(k)}</button>`;
  const top = TOP[type] || TOP.num;
  return `<div class="mkb" role="group" aria-label="لوحة مفاتيح رياضية">
    <div class="mk-row mk-top" style="grid-template-columns:repeat(${top.length},1fr)">${top.map(k => btn(k, ' mk-var')).join('')}</div>
    <div class="mk-pad">${PAD.map(row => row.map((k, j) => btn(k, (k === '⌫' ? ' mk-del' : OPS.includes(k) ? ' mk-op' : ' mk-num') + (j === 3 ? ' mk-gap' : '') + (j === 3 && row.length === 4 ? ' mk-wide' : ''))).join('')).join('')}</div>
  </div>`;
}

function insertAt(inp, text) {
  const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? inp.value.length;
  if (text === '⌫') {
    if (s === e && s > 0) { inp.value = inp.value.slice(0, s - 1) + inp.value.slice(e); inp.setSelectionRange(s - 1, s - 1); }
    else { inp.value = inp.value.slice(0, s) + inp.value.slice(e); inp.setSelectionRange(s, s); }
  } else {
    const map = { 'x²': 'x^2', '√': '√(' };
    const t = map[text] ?? text;
    inp.value = inp.value.slice(0, s) + t + inp.value.slice(e);
    const p = s + t.length; inp.setSelectionRange(p, p);
  }
  inp.dispatchEvent(new Event('input', { bubbles: true }));
}

const kbStartsOpen = type => !['mcq', 'matrix'].includes(type) && store.state.settings.keyboard !== false && matchMedia('(pointer:coarse)').matches;

function inputHTML(q, idx) {
  // الجوال: لوحة الرموز الرياضية ظاهرة افتراضيًا (وتُخفى لوحة النظام)، ويمكن إغلاقها بزر ⌨ لاستخدام لوحة النظام. خانات المصفوفة تستخدم لوحة النظام دائمًا
  const a = q.ans, kbOn = kbStartsOpen(a.type);
  const im = kbOn ? 'none' : 'text';
  // النص التوضيحي يجمع عربيًا ومعادلة داخل خانة اتجاهها LTR، فنعزل اتجاه كل جزء حتى لا يظهر مقلوبًا
  const bidiPh = ph => /[\u0600-\u06FF]/.test(ph)
    ? '\u2067' + ph.replace(/[^\u0600-\u06FF\s،:](?:[^\u0600-\u06FF،]*[^\u0600-\u06FF\s،])?/g, m => '\u2066' + m + '\u2069') + '\u2069'
    : ph;
  const field = (ph, i = 0, lab = '') => `
    <label class="ansfield">${lab ? `<span class="flab">${md(lab)}</span>` : ''}
      <input class="ans-in" dir="ltr" data-i="${i}" inputmode="${im}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(bidiPh(ph))}" aria-label="الإجابة">
      <span class="pv" aria-hidden="true"></span>
    </label>`;
  switch (a.type) {
    case 'mcq':
      return `<div class="opts" role="radiogroup">${a.options.map((o, i) =>
        `<button type="button" class="opt" role="radio" aria-checked="false" data-i="${i}"><span class="ol">${LETTERS[i]}</span><span class="ot">${opt(o)}</span></button>`).join('')}</div>`;
    case 'num': return field(a.ph || 'مثال: 3/4 أو 0.75');
    case 'expr': return field(a.ph || 'مثال: 2x^2+3x-1');
    case 'set': return field(a.ph || 'مثال: {1, 2, a} أو ∅');
    case 'roots': return field(a.ph || 'اكتب الحلول مفصولة بفاصلة: 2, -3');
    case 'matrix': {
      const r = a.value.length, c = a.value[0].length;
      return `<div class="mgrid-wrap" dir="ltr"><span class="brk">[</span><div class="mgrid" style="grid-template-columns:repeat(${c},minmax(52px,72px))">${
        a.value.map((row, i) => row.map((_, j) => `<input class="ans-cell" data-r="${i}" data-c="${j}" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr" aria-label="الصف ${i + 1} العمود ${j + 1}">`).join('')).join('')
      }</div><span class="brk">]</span></div>`;
    }
    case 'fields': return `<div class="fields">${a.fields.map((f, i) => field(f.ph || '', i, f.label)).join('')}</div>`;
  }
  return '';
}

/**
 * يعرض سؤالًا داخل عنصر
 * opts.mode: practice | check | sim | train | review
 * opts.onResult({ok, first, value})  يُستدعى عند التحقق
 * opts.onSimilar()  زر سؤال مشابه
 * opts.number  رقم السؤال المعروض
 */
export function renderQuestion(el, q, opts = {}) {
  const mode = opts.mode || 'practice';
  const sim = mode === 'sim';
  let attempts = 0, hintShown = 0, solved = false, value = opts.value ?? null;

  el.innerHTML = `
    <article class="qcard" data-type="${q.ans.type}">
      <header class="qhead">
        ${opts.number ? `<span class="qnum">${opts.number}</span>` : ''}
        <span class="chips">
          ${q.levelName ? `<span class="chip lv${q.level}">${q.levelName}</span>` : ''}
          ${q.skillName ? `<span class="chip">${esc(q.skillName)}</span>` : ''}
          ${q.src === 'book' ? `<span class="chip chip-book" title="من تمارين الحقيبة">الحقيبة${q.page ? ' ص' + q.page : ''}</span>` : ''}
        </span>
      </header>
      <div class="qprompt">${md(q.prompt)}</div>
      ${q.visual ? `<div class="qvisual">${q.visual}</div>` : ''}
      <div class="qinput">${inputHTML(q)}</div>
      ${['mcq', 'matrix'].includes(q.ans.type) ? '' : `<div class="kbwrap" ${kbStartsOpen(q.ans.type) ? '' : 'hidden'}>${keyboardHTML(q.ans.type)}</div>`}
      <div class="qactions">
        ${sim ? '' : `<button type="button" class="btn btn-primary" data-act="check">تحقّق</button>`}
        ${(sim && !opts.oneHint) || !(q.hints?.length) ? '' : `<button type="button" class="btn" data-act="hint" ${sim && opts.hintUsed ? 'disabled' : ''}>تلميح <span class="hc">(${sim ? (opts.hintUsed ? 0 : 1) : q.hints.length})</span></button>`}
        ${sim ? '' : `<button type="button" class="btn" data-act="sol" disabled title="يظهر الحل بعد محاولتك">الحل التفصيلي</button>`}
        ${!sim && opts.onSimilar ? `<button type="button" class="btn btn-ghost" data-act="sim">سؤال مشابه ↻</button>` : ''}
        ${['mcq', 'matrix'].includes(q.ans.type) ? '' : `<button type="button" class="btn btn-ghost btn-icon" data-act="kb" aria-label="لوحة المفاتيح الرياضية" title="لوحة المفاتيح الرياضية">⌨</button>`}
      </div>
      <div class="qhints" aria-live="polite">${sim && opts.oneHint && opts.hintUsed && q.hints?.length ? `<div class="hint"><b>تلميح:</b> ${md(q.hints[0])}</div>` : ''}</div>
      <div class="qfeedback" aria-live="polite"></div>
      <div class="qsolution" hidden></div>
    </article>`;

  const card = el.querySelector('.qcard');
  const fb = card.querySelector('.qfeedback');
  const kbw = card.querySelector('.kbwrap');
  let lastFocus = card.querySelector('.ans-in');

  // إظهار لوحة المفاتيح تلقائيًا على الأجهزة اللمسية

  // استعادة قيمة سابقة (وضع المحاكاة)
  const restore = v => {
    if (v == null) return;
    const t = q.ans.type;
    if (t === 'mcq') card.querySelectorAll('.opt').forEach(b => { const on = Number(b.dataset.i) === Number(v); b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); });
    else if (t === 'matrix') card.querySelectorAll('.ans-cell').forEach(c => c.value = v?.[c.dataset.r]?.[c.dataset.c] ?? '');
    else if (t === 'fields') card.querySelectorAll('.ans-in').forEach(c => c.value = v?.[c.dataset.i] ?? '');
    else { const i = card.querySelector('.ans-in'); if (i) i.value = v; }
    card.querySelectorAll('.ans-in').forEach(updPv);
  };

  function readValue() {
    const t = q.ans.type;
    if (t === 'mcq') return value;
    if (t === 'matrix') {
      const out = q.ans.value.map(r => r.map(() => ''));
      card.querySelectorAll('.ans-cell').forEach(c => { out[c.dataset.r][c.dataset.c] = c.value; });
      return out;
    }
    if (t === 'fields') return [...card.querySelectorAll('.ans-in')].map(i => i.value);
    return card.querySelector('.ans-in')?.value ?? '';
  }
  function displayValue(v) {
    const t = q.ans.type;
    if (t === 'mcq') return v == null ? '—' : answerMd({ type: 'mcq', options: q.ans.options, correct: v });
    if (t === 'matrix') return `$\\begin{bmatrix}${v.map(r => r.map(x => x || '?').join('&')).join('\\\\')}\\end{bmatrix}$`;
    if (t === 'fields') return q.ans.fields.map((f, i) => `${f.label}: ${v[i] || '—'}`).join('، ');
    return String(v || '—');
  }
  function updPv(inp) {
    const pv = inp.parentElement.querySelector('.pv');
    if (!pv) return;
    pv.innerHTML = inp.value.trim() ? tex(previewTex(inp.value)) : '';
  }

  card.addEventListener('input', e => {
    if (e.target.classList.contains('ans-in')) updPv(e.target);
    if (sim && opts.onChange) opts.onChange(readValue());
  });
  card.addEventListener('focusin', e => { if (e.target.classList.contains('ans-in')) lastFocus = e.target; });
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('.ans-in, .ans-cell') && !sim) { e.preventDefault(); doCheck(); }
  });

  card.addEventListener('click', e => {
    const o = e.target.closest('.opt');
    if (o && !solved) {
      value = Number(o.dataset.i);
      card.querySelectorAll('.opt').forEach(b => { b.classList.toggle('sel', b === o); b.setAttribute('aria-checked', b === o); });
      if (sim && opts.onChange) opts.onChange(value);
      return;
    }
    const k = e.target.closest('.mk');
    if (k) { const inp = lastFocus || card.querySelector('.ans-in'); if (inp) { insertAt(inp, k.dataset.k); if (!matchMedia('(pointer:coarse)').matches) inp.focus(); } return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'check') doCheck();
    if (act === 'hint') showHint(b);
    if (act === 'sol') showSolution();
    if (act === 'sim') opts.onSimilar?.();
    if (act === 'kb') {
      kbw.hidden = !kbw.hidden;
      const on = !kbw.hidden;
      store.setSetting('keyboard', on);
      card.querySelectorAll('.ans-in').forEach(i => { i.setAttribute('inputmode', on && matchMedia('(pointer:coarse)').matches ? 'none' : 'text'); if (!on) { i.blur(); i.focus(); } });
    }
  });

  function showHint(btn) {
    if (sim) { // في الاختبار: تلميح واحد فقط لكل سؤال
      if (!opts.oneHint || opts.hintUsed || !q.hints?.length) return;
      opts.hintUsed = true;
      card.querySelector('.qhints').insertAdjacentHTML('beforeend', `<div class="hint"><b>تلميح:</b> ${md(q.hints[0])}</div>`);
      btn.querySelector('.hc').textContent = '(0)'; btn.disabled = true;
      opts.onHint?.();
      return;
    }
    if (!q.hints || hintShown >= q.hints.length) return;
    const box = card.querySelector('.qhints');
    box.insertAdjacentHTML('beforeend', `<div class="hint"><b>تلميح ${hintShown + 1}:</b> ${md(q.hints[hintShown])}</div>`);
    hintShown++;
    btn.querySelector('.hc').textContent = `(${q.hints.length - hintShown})`;
    if (hintShown >= q.hints.length) btn.disabled = true;
  }

  function showSolution() {
    const s = card.querySelector('.qsolution');
    s.hidden = false;
    s.innerHTML = `<h4>الحل التفصيلي</h4><ol class="steps">${(q.solution || []).map(x => `<li>${md(x)}</li>`).join('')}</ol>
      <p class="final">الإجابة الصحيحة: ${md(answerMd(q.ans))}</p>
      ${q.why ? `<div class="note-mistake"><b>تنبيه لخطأ شائع:</b> ${md(q.why)}</div>` : ''}`;
    solved = true;
    card.querySelector('[data-act="sol"]').disabled = true;
  }

  function doCheck() {
    if (solved) return;
    const v = readValue();
    const r = check(q.ans, v);
    if (r.invalid) { fb.innerHTML = `<div class="fb fb-warn">${esc(r.msg)}</div>`; return; }
    attempts++;
    const first = attempts === 1;
    if (first && mode !== 'check-silent') {
      store.recordAttempt({
        skill: q.skill, lesson: q.lesson, ok: r.ok, src: mode,
        q: mode === 'review' ? null : q, userAns: displayValue(v), correctAns: answerMd(q.ans)
      });
    }
    card.querySelector('[data-act="sol"]').disabled = false;
    if (r.ok) {
      fb.innerHTML = `<div class="fb fb-ok">✓ إجابة صحيحة${first ? '' : ' بعد المحاولة'}. أحسنت.</div>`;
      card.classList.add('is-ok');
      if (mode === 'train' || mode === 'review' || mode === 'check') showSolution();
      solved = true;
      card.querySelectorAll('.opt').forEach(b => { if (Number(b.dataset.i) === q.ans.correct) b.classList.add('ok'); });
      card.querySelector('[data-act="check"]').disabled = true;
    } else {
      card.classList.add('is-bad');
      const msg = r.msg || (attempts < 2 ? 'الإجابة غير صحيحة. راجع خطواتك وحاول مرة أخرى، أو استخدم التلميح.' : 'الإجابة غير صحيحة. يمكنك الآن عرض الحل التفصيلي.');
      fb.innerHTML = `<div class="fb fb-bad">✗ ${esc(msg)}</div>`;
      if (q.ans.type === 'mcq') card.querySelectorAll('.opt.sel').forEach(b => b.classList.add('bad'));
      if (attempts >= 2 && q.ans.type === 'mcq') {
        card.querySelectorAll('.opt').forEach(b => { if (Number(b.dataset.i) === q.ans.correct) b.classList.add('ok'); });
        showSolution();
      }
    }
    opts.onResult?.({ ok: r.ok, first, value: v, attempts });
  }

  restore(value);
  return { readValue, check: doCheck, el: card };
}

// تصحيح صامت (للاختبار بوضع المحاكاة بعد الانتهاء)
export function grade(q, v) {
  if (v == null || v === '' || (Array.isArray(v) && v.flat().every(x => String(x ?? '').trim() === ''))) return { ok: false, blank: true };
  const r = check(q.ans, v);
  return { ok: !!r.ok, blank: !!r.invalid };
}
