// أدوات بصرية تفاعلية (تُستخدم داخل الدروس وفي مختبر الرياضيات)
import { tex, md } from '../core/mathx.js';
import { esc, uid, gcd, Frac } from '../core/util.js';
import { parseSet } from '../core/checker.js';
import { numValue, normalize } from '../core/expr.js';
import { FIG } from './figures.js';
import { polyTex, polyMul, polyAdd, det2, det3, matMul } from './gen-core.js';

const on = (el, sel, ev, fn) => el.querySelectorAll(sel).forEach(x => x.addEventListener(ev, fn));
const num = (v, d = 0) => { const x = parseFloat(String(v).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace('−', '-')); return isFinite(x) ? x : d; };
const r2 = x => Math.round(x * 100) / 100;
const setT = a => (a.length ? `\\{${a.join(', ')}\\}` : '\\phi');

export const TOOLS = {
  // ---------------- مخطط فن ----------------
  venn: {
    title: 'مخطط فن التفاعلي', unit: 'u1', desc: 'اكتب المجموعات واختر العملية لترى المنطقة المظللة والناتج.',
    html: (o = {}) => `
      <div class="lab-ctrl">
        <label>U (الشاملة)<input class="input" dir="ltr" data-k="U" value="1,2,3,4,5,6,7,8,9,10"></label>
        <label>A<input class="input" dir="ltr" data-k="A" value="1,2,3,4,5"></label>
        <label>B<input class="input" dir="ltr" data-k="B" value="4,5,6,7"></label>
        <label>العملية<select class="input" data-k="op">
          ${[['int', 'A ∩ B'], ['union', 'A ∪ B'], ['diff', 'A − B'], ['diffb', 'B − A'], ['comp', 'Ā (متممة A)'], ['compb', 'B̄'], ['sym', 'A ⊕ B'], ['dmu', '(A ∪ B)‾'], ['dmi', '(A ∩ B)‾']]
        .map(([v, t]) => `<option value="${v}" ${o.op === v ? 'selected' : ''}>${t}</option>`).join('')}
        </select></label>
      </div>
      <div class="venn"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const id = uid();
      const draw = () => {
        const g = k => el.querySelector(`[data-k="${k}"]`).value;
        const toArr = s => parseSet(s.includes('{') ? s : `{${s}}`).map(x => x.slice(2));
        let U = toArr(g('U')), A = toArr(g('A')), B = toArr(g('B'));
        const op = g('op');
        U = [...new Set([...U, ...A, ...B])];
        const inA = x => A.includes(x), inB = x => B.includes(x);
        const regionOf = x => (inA(x) && inB(x) ? 'ab' : inA(x) ? 'a' : inB(x) ? 'b' : 'o');
        const sel = { int: ['ab'], union: ['a', 'ab', 'b'], diff: ['a'], diffb: ['b'], comp: ['b', 'o'], compb: ['a', 'o'], sym: ['a', 'b'], dmu: ['o'], dmi: ['a', 'b', 'o'] }[op];
        const res = U.filter(x => sel.includes(regionOf(x)));
        const label = { int: 'A \\cap B', union: 'A \\cup B', diff: 'A - B', diffb: 'B - A', comp: '\\bar{A}', compb: '\\bar{B}', sym: 'A \\oplus B', dmu: '\\overline{A \\cup B}', dmi: '\\overline{A \\cap B}' }[op];
        const pos = { a: [120, 125], ab: [210, 125], b: [300, 125], o: [210, 240] };
        const items = { a: [], ab: [], b: [], o: [] };
        U.forEach(x => items[regionOf(x)].push(x));
        const place = (k) => items[k].slice(0, 12).map((x, i) => {
          const cols = k === 'o' ? 8 : k === 'ab' ? 2 : 3, dx = k === 'o' ? 34 : 26, dy = 22;
          const c = i % cols, r = Math.floor(i / cols);
          const x0 = pos[k][0] + (c - (Math.min(cols, items[k].length) - 1) / 2) * dx;
          const y0 = pos[k][1] + (r - (Math.ceil(Math.min(items[k].length, 12) / cols) - 1) / 2) * dy;
          return `<text class="el" x="${x0}" y="${k === 'o' ? pos.o[1] + r * dy : y0}" text-anchor="middle" dominant-baseline="middle">${esc(x)}</text>`;
        }).join('') + (items[k].length > 12 ? `<text class="el" x="${pos[k][0]}" y="${pos[k][1] + 60}" text-anchor="middle">…</text>` : '');
        el.querySelector('.venn').innerHTML = `
          <svg viewBox="0 0 420 270" role="img" aria-label="مخطط فن للعملية">
            <defs>
              <clipPath id="ca${id}"><circle cx="160" cy="125" r="95"/></clipPath>
              <mask id="ma${id}"><rect width="420" height="270" fill="#fff"/><circle cx="260" cy="125" r="95" fill="#000"/></mask>
              <mask id="mb${id}"><rect width="420" height="270" fill="#fff"/><circle cx="160" cy="125" r="95" fill="#000"/></mask>
              <mask id="mo${id}"><rect width="420" height="270" fill="#fff"/><circle cx="160" cy="125" r="95" fill="#000"/><circle cx="260" cy="125" r="95" fill="#000"/></mask>
            </defs>
            ${sel.includes('o') ? `<rect class="reg" x="6" y="6" width="408" height="258" rx="10" mask="url(#mo${id})"/>` : ''}
            ${sel.includes('a') ? `<circle class="reg" cx="160" cy="125" r="95" mask="url(#ma${id})"/>` : ''}
            ${sel.includes('b') ? `<circle class="reg" cx="260" cy="125" r="95" mask="url(#mb${id})"/>` : ''}
            ${sel.includes('ab') ? `<circle class="reg" cx="260" cy="125" r="95" clip-path="url(#ca${id})"/>` : ''}
            <rect class="u" x="6" y="6" width="408" height="258" rx="10"/>
            <circle class="c" cx="160" cy="125" r="95"/><circle class="c" cx="260" cy="125" r="95"/>
            <text x="78" y="40" font-weight="700">A</text><text x="335" y="40" font-weight="700">B</text><text x="392" y="28" font-weight="700">U</text>
            ${place('a')}${place('ab')}${place('b')}${place('o')}
          </svg>`;
        el.querySelector('.lab-out').innerHTML = md(`$${label} = ${setT(res)}$`);
      };
      on(el, 'input,select', 'input', draw); draw();
    }
  },

  // ---------------- المجموعات العددية ----------------
  numsets: {
    title: 'تمثيل المجموعات العددية', unit: 'u1', desc: 'اكتب عددًا لترى المجموعات التي ينتمي إليها.',
    html: () => `
      <div class="lab-ctrl"><label>العدد<input class="input" dir="ltr" data-k="n" value="-3" placeholder="مثل: 5 ، -2 ، 3/4 ، √2 ، π"></label></div>
      <div class="chips" style="margin-bottom:8px">${['5', '0', '-3', '3/4', '0.25', '√2', '√9', 'π'].map(x => `<button type="button" class="chip" data-ex="${x}">${x}</button>`).join('')}</div>
      <div class="ns-svg"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const inp = el.querySelector('[data-k="n"]');
      const draw = () => {
        const raw = inp.value.trim();
        let cls = null, val = null, why = '';
        try {
          const s = normalize(raw);
          val = numValue(s.replace(/(^|[^a-z])e(?![a-z])/g, '$1(2.718281828459045)'));
          const rationalish = [...Array(400)].some((_, k) => Math.abs(val * (k + 1) - Math.round(val * (k + 1))) < 1e-9);
          if (/[√π]|e/.test(s) && !rationalish) { cls = 'QB'; why = 'لا يمكن كتابته على صورة كسر (تمثيله العشري غير منتهٍ وغير دوري).'; }
          else if (Number.isInteger(Math.round(val * 1e9) / 1e9)) { val = Math.round(val); cls = val >= 1 ? 'N' : val === 0 ? 'W' : 'Z'; why = /[√/]/.test(s) ? `بعد التبسيط يساوي ${val}.` : ''; }
          else { cls = 'Q'; why = 'يمكن كتابته على صورة كسر a/b.'; }
        } catch { cls = null; }
        const chain = { N: ['N', 'W', 'Z', 'Q', 'R'], W: ['W', 'Z', 'Q', 'R'], Z: ['Z', 'Q', 'R'], Q: ['Q', 'R'], QB: ['QB', 'R'] }[cls] || [];
        const hl = k => (chain.includes(k) ? ' style="fill:var(--green-2);opacity:.35"' : ' style="fill:var(--surface-2);opacity:.6"');
        el.querySelector('.ns-svg').innerHTML = `<svg class="fig" style="max-width:420px" viewBox="0 0 420 250" role="img" aria-label="احتواء المجموعات العددية">
          <rect x="5" y="5" width="410" height="240" rx="12"${hl('R')} stroke="var(--bad)" stroke-width="1.5"/>
          <ellipse cx="170" cy="130" rx="150" ry="100"${hl('Q')} stroke="var(--navy-3)"/>
          <ellipse cx="170" cy="135" rx="112" ry="74"${hl('Z')} stroke="var(--navy-3)"/>
          <ellipse cx="170" cy="140" rx="76" ry="50"${hl('W')} stroke="var(--navy-3)"/>
          <ellipse cx="170" cy="145" rx="40" ry="26"${hl('N')} stroke="var(--navy-3)"/>
          <circle cx="365" cy="190" r="38"${hl('QB')} stroke="var(--navy-3)"/>
          <g class="lbl" font-size="15" style="fill:var(--text)"><text x="395" y="30">ℝ</text><text x="285" y="62">ℚ</text><text x="252" y="92">ℤ</text><text x="228" y="118">𝕎</text><text x="162" y="150">ℕ</text><text x="357" y="195">ℚ̄</text></g>
        </svg>`;
        const names = { N: 'الطبيعية ℕ', W: 'الكلية 𝕎', Z: 'الصحيحة ℤ', Q: 'النسبية ℚ', QB: 'غير النسبية ℚ̄', R: 'الحقيقية ℝ' };
        el.querySelector('.lab-out').innerHTML = cls ? `<b>${esc(raw)}</b> ينتمي إلى: ${chain.map(k => names[k]).join(' ، ')}<br><span class="muted small">${esc(why)}${val != null ? ` (قيمته ≈ ${r2(val)})` : ''}</span>` : '<span class="muted">اكتب عددًا صحيحًا</span>';
      };
      inp.addEventListener('input', draw);
      on(el, '[data-ex]', 'click', e => { inp.value = e.currentTarget.dataset.ex; draw(); });
      draw();
    }
  },

  // ---------------- خط الأعداد ----------------
  numberline: {
    title: 'خط الأعداد التفاعلي', unit: 'found', desc: 'اختر عددًا ابتدائيًا ومقدار الإضافة أو الطرح وشاهد الحركة على خط الأعداد.',
    html: () => `
      <div class="lab-ctrl">
        <label>نبدأ من: <b data-o="a">-3</b><input type="range" min="-10" max="10" value="-3" data-k="a"></label>
        <label>العملية<select class="input" data-k="op"><option value="+">+ جمع</option><option value="-">− طرح</option></select></label>
        <label>العدد: <b data-o="b">5</b><input type="range" min="-10" max="10" value="5" data-k="b"></label>
      </div><div class="nl"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const a = +el.querySelector('[data-k=a]').value, b = +el.querySelector('[data-k=b]').value, op = el.querySelector('[data-k=op]').value;
        el.querySelector('[data-o=a]').textContent = a; el.querySelector('[data-o=b]').textContent = b;
        const step = op === '+' ? b : -b, r = a + step;
        const X = v => 20 + (v + 20) * 10;
        const ticks = Array.from({ length: 41 }, (_, i) => i - 20).map(v => `<line x1="${X(v)}" y1="70" x2="${X(v)}" y2="${v % 5 ? 76 : 80}"/>${v % 5 === 0 ? `<text x="${X(v)}" y="96" text-anchor="middle">${v}</text>` : ''}`).join('');
        const mid = (X(a) + X(r)) / 2, h = Math.min(50, 10 + Math.abs(step) * 3);
        el.querySelector('.nl').innerHTML = `<svg viewBox="0 0 440 110" role="img" aria-label="خط الأعداد"><line x1="10" y1="70" x2="430" y2="70" stroke-width="1.5"/>${ticks}
          ${step ? `<path d="M${X(a)} 66 Q ${mid} ${66 - h} ${X(r)} 66" fill="none" style="stroke:var(--green)" stroke-width="2.5" marker-end="url(#ar)"/>` : ''}
          <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" style="fill:var(--green)"/></marker></defs>
          <circle cx="${X(a)}" cy="70" r="5" style="fill:var(--navy-3)"/><circle cx="${X(r)}" cy="70" r="5" style="fill:var(--bad)"/></svg>`;
        const expl = op === '-' ? `طرح ${b} يعني جمع نظيره ${-b}: ` : '';
        el.querySelector('.lab-out').innerHTML = `${expl}${md(`$${a} ${op} ${b < 0 ? `(${b})` : b} = ${r}$`)} — ${step > 0 ? 'تحركنا يمينًا' : step < 0 ? 'تحركنا يسارًا' : 'لم نتحرك'} ${Math.abs(step)} خطوات.`;
      };
      on(el, 'input,select', 'input', draw); draw();
    }
  },

  // ---------------- الكسور ----------------
  fraction: {
    title: 'نموذج الكسور', unit: 'u2', desc: 'غيّر البسط والمقام لترى الكسر وتبسيطه وقيمته العشرية.',
    html: () => `<div class="lab-ctrl">
        <label>البسط: <b data-o="n">3</b><input type="range" min="0" max="24" value="3" data-k="n"></label>
        <label>المقام: <b data-o="d">4</b><input type="range" min="1" max="12" value="4" data-k="d"></label></div>
      <div class="fr-svg"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const n = +el.querySelector('[data-k=n]').value, d = +el.querySelector('[data-k=d]').value;
        el.querySelector('[data-o=n]').textContent = n; el.querySelector('[data-o=d]').textContent = d;
        const wholes = Math.max(1, Math.ceil(n / d));
        const w = 380 / Math.min(wholes, 3);
        let s = '';
        for (let k = 0; k < Math.min(wholes, 3); k++) for (let i = 0; i < d; i++) {
          const filled = k * d + i < n;
          s += `<rect x="${10 + k * w + i * ((w - 10) / d)}" y="20" width="${(w - 10) / d - 2}" height="44" rx="4" style="fill:${filled ? 'var(--green)' : 'var(--surface-2)'};stroke:var(--navy-3)"/>`;
        }
        el.querySelector('.fr-svg').innerHTML = `<svg viewBox="0 0 400 80" style="width:100%;max-width:520px" role="img" aria-label="نموذج الكسر">${s}</svg>${wholes > 3 ? '<p class="muted small">(يُعرض أول 3 وحدات فقط)</p>' : ''}`;
        const g = gcd(n, d);
        el.querySelector('.lab-out').innerHTML = md(`$\\frac{${n}}{${d}}${g > 1 && n ? ` = \\frac{${n / g}}{${d / g}}` : ''} \\approx ${r2(n / d)}$`) + (g > 1 && n ? `<br><span class="small muted">بسّطنا بقسمة البسط والمقام على ${g}</span>` : '');
      };
      on(el, 'input', 'input', draw); draw();
    }
  },

  // ---------------- التقريب ----------------
  rounding: {
    title: 'أداة التقريب', unit: 'u2', desc: 'اكتب عددًا عشريًا واختر المنزلة.',
    html: () => `<div class="lab-ctrl"><label>العدد<input class="input" dir="ltr" data-k="x" value="3.62685"></label>
      <label>التقريب لأقرب<select class="input" data-k="p"><option value="0">عدد صحيح</option><option value="1">جزء من عشرة</option><option value="2" selected>جزء من مئة</option><option value="3">جزء من ألف</option></select></label></div>
      <div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const s = el.querySelector('[data-k=x]').value.trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)), p = +el.querySelector('[data-k=p]').value;
        if (!/^-?\d+(\.\d+)?$/.test(s)) { el.querySelector('.lab-out').textContent = 'اكتب عددًا عشريًا صحيح الصيغة.'; return; }
        const [ip, dp = ''] = s.replace('-', '').split('.');
        const digits = dp.padEnd(p + 1, '0');
        const next = +digits[p];
        const neg = s.startsWith('-');
        const val = Math.abs(+s);
        const r = (Math.round((val + 1e-12) * 10 ** p) / 10 ** p).toFixed(p);
        const hl = `${ip}${p >= 0 ? '.' : ''}${digits.slice(0, p)}<mark style="background:var(--warn-bg);padding:0 2px">${digits[p]}</mark>${digits.slice(p + 1)}`;
        el.querySelector('.lab-out').innerHTML = `<div dir="ltr" style="font-size:1.4rem;text-align:center">${neg ? '-' : ''}${hl}</div>
          الرقم التالي للمنزلة هو <b>${next}</b> ${next >= 5 ? '≥ 5 ⇐ نضيف 1 للمنزلة' : '≤ 4 ⇐ تبقى المنزلة كما هي'}.<br>الناتج: <b dir="ltr">${neg ? '-' : ''}${r}</b>`;
      };
      on(el, 'input,select', 'input', draw); draw();
    }
  },

  // ---------------- ترتيب العمليات ----------------
  orderops: {
    title: 'خطوات ترتيب العمليات', unit: 'u2', desc: 'اختر تعبيرًا ونفّذ الخطوات واحدة تلو الأخرى.',
    html: () => `<div class="lab-ctrl"><label>التعبير<select class="input" data-k="e">
      <option value="0">3 + 2 × (4 − 1)²</option><option value="1">20 − 12 ÷ 4 × 2</option><option value="2">(5 + 3) × 2 − 4²</option><option value="3">6 + 3 − 1</option></select></label>
      <button type="button" class="btn btn-primary" data-act="next">الخطوة التالية</button><button type="button" class="btn" data-act="reset">من البداية</button></div>
      <ol class="steps lab-out" aria-live="polite"></ol>`,
    mount(el) {
      const S = [
        [['3 + 2 \\times (4 - 1)^2', ''], ['3 + 2 \\times 3^2', 'الأقواس أولًا: 4 − 1 = 3'], ['3 + 2 \\times 9', 'ثم الأسس: 3² = 9'], ['3 + 18', 'ثم الضرب: 2 × 9 = 18'], ['21', 'أخيرًا الجمع']],
        [['20 - 12 \\div 4 \\times 2', ''], ['20 - 3 \\times 2', 'القسمة والضرب من اليسار: 12 ÷ 4 = 3 أولًا'], ['20 - 6', 'ثم 3 × 2 = 6'], ['14', 'ثم الطرح']],
        [['(5 + 3) \\times 2 - 4^2', ''], ['8 \\times 2 - 4^2', 'الأقواس: 5 + 3 = 8'], ['8 \\times 2 - 16', 'الأسس: 4² = 16'], ['16 - 16', 'الضرب: 8 × 2 = 16'], ['0', 'الطرح']],
        [['6 + 3 - 1', ''], ['9 - 1', 'الجمع والطرح لهما نفس الأولوية: نبدأ من اليسار'], ['8', 'ثم الطرح']]
      ];
      let i = 0;
      const out = el.querySelector('.lab-out'), sel = el.querySelector('[data-k=e]');
      const draw = () => { const st = S[+sel.value]; out.innerHTML = st.slice(0, i + 1).map(([e, w]) => `<li>${tex(e)} ${w ? `<span class="muted small">— ${w}</span>` : ''}</li>`).join(''); el.querySelector('[data-act=next]').disabled = i >= st.length - 1; };
      sel.addEventListener('change', () => { i = 0; draw(); });
      el.querySelector('[data-act=next]').addEventListener('click', () => { i++; draw(); });
      el.querySelector('[data-act=reset]').addEventListener('click', () => { i = 0; draw(); });
      draw();
    }
  },

  // ---------------- البلاطات الجبرية (الجمع) ----------------
  tiles: {
    title: 'البلاطات الجبرية: جمع كثيرات الحدود', unit: 'u3', desc: 'غيّر معاملات كثيرتي الحدود لترى كيف تُجمع الحدود المتشابهة فقط.',
    html: () => `<div class="lab-ctrl">${['a2', 'a1', 'a0', 'b2', 'b1', 'b0'].map((k, i) => `<label>${i < 3 ? 'الأولى' : 'الثانية'}: معامل ${['x²', 'x', 'الثابت'][i % 3]}<input class="input" type="number" min="-6" max="6" data-k="${k}" value="${[2, -3, 4, 1, 5, -2][i]}"></label>`).join('')}</div>
      <div class="tl-out"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const tl = (c, cls) => Array.from({ length: Math.min(Math.abs(c), 8) }, () => `<span class="atile ${cls}${c < 0 ? ' neg' : ''}"></span>`).join('');
      const row = (p) => `<div class="tiles-row">${tl(p[0], 'x2')}${tl(p[1], 'x1')}${tl(p[2], 'u1')}</div>`;
      const draw = () => {
        const g = k => Math.max(-6, Math.min(6, Math.round(+el.querySelector(`[data-k=${k}]`).value || 0)));
        const A = [g('a2'), g('a1'), g('a0')], B = [g('b2'), g('b1'), g('b0')], S = A.map((x, i) => x + B[i]);
        el.querySelector('.tl-out').innerHTML = `<p class="small">${md(`$(${polyTex(A)})$`)}</p>${row(A)}<p class="small">${md(`$+\\ (${polyTex(B)})$`)}</p>${row(B)}<p class="small">الناتج بعد جمع المتشابهة (البلاطة الحمراء تلغي الزرقاء/الخضراء المماثلة):</p>${row(S)}
          <p class="legend"><span><i style="background:var(--navy-3)"></i>x²</span><span><i style="background:var(--green)"></i>x</span><span><i style="background:#C98A1B"></i>1</span><span><i style="background:var(--bad)"></i>سالب</span></p>`;
        el.querySelector('.lab-out').innerHTML = md(`$(${polyTex(A)}) + (${polyTex(B)}) = ${polyTex(S)}$`);
      };
      on(el, 'input', 'input', draw); draw();
    }
  },

  // ---------------- نموذج المساحة للضرب ----------------
  areamodel: {
    title: 'نموذج المساحة لضرب كثيرات الحدود', unit: 'u3', desc: 'اضرب (ax + b)(cx + d) وشاهد حاصل ضرب كل حد في كل حد.',
    html: () => `<div class="lab-ctrl">${[['a', 1], ['b', 2], ['c', 1], ['d', -3]].map(([k, v]) => `<label>${k}<input class="input" type="number" min="-9" max="9" data-k="${k}" value="${v}"></label>`).join('')}</div>
      <div class="am"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const g = k => Math.round(+el.querySelector(`[data-k=${k}]`).value || 0);
        const a = g('a'), b = g('b'), c = g('c'), d = g('d');
        const t = (k, e) => polyTex(e === 2 ? [k, 0, 0] : e === 1 ? [k, 0] : [k]);
        el.querySelector('.am').innerHTML = `<div class="tblwrap"><table class="tbl" dir="ltr" style="max-width:420px;margin:auto;text-align:center">
          <tr><th>×</th><th>${tex(t(c, 1))}</th><th>${tex(String(d))}</th></tr>
          <tr><th>${tex(t(a, 1))}</th><td style="background:var(--info-bg)">${tex(t(a * c, 2))}</td><td style="background:var(--green-soft)">${tex(t(a * d, 1))}</td></tr>
          <tr><th>${tex(String(b))}</th><td style="background:var(--green-soft)">${tex(t(b * c, 1))}</td><td style="background:var(--warn-bg)">${tex(String(b * d))}</td></tr></table></div>`;
        const R = polyMul([a, b], [c, d]);
        el.querySelector('.lab-out').innerHTML = md(`$(${polyTex([a, b])})(${polyTex([c, d])}) = ${t(a * c, 2)} ${a * d < 0 ? '' : '+'} ${t(a * d, 1)} ${b * c < 0 ? '' : '+'} ${t(b * c, 1)} ${b * d < 0 ? '' : '+'} ${b * d} = ${polyTex(R)}$`) + '<br><span class="small muted">الخانتان الخضراوان حدود متشابهة تُجمع معًا.</span>';
      };
      on(el, 'input', 'input', draw); draw();
    }
  },

  // ---------------- البحث عن عددين للتحليل ----------------
  factorfinder: {
    title: 'مكتشف التحليل', unit: 'u3', desc: 'لتحليل x² + bx + c: ابحث عن عددين ضربهما c ومجموعهما b.',
    html: () => `<div class="lab-ctrl"><label>b<input class="input" type="number" data-k="b" value="-1"></label><label>c<input class="input" type="number" data-k="c" value="-12"></label></div>
      <div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const b = Math.round(+el.querySelector('[data-k=b]').value || 0), c = Math.round(+el.querySelector('[data-k=c]').value || 0);
        const pairs = [];
        if (c === 0) pairs.push([0, b]);
        else for (let m = -Math.abs(c); m <= Math.abs(c); m++) if (m !== 0 && c % m === 0 && m <= c / m) pairs.push([m, c / m]);
        const hit = pairs.find(([m, n]) => m + n === b);
        el.querySelector('.lab-out').innerHTML = `<p>${md(`$x^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}$`)}</p>
          <div class="tblwrap"><table class="tbl" dir="ltr" style="max-width:360px;margin:auto"><tr><th>m</th><th>n</th><th>m × n</th><th>m + n</th></tr>
          ${pairs.slice(0, 24).map(([m, n]) => `<tr ${m + n === b ? 'style="background:var(--ok-bg);font-weight:700"' : ''}><td>${m}</td><td>${n}</td><td>${m * n}</td><td>${m + n}</td></tr>`).join('')}</table></div>
          <p>${hit ? md(`التحليل: $(x ${hit[0] < 0 ? '-' : '+'} ${Math.abs(hit[0])})(x ${hit[1] < 0 ? '-' : '+'} ${Math.abs(hit[1])})$`) : 'لا يوجد عددان صحيحان يحققان الشرطين؛ العبارة لا تتحلل بأعداد صحيحة.'}</p>`;
      };
      on(el, 'input', 'input', draw); draw();
    }
  },

  // ---------------- مستكشف المصفوفة ----------------
  matrixexplorer: {
    title: 'مستكشف المصفوفة والرتبة', unit: 'u4', desc: 'غيّر عدد الصفوف والأعمدة، واضغط على أي عنصر لمعرفة موقعه.',
    html: () => `<div class="lab-ctrl"><label>الصفوف m: <b data-o="m">3</b><input type="range" min="1" max="4" value="3" data-k="m"></label><label>الأعمدة n: <b data-o="n">2</b><input type="range" min="1" max="4" value="2" data-k="n"></label></div>
      <div class="mx" dir="ltr" style="text-align:center"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      let pick = null;
      const draw = () => {
        const m = +el.querySelector('[data-k=m]').value, n = +el.querySelector('[data-k=n]').value;
        el.querySelector('[data-o=m]').textContent = m; el.querySelector('[data-o=n]').textContent = n;
        el.querySelector('.mx').innerHTML = `<div style="display:inline-grid;grid-template-columns:repeat(${n},56px);gap:6px;padding:8px 14px;border-inline:3px solid var(--text);border-radius:6px">${Array.from({ length: m * n }, (_, k) => {
          const i = Math.floor(k / n) + 1, j = (k % n) + 1, onp = pick && pick[0] === i && pick[1] === j, row = pick && pick[0] === i, col = pick && pick[1] === j;
          return `<button type="button" class="btn btn-sm" data-ij="${i},${j}" style="${onp ? 'background:var(--green);color:#fff' : row || col ? 'background:var(--info-bg)' : ''}">${tex(`a_{${i}${j}}`)}</button>`;
        }).join('')}</div>`;
        const type = m === 1 && n === 1 ? 'مربعة (1×1)' : m === 1 ? 'صفية' : n === 1 ? 'عمودية' : m === n ? 'مربعة' : 'مستطيلة';
        el.querySelector('.lab-out').innerHTML = md(`الرتبة: $${m} \\times ${n}$ — عدد العناصر $${m * n}$ — النوع: ${type}`) + (pick ? `<br>${md(`العنصر $a_{${pick[0]}${pick[1]}}$ يقع في **الصف ${pick[0]}** و**العمود ${pick[1]}**.`)}` : '');
        on(el, '[data-ij]', 'click', e => { pick = e.currentTarget.dataset.ij.split(',').map(Number); draw(); });
      };
      on(el, 'input', 'input', () => { pick = null; draw(); }); draw();
    }
  },

  // ---------------- ضرب المصفوفات ----------------
  matmul: {
    title: 'حاسبة ضرب المصفوفات خطوة بخطوة', unit: 'u4', desc: 'عدّل عناصر المصفوفتين، واضغط على أي عنصر في الناتج لترى طريقة حسابه.',
    html: () => {
      const A = [[2, 3], [1, 4]], B = [[5, 6], [7, 8]];
      const grid = (M, nm) => `<div><b>${nm}</b><div style="display:grid;grid-template-columns:repeat(2,52px);gap:4px">${M.flat().map((v, k) => `<input class="input" style="text-align:center;padding:4px" dir="ltr" data-m="${nm}" data-ix="${k}" value="${v}">`).join('')}</div></div>`;
      return `<div class="row" dir="ltr" style="justify-content:center;gap:18px">${grid(A, 'A')}<div style="font-size:1.4rem">×</div>${grid(B, 'B')}</div><div class="mm-out lab-out" style="margin-top:10px"></div>`;
    },
    mount(el) {
      let sel = [0, 0];
      const draw = () => {
        const read = nm => { const v = [...el.querySelectorAll(`[data-m=${nm}]`)].map(x => num(x.value)); return [[v[0], v[1]], [v[2], v[3]]]; };
        const A = read('A'), B = read('B'), C = matMul(A, B);
        const [i, j] = sel;
        el.querySelector('.mm-out').innerHTML = `<div dir="ltr" style="text-align:center">${tex(`C = \\begin{bmatrix}${C.map((r, ri) => r.map((x, ci) => (ri === i && ci === j ? `\\colorbox{#cdeee0}{$${x}$}` : x)).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`)}</div>
          <div class="row" dir="ltr" style="justify-content:center;margin:6px 0">${[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => `<button type="button" class="btn btn-sm ${a === i && b === j ? 'btn-primary' : ''}" data-c="${a},${b}">${tex(`c_{${a + 1}${b + 1}}`)}</button>`).join('')}</div>
          <p>${md(`$c_{${i + 1}${j + 1}}$ = (الصف ${i + 1} من $A$) × (العمود ${j + 1} من $B$):`)}</p>
          ${tex(`(${A[i][0]})(${B[0][j]}) + (${A[i][1]})(${B[1][j]}) = ${A[i][0] * B[0][j]} + ${A[i][1] * B[1][j]} = ${C[i][j]}`, true)}`;
        on(el, '[data-c]', 'click', e => { sel = e.currentTarget.dataset.c.split(',').map(Number); draw(); });
      };
      on(el, '[data-m]', 'input', draw); draw();
    }
  },

  // ---------------- المحددات ----------------
  sarrus: {
    title: 'حاسبة المحددات (طريقة الأقطار)', unit: 'u4', desc: 'أدخل عناصر محدد 3×3 (أو 2×2) لترى حواصل الأقطار والناتج.',
    html: () => `<div class="lab-ctrl"><label>الحجم<select class="input" data-k="sz"><option value="3">3 × 3</option><option value="2">2 × 2</option></select></label></div>
      <div class="sg" dir="ltr" style="display:flex;justify-content:center"></div><div class="lab-out" style="margin-top:8px" aria-live="polite"></div>`,
    mount(el) {
      let vals = [4, -1, 3, -3, 2, 6, -2, 5, 1];
      const build = () => {
        const n = +el.querySelector('[data-k=sz]').value;
        if (n === 2 && vals.length !== 4) vals = [4, 5, 3, 6]; if (n === 3 && vals.length !== 9) vals = [4, -1, 3, -3, 2, 6, -2, 5, 1];
        el.querySelector('.sg').innerHTML = `<div style="display:grid;grid-template-columns:repeat(${n},52px);gap:4px;border-inline:3px solid var(--text);padding:6px 10px;border-radius:4px">${vals.map((v, k) => `<input class="input" style="text-align:center;padding:4px" data-ix="${k}" value="${v}">`).join('')}</div>`;
        on(el, '[data-ix]', 'input', e => { vals[+e.target.dataset.ix] = num(e.target.value); calc(); });
        calc();
      };
      const calc = () => {
        const n = +el.querySelector('[data-k=sz]').value;
        if (n === 2) {
          const [a, b, c, d] = vals;
          el.querySelector('.lab-out').innerHTML = tex(`(${a})(${d}) - (${b})(${c}) = ${a * d} - (${b * c}) = ${det2([[a, b], [c, d]])}`, true);
          return;
        }
        const M = [vals.slice(0, 3), vals.slice(3, 6), vals.slice(6, 9)];
        const [[a1, b1, c1], [a2, b2, c2], [a3, b3, c3]] = M;
        const p = [a1 * b2 * c3, b1 * c2 * a3, c1 * a2 * b3], q = [a3 * b2 * c1, b3 * c2 * a1, c3 * a2 * b1];
        const P = p.reduce((s, x) => s + x, 0), Q = q.reduce((s, x) => s + x, 0);
        el.querySelector('.lab-out').innerHTML = `<p><b>الأقطار الرئيسية</b> (من أعلى اليسار لأسفل):</p>${tex(`(${a1})(${b2})(${c3}) + (${b1})(${c2})(${a3}) + (${c1})(${a2})(${b3}) = ${p.join(' + ')} = ${P}`, true)}
          <p><b>الأقطار الأخرى</b> (من أسفل اليسار لأعلى):</p>${tex(`(${a3})(${b2})(${c1}) + (${b3})(${c2})(${a1}) + (${c3})(${a2})(${b1}) = ${q.join(' + ')} = ${Q}`, true)}
          ${tex(`|A| = ${P} - (${Q}) = ${det3(M)}`, true)}`;
      };
      el.querySelector('[data-k=sz]').addEventListener('change', build); build();
    }
  },

  // ---------------- كرايمر ----------------
  cramer: {
    title: 'حلّال الأنظمة بطريقة كرايمر', unit: 'u5', desc: 'أدخل معاملات النظام لترى المحددات ونوع الحل.',
    html: () => `<div dir="ltr" class="row" style="justify-content:center;gap:4px;flex-direction:column;align-items:center">
      ${[[4, 5, 3], [1, 1, 1]].map((r, i) => `<div class="row" style="gap:4px"><input class="input" style="width:60px;text-align:center" data-c="${i}0" value="${r[0]}"> x + <input class="input" style="width:60px;text-align:center" data-c="${i}1" value="${r[1]}"> y = <input class="input" style="width:60px;text-align:center" data-c="${i}2" value="${r[2]}"></div>`).join('')}</div>
      <div class="lab-out" style="margin-top:10px" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const g = k => num(el.querySelector(`[data-c="${k}"]`).value);
        const [a1, b1, c1, a2, b2, c2] = ['00', '01', '02', '10', '11', '12'].map(g);
        const D = a1 * b2 - b1 * a2, Dx = c1 * b2 - b1 * c2, Dy = a1 * c2 - c1 * a2;
        let res;
        if (D !== 0) res = md(`$D \\ne 0$ ⇐ حل وحيد: $x = \\frac{${Dx}}{${D}} = ${r2(Dx / D)}$ ، $y = \\frac{${Dy}}{${D}} = ${r2(Dy / D)}$`);
        else if (Dx !== 0 || Dy !== 0) res = md('$D = 0$ وأحد محددات المجاهيل لا يساوي الصفر ⇐ **النظام مستحيل الحل**.');
        else res = md('$D = D_x = D_y = 0$ ⇐ **عدد لا نهائي من الحلول**.');
        el.querySelector('.lab-out').innerHTML = `${tex(`D = \\begin{vmatrix} ${a1} & ${b1} \\\\ ${a2} & ${b2} \\end{vmatrix} = ${D} \\quad D_x = \\begin{vmatrix} ${c1} & ${b1} \\\\ ${c2} & ${b2} \\end{vmatrix} = ${Dx} \\quad D_y = \\begin{vmatrix} ${a1} & ${c1} \\\\ ${a2} & ${c2} \\end{vmatrix} = ${Dy}`, true)}<p>${res}</p>`;
      };
      on(el, '[data-c]', 'input', draw); draw();
    }
  },

  // ---------------- الميزان (المعادلة الخطية) ----------------
  balance: {
    title: 'ميزان المعادلة', unit: 'u5', desc: 'المعادلة ميزان: ما نفعله بطرف نفعله بالطرف الآخر. حل ax + b = c خطوة بخطوة.',
    html: () => `<div class="lab-ctrl">${[['a', 3], ['b', 2], ['c', 8]].map(([k, v]) => `<label>${k}<input class="input" type="number" data-k="${k}" value="${v}"></label>`).join('')}</div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const g = k => num(el.querySelector(`[data-k=${k}]`).value);
        const a = g('a'), b = g('b'), c = g('c');
        if (a === 0) { el.querySelector('.lab-out').textContent = 'معامل x لا يمكن أن يساوي صفرًا في معادلة الدرجة الأولى.'; return; }
        const x = (c - b) / a;
        el.querySelector('.lab-out').innerHTML = `<ol class="steps">
          <li>${tex(`${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${c}`)}</li>
          <li>${b < 0 ? 'نضيف' : 'نطرح'} ${Math.abs(b)} من الطرفين: ${tex(`${a}x = ${c} ${b < 0 ? '+' : '-'} ${Math.abs(b)} = ${c - b}`)}</li>
          <li>نقسم الطرفين على ${a}: ${tex(`x = \\frac{${c - b}}{${a}} = ${Number.isInteger(x) ? x : new Frac(c - b, a).tex()}`)}</li>
          <li>تحقق: ${tex(`${a}(${r2(x)}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${r2(a * x + b)}`)} ✓</li></ol>`;
      };
      on(el, 'input', 'input', draw); draw();
    }
  },

  // ---------------- القطع المكافئ ----------------
  parabola: {
    title: 'الرسم البياني والمميز', unit: 'u5', desc: 'حرّك المعاملات a, b, c وشاهد كيف يحدد المميز عدد نقاط تقاطع المنحنى مع محور x (عدد الحلول).',
    html: () => `<div class="lab-ctrl">${[['a', 1, -3, 3, 0.5], ['b', 5, -8, 8, 1], ['c', 6, -10, 10, 1]].map(([k, v, mn, mx, st]) => `<label>${k} = <b data-o="${k}">${v}</b><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" data-k="${k}"></label>`).join('')}</div>
      <div class="plot"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const g = k => +el.querySelector(`[data-k=${k}]`).value;
        let a = g('a'); const b = g('b'), c = g('c');
        ['a', 'b', 'c'].forEach(k => { el.querySelector(`[data-o=${k}]`).textContent = g(k); });
        const W = 400, H = 280, xmin = -10, xmax = 10, ymin = -12, ymax = 12;
        const X = x => ((x - xmin) / (xmax - xmin)) * W, Y = y => H - ((y - ymin) / (ymax - ymin)) * H;
        let path = '';
        for (let px = 0; px <= W; px += 2) { const x = xmin + (px / W) * (xmax - xmin), y = a * x * x + b * x + c; path += `${px ? 'L' : 'M'}${px},${Math.max(-50, Math.min(H + 50, Y(y))).toFixed(1)}`; }
        const D = b * b - 4 * a * c;
        const roots = a === 0 ? (b ? [-c / b] : []) : D > 0 ? [(-b + Math.sqrt(D)) / (2 * a), (-b - Math.sqrt(D)) / (2 * a)] : D === 0 ? [-b / (2 * a)] : [];
        const gl = Array.from({ length: 21 }, (_, i) => i - 10).map(v => `<line x1="${X(v)}" y1="0" x2="${X(v)}" y2="${H}"/>`).join('') + Array.from({ length: 25 }, (_, i) => i - 12).map(v => `<line x1="0" y1="${Y(v)}" x2="${W}" y2="${Y(v)}"/>`).join('');
        el.querySelector('.plot').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="منحنى الدالة التربيعية"><g class="grid">${gl}</g>
          <line class="axis" x1="0" y1="${Y(0)}" x2="${W}" y2="${Y(0)}"/><line class="axis" x1="${X(0)}" y1="0" x2="${X(0)}" y2="${H}"/>
          <text x="${W - 12}" y="${Y(0) - 6}">x</text><text x="${X(0) + 6}" y="12">y</text>
          <path class="curve" d="${path}"/>${roots.map(r => `<circle class="root" cx="${X(r)}" cy="${Y(0)}" r="5"/>`).join('')}</svg>`;
        el.querySelector('.lab-out').innerHTML = a === 0 ? md('عندما $a = 0$ تصبح المعادلة من الدرجة الأولى (خط مستقيم).') :
          md(`$y = ${polyTex([a, b, c].map(v => +v))}$ ، $\\Delta = (${b})^2 - 4(${a})(${c}) = ${r2(D)}$ ⇐ ${D > 0 ? 'حلان حقيقيان (يقطع المحور مرتين)' : D === 0 ? 'حل واحد (يمس المحور)' : 'لا توجد حلول حقيقية (لا يقطع المحور)'}${roots.length ? ` : $x = ${roots.map(r2).join(',\\ ')}$` : ''}`);
      };
      on(el, 'input', 'input', draw); draw();
    }
  },

  // ---------------- الأشكال المستوية ----------------
  shapes2d: {
    title: 'حاسبة الأشكال المستوية', unit: 'u6', desc: 'اختر الشكل وأدخل الأبعاد لترى القانون والتعويض والناتج.',
    html: () => `<div class="lab-ctrl"><label>الشكل<select class="input" data-k="s">
      ${[['square', 'مربع'], ['rect', 'مستطيل'], ['parallelogram', 'متوازي أضلاع'], ['rhombus', 'معين'], ['trapezoid', 'شبه منحرف'], ['triangle', 'مثلث'], ['circle', 'دائرة']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
      <label data-p="p1"><span>البعد 1</span><input class="input" type="number" min="0" step="any" data-k="p1" value="6"></label>
      <label data-p="p2"><span>البعد 2</span><input class="input" type="number" min="0" step="any" data-k="p2" value="4"></label>
      <label data-p="p3"><span>البعد 3</span><input class="input" type="number" min="0" step="any" data-k="p3" value="3"></label></div>
      <div class="figwrap s-fig"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const D = {
        square: [['طول الضلع x'], ([x]) => [`A = x^2 = ${x}^2 = ${r2(x * x)}`, `P = 4x = 4 \\times ${x} = ${r2(4 * x)}`], ([x]) => FIG.square(x)],
        rect: [['الطول L', 'العرض W'], ([l, w]) => [`A = L \\times W = ${l} \\times ${w} = ${r2(l * w)}`, `P = 2(L + W) = 2(${l} + ${w}) = ${r2(2 * (l + w))}`], ([l, w]) => FIG.rect(l, w)],
        parallelogram: [['القاعدة b', 'الارتفاع h', 'الضلع الآخر'], ([b, h, s]) => [`A = b \\times h = ${b} \\times ${h} = ${r2(b * h)}`, `P = 2(${b} + ${s}) = ${r2(2 * (b + s))}`], ([b, h]) => FIG.parallelogram(b, h)],
        rhombus: [['القطر d₁', 'القطر d₂', 'طول الضلع L'], ([p, q, l]) => [`A = \\frac{1}{2} d_1 d_2 = \\frac{1}{2} \\times ${p} \\times ${q} = ${r2(p * q / 2)}`, `P = 4L = ${r2(4 * l)}`], ([p, q]) => FIG.rhombus(p, q)],
        trapezoid: [['القاعدة b₁', 'القاعدة b₂', 'الارتفاع h'], ([p, q, h]) => [`m = \\frac{${p} + ${q}}{2} = ${r2((p + q) / 2)}`, `A = m \\times h = ${r2((p + q) / 2)} \\times ${h} = ${r2((p + q) * h / 2)}`], ([p, q, h]) => FIG.trapezoid(p, q, h)],
        triangle: [['القاعدة b', 'الارتفاع h'], ([b, h]) => [`A = \\frac{1}{2} b h = \\frac{1}{2} \\times ${b} \\times ${h} = ${r2(b * h / 2)}`], ([b, h]) => FIG.triangle(b, h)],
        circle: [['نصف القطر r'], ([r]) => [`A = \\pi r^2 = 3.14 \\times ${r}^2 = ${r2(3.14 * r * r)}`, `C = 2\\pi r = 2 \\times 3.14 \\times ${r} = ${r2(6.28 * r)}`], ([r]) => FIG.circle(r)]
      };
      const draw = () => {
        const s = el.querySelector('[data-k=s]').value, [labels, f, fig] = D[s];
        ['p1', 'p2', 'p3'].forEach((k, i) => { const L = el.querySelector(`[data-p=${k}]`); L.hidden = i >= labels.length; if (labels[i]) L.querySelector('span').textContent = labels[i]; });
        const v = ['p1', 'p2', 'p3'].map(k => Math.max(0, num(el.querySelector(`[data-k=${k}]`).value)));
        el.querySelector('.s-fig').innerHTML = fig(v);
        el.querySelector('.lab-out').innerHTML = f(v).map(x => tex(x, true)).join('');
      };
      on(el, 'input,select', 'input', draw); draw();
    }
  },

  // ---------------- الدائرة ----------------
  circlelab: {
    title: 'مختبر الدائرة', unit: 'u6', desc: 'حرّك نصف القطر ولاحظ: مضاعفة نصف القطر تضاعف المحيط لكنها تضاعف المساحة أربع مرات.',
    html: () => `<div class="lab-ctrl"><label>نصف القطر r = <b data-o="r">5</b><input type="range" min="1" max="20" value="5" data-k="r"></label></div><div class="figwrap c-fig"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const draw = () => {
        const r = +el.querySelector('[data-k=r]').value; el.querySelector('[data-o=r]').textContent = r;
        el.querySelector('.c-fig').innerHTML = FIG.circle(r);
        el.querySelector('.lab-out').innerHTML = tex(`d = 2r = ${2 * r}`, true) + tex(`C = 2\\pi r = 2 \\times 3.14 \\times ${r} = ${r2(6.28 * r)}`, true) + tex(`A = \\pi r^2 = 3.14 \\times ${r}^2 = ${r2(3.14 * r * r)}`, true);
      };
      on(el, 'input', 'input', draw); draw();
    }
  },

  // ---------------- المجسمات ----------------
  solids: {
    title: 'حاسبة المجسمات', unit: 'u6', desc: 'اختر المجسم وأدخل أبعاده لترى المساحة السطحية والحجم (π ≈ 3.14).',
    html: () => `<div class="lab-ctrl"><label>المجسم<select class="input" data-k="s">
      ${[['cube', 'مكعب'], ['cuboid', 'متوازي مستطيلات'], ['cylinder', 'أسطوانة'], ['cone', 'مخروط'], ['sphere', 'كرة'], ['ellipsoid', 'بيضاوي']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
      <label data-p="p1"><span>1</span><input class="input" type="number" min="0" step="any" data-k="p1" value="3"></label>
      <label data-p="p2"><span>2</span><input class="input" type="number" min="0" step="any" data-k="p2" value="4"></label>
      <label data-p="p3"><span>3</span><input class="input" type="number" min="0" step="any" data-k="p3" value="2"></label></div>
      <div class="figwrap s-fig"></div><div class="lab-out" aria-live="polite"></div>`,
    mount(el) {
      const P = 3.14;
      const D = {
        cube: [['الحرف l'], ([l]) => [`S.A = 6l^2 = 6 \\times ${l}^2 = ${r2(6 * l * l)}`, `V = l^3 = ${l}^3 = ${r2(l ** 3)}`], ([l]) => FIG.cube(l)],
        cuboid: [['الطول l', 'العرض w', 'الارتفاع h'], ([l, w, h]) => [`S.A = 2(lw + lh + wh) = ${r2(2 * (l * w + l * h + w * h))}`, `V = lwh = ${l} \\times ${w} \\times ${h} = ${r2(l * w * h)}`], ([l, w, h]) => FIG.cuboid(l, w, h)],
        cylinder: [['نصف القطر r', 'الارتفاع h'], ([r, h]) => [`S.A = 2\\pi r(h + r) = 2 \\times 3.14 \\times ${r}(${h} + ${r}) = ${r2(2 * P * r * (h + r))}`, `V = \\pi r^2 h = 3.14 \\times ${r}^2 \\times ${h} = ${r2(P * r * r * h)}`], ([r, h]) => FIG.cylinder(r, h)],
        cone: [['نصف القطر r', 'الارتفاع h'], ([r, h]) => { const l = Math.sqrt(r * r + h * h); return [`l = \\sqrt{r^2 + h^2} = \\sqrt{${r}^2 + ${h}^2} \\approx ${r2(l)}`, `S.A = \\pi r(l + r) \\approx ${r2(P * r * (l + r))}`, `V = \\frac{1}{3}\\pi r^2 h = ${r2(P * r * r * h / 3)}`]; }, ([r, h]) => FIG.cone(r, h, r2(Math.sqrt(r * r + h * h)))],
        sphere: [['نصف القطر r'], ([r]) => [`S.A = 4\\pi r^2 = ${r2(4 * P * r * r)}`, `V = \\frac{4}{3}\\pi r^3 = ${r2(4 / 3 * P * r ** 3)}`], ([r]) => FIG.sphere(r)],
        ellipsoid: [['a', 'b', 'c'], ([a, b, c]) => [`V = \\frac{4}{3}\\pi abc = ${r2(4 / 3 * P * a * b * c)}`, `S.A \\approx 4\\pi\\left(\\frac{(ab)^{1.6} + (ac)^{1.6} + (bc)^{1.6}}{3}\\right)^{0.625} \\approx ${r2(4 * P * (((a * b) ** 1.6 + (a * c) ** 1.6 + (b * c) ** 1.6) / 3) ** 0.625)}`], ([a, b, c]) => FIG.ellipsoid(a, b, c)]
      };
      const draw = () => {
        const s = el.querySelector('[data-k=s]').value, [labels, f, fig] = D[s];
        ['p1', 'p2', 'p3'].forEach((k, i) => { const L = el.querySelector(`[data-p=${k}]`); L.hidden = i >= labels.length; if (labels[i]) L.querySelector('span').textContent = labels[i]; });
        const v = ['p1', 'p2', 'p3'].map(k => Math.max(0, num(el.querySelector(`[data-k=${k}]`).value)));
        el.querySelector('.s-fig').innerHTML = fig(v);
        el.querySelector('.lab-out').innerHTML = f(v).map(x => tex(x, true)).join('');
      };
      on(el, 'input,select', 'input', draw); draw();
    }
  },

  // ---------------- جدول الضرب ----------------
  timestable: {
    title: 'جدول الضرب التفاعلي', unit: 'found', desc: 'اضغط على أي خانة لترى الصف والعمود وحقيقة الضرب.',
    html: () => `<div class="timesgrid" role="grid"></div><div class="lab-out" style="margin-top:8px" aria-live="polite">اضغط على خانة.</div>`,
    mount(el) {
      const g = el.querySelector('.timesgrid');
      let cells = '<div class="h">×</div>' + Array.from({ length: 12 }, (_, j) => `<div class="h">${j + 1}</div>`).join('');
      for (let i = 1; i <= 12; i++) { cells += `<div class="h">${i}</div>`; for (let j = 1; j <= 12; j++) cells += `<div data-i="${i}" data-j="${j}">${i * j}</div>`; }
      g.innerHTML = cells;
      g.addEventListener('click', e => {
        const c = e.target.closest('[data-i]'); if (!c) return;
        const i = +c.dataset.i, j = +c.dataset.j;
        g.querySelectorAll('[data-i]').forEach(d => { d.className = (+d.dataset.i === i || +d.dataset.j === j) ? 'hl' : ''; });
        c.className = 'on';
        el.querySelector('.lab-out').innerHTML = `${i} × ${j} = <b>${i * j}</b> ، وأيضًا ${j} × ${i} = ${i * j} (الإبدال) ، و ${i * j} ÷ ${i} = ${j}`;
      });
    }
  }
};

/** يركّب أداة داخل عنصر */
export function mountTool(el, kind, opts = {}) {
  const T = TOOLS[kind];
  if (!T) { el.innerHTML = ''; return; }
  el.innerHTML = T.html(opts);
  T.mount(el, opts);
}
