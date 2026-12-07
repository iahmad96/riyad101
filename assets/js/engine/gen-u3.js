// مولدات أسئلة الوحدة الثالثة: كثيرات الحدود
import { skill, polyAns, mcq, rint, rnz, pick, shuffle, polyTex, polyStr, polyMul, polyAdd, polyEval, linTex, paren, termTex, isAssess } from './gen-core.js';

const U = 'u3';
const gcdA = (...xs) => xs.reduce((a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; });

skill({
  id: 'poly-term', name: 'معامل ودرجة الحد الجبري', unit: U, lesson: 'u3-l1', found: ['f-alg'],
  gen(lv) {
    const c = rnz(-9, 9), m = rint(1, 5), n = lv === 1 ? 0 : rint(1, 4);
    const t = `${c < 0 ? '-' : ''}${Math.abs(c) === 1 ? '' : Math.abs(c)}x${m === 1 ? '' : `^{${m}}`}${n ? `y${n === 1 ? '' : `^{${n}}`}` : ''}`;
    return {
      prompt: `ما معامل الحد الجبري $${t}$ وما درجته؟`,
      ans: { type: 'fields', fields: [{ label: 'المعامل', kind: 'num', value: c }, { label: 'الدرجة', kind: 'num', value: m + n }] },
      hints: ['المعامل هو العدد الثابت المضروب في المتغيرات (مع إشارته).', 'الدرجة = مجموع أسس المتغيرات. المتغير بلا أس ظاهر أسه 1.'],
      solution: [`المعامل: $${c}$`, n ? `الدرجة: $${m} + ${n} = ${m + n}$` : `الدرجة: $${m}$`],
      why: 'نسيان الأس الضمني 1، أو نسيان إشارة المعامل.'
    };
  }
});

skill({
  id: 'poly-info', name: 'درجة كثيرة الحدود ومعاملها الرئيسي', unit: U, lesson: 'u3-l1',
  gen(lv) {
    const deg = rint(2, lv === 1 ? 3 : 5);
    const coeffs = Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? rnz(-7, 9) : rint(-9, 9)));
    // نكتبها بترتيب مبعثر لاختبار الفهم
    const terms = coeffs.map((c, i) => ({ c, e: deg - i })).filter(t => t.c !== 0);
    const shown = lv === 1 ? terms : shuffle(terms);
    const tx = shown.map((t, i) => termTex(t.c, 'x', t.e, i === 0)).join('');
    const constTerm = coeffs[deg];
    return {
      prompt: `لكثيرة الحدود $${tx}$ أوجد:`,
      ans: { type: 'fields', fields: [{ label: 'الدرجة', kind: 'num', value: deg }, { label: 'المعامل الرئيسي', kind: 'num', value: coeffs[0] }, { label: 'الحد الثابت', kind: 'num', value: constTerm }] },
      hints: ['رتّب الحدود تنازليًا حسب الأس.', 'المعامل الرئيسي هو معامل الحد ذي الأس الأكبر، وليس الحد الأول المكتوب.', 'الحد الثابت هو الحد الخالي من المتغير (صفر إن لم يوجد).'],
      solution: [`بالترتيب التنازلي: $${polyTex(coeffs)}$`, `الدرجة ${deg}، المعامل الرئيسي $${coeffs[0]}$، الحد الثابت $${constTerm}$`],
      why: 'اعتبار معامل الحد المكتوب أولًا هو المعامل الرئيسي.'
    };
  }
});

skill({
  id: 'poly-addsub', name: 'جمع وطرح كثيرات الحدود', unit: U, lesson: 'u3-l2', found: ['f-int', 'f-alg'],
  gen(lv) {
    const n = lv === 1 ? 2 : 3;
    const A = Array.from({ length: n }, (_, i) => (i === 0 ? rnz(-6, 6) : rint(-9, 9)));
    const B = Array.from({ length: n }, (_, i) => (i === 0 ? rnz(-6, 6) : rint(-9, 9)));
    const op = lv === 1 ? '+' : pick(['+', '-']);
    const R = polyAdd(A, B, op === '+' ? 1 : -1);
    return {
      prompt: `بسّط: $(${polyTex(A)}) ${op} (${polyTex(B)})$`,
      ans: polyAns(R),
      hints: [op === '-' ? 'وزّع إشارة السالب على **كل** حدود القوس الثاني.' : 'أزل الأقواس.', 'اجمع معاملات الحدود المتشابهة فقط (نفس المتغير ونفس الأس).'],
      solution: [
        op === '-' ? `نوزع السالب: $${polyTex(A)} ${polyTex(B.map(x => -x)).startsWith('-') ? '' : '+'} ${polyTex(B.map(x => -x))}$` : `$${polyTex(A)} + ${polyTex(B)}$`,
        `نجمع المتشابهة: $${polyTex(R)}$`
      ],
      why: 'توزيع السالب على الحد الأول فقط من القوس الثاني.'
    };
  }
});

skill({
  id: 'poly-scalar', name: 'ضرب كثيرة حدود في عدد', unit: U, lesson: 'u3-l3', found: ['f-int'],
  gen() {
    const k = rnz(-6, 6);
    const A = [rnz(-6, 6), rint(-9, 9), rnz(-9, 9)];
    const R = A.map(x => x * k);
    return {
      prompt: `بسّط: $${k}(${polyTex(A)})$`,
      ans: polyAns(R),
      hints: ['اضرب العدد في **كل** حد داخل القوس (خاصية التوزيع).', 'انتبه للإشارات.'],
      solution: [`$${A.map((c, i) => `(${k})(${c})${i < 2 ? (i === 0 ? 'x^2' : 'x') : ''}`).join(' + ')}$`, `$= ${polyTex(R)}$`],
      why: 'ضرب العدد في الحد الأول فقط.'
    };
  }
});

skill({
  id: 'poly-mul', name: 'ضرب كثيرات الحدود', unit: U, lesson: 'u3-l3', found: ['f-int', 'f-alg'],
  gen(lv) {
    let A, B;
    if (lv === 1) { A = [1, rnz(-9, 9)]; B = [1, rnz(-9, 9)]; }
    else if (lv === 2) { A = [rnz(-4, 5), rnz(-9, 9)]; B = [rnz(-4, 5), rnz(-9, 9)]; }
    else { A = [rnz(1, 3), 0, rnz(-6, 6)]; B = [rnz(-4, 5), rnz(-9, 9)]; }
    const R = polyMul(A, B);
    return {
      prompt: `أوجد ناتج الضرب في أبسط صورة: $(${polyTex(A)})(${polyTex(B)})$`,
      ans: polyAns(R),
      hints: ['وزّع كل حد في القوس الأول على جميع حدود القوس الثاني.', 'ثم اجمع الحدود المتشابهة.', 'تذكّر: $x^m \\cdot x^n = x^{m+n}$'],
      solution: [`نوزع: $${polyTex(A.map((c, i) => c))}$ على $(${polyTex(B)})$`, `$= ${polyTex(R)}$`],
      why: 'ضرب الحد الأول في الأول والأخير في الأخير فقط، مثل $(x+2)(x+3) = x^2 + 6$ ✗'
    };
  }
});

skill({
  id: 'poly-identities', name: 'المتطابقات الجبرية', unit: U, lesson: 'u3-l3',
  gen(lv) {
    const a0 = rint(1, 9);
    const kinds = lv === 3 && !isAssess() ? ['cube+', 'cube-'] : ['sq+', 'sq-', 'dos']; // التقييم: بدون مفكوك المكعب
    const k = pick(kinds);
    const a = isAssess() ? rint(1, 6) : a0; // التقييم: أعداد أصغر
    const map = {
      'sq+': [`(x + ${a})^2`, [1, 2 * a, a * a], '(x+y)^2 = x^2 + 2xy + y^2'],
      'sq-': [`(x - ${a})^2`, [1, -2 * a, a * a], '(x-y)^2 = x^2 - 2xy + y^2'],
      'dos': [`(x + ${a})(x - ${a})`, [1, 0, -a * a], '(x+y)(x-y) = x^2 - y^2'],
      'cube+': [`(x + ${a})^3`, [1, 3 * a, 3 * a * a, a ** 3], '(x+y)^3 = x^3 + 3x^2y + 3xy^2 + y^3'],
      'cube-': [`(x - ${a})^3`, [1, -3 * a, 3 * a * a, -(a ** 3)], '(x-y)^3 = x^3 - 3x^2y + 3xy^2 - y^3']
    };
    const [e, R, law] = map[k];
    return {
      prompt: `اكتب مفكوك: $${e}$`,
      ans: polyAns(R),
      hints: [`استخدم المتطابقة: $${law}$`],
      solution: [`بتطبيق $${law}$ مع $y = ${a}$:`, `$${e} = ${polyTex(R)}$`],
      why: k.startsWith('sq') ? 'نسيان الحد الأوسط: $(x+3)^2 = x^2 + 9$ ✗' : 'الخطأ في المعاملات 3 في مفكوك المكعب.'
    };
  }
});

skill({
  id: 'exp-rules', name: 'خصائص الأسس', unit: U, lesson: 'u3-l3', found: ['f-pow'],
  gen(lv) {
    // خاصية ضرب القوى ذات الأساس نفسه فقط: x^m · x^n = x^(m+n)
    const m = rint(2, 7), n = rint(2, 6);
    let e, v, show;
    if (lv === 1) {
      e = `x^{${m}} \\cdot x^{${n}}`; v = `x^${m + n}`; show = `x^{${m + n}}`;
    } else if (lv === 2) {
      const a = rint(2, 5), b = rint(2, 5);
      e = `${a}x^{${m}} \\cdot ${b}x^{${n}}`; v = `${a * b}x^${m + n}`; show = `${a * b}x^{${m + n}}`;
    } else {
      const k = rint(2, 4);
      e = `x^{${m}} \\cdot x^{${n}} \\cdot x^{${k}}`; v = `x^${m + n + k}`; show = `x^{${m + n + k}}`;
    }
    return {
      prompt: `بسّط: $${e}$`,
      ans: { type: 'expr', value: v, show, form: 'expanded', single: true },
      hints: [lv === 2 ? 'اضرب المعاملات معًا، ثم اجمع أسس $x$.' : 'عند ضرب أساسات متساوية نجمع الأسس: $x^m \\cdot x^n = x^{m+n}$'],
      solution: [`$${e} = ${show}$`],
      why: 'ضرب الأسس بدل جمعها: $x^2 \\cdot x^3 = x^6$ ✗ والصحيح $x^5$.'
    };
  }
});

skill({
  id: 'poly-eval', name: 'قيمة كثيرة حدود عند قيمة معينة', unit: U, lesson: 'u3-l4', found: ['f-order', 'f-int'],
  gen(lv) {
    const deg = lv === 1 ? 1 : lv === 2 ? 2 : 3;
    const C = Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? rnz(-5, 5) : isAssess() ? rint(-4, 5) : rint(-9, 9)));
    const x = lv === 1 ? rint(0, isAssess() ? 3 : 5) : isAssess() ? rnz(-2, 3) : rnz(-3, 4);
    const v = polyEval(C, x);
    const subst = C.map((c, i) => { const e = deg - i; if (c === 0) return ''; return `${i ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : ''}${Math.abs(c)}${e ? `(${x})${e > 1 ? `^${e}` : ''}` : ''}`; }).join('');
    return {
      prompt: `احسب قيمة $${polyTex(C)}$ عندما $x = ${x}$.`,
      ans: { type: 'num', value: v },
      hints: ['عوّض بالقيمة داخل أقواس مكان كل $x$.', 'احسب الأسس أولًا ثم الضرب ثم الجمع والطرح.'],
      solution: [`$${subst}$`, `$= ${v}$`],
      why: 'حساب $-3^2$ بدل $(-3)^2$ عند التعويض بعدد سالب.'
    };
  }
});

skill({
  id: 'poly-div', name: 'قسمة كثيرات الحدود', unit: U, lesson: 'u3-l4', levels: [2, 3],
  gen(lv) {
    const Q = [rnz(1, 5), rnz(-9, 9)];
    const Dv = lv === 2 ? [1, rnz(-6, 6)] : [rint(2, 3), rnz(-6, 6)];
    const P = polyMul(Q, Dv);
    return {
      prompt: `أوجد ناتج القسمة: $(${polyTex(P)}) \\div (${polyTex(Dv)})$`,
      ans: polyAns(Q),
      hints: [`اقسم الحد الأول: $\\frac{${termTex(P[0], 'x', 2, true)}}{${termTex(Dv[0], 'x', 1, true)}} = ${termTex(Q[0], 'x', 1, true)}$`, 'اضرب الناتج في المقسوم عليه واطرح، ثم كرر.'],
      solution: [`الحد الأول من الناتج: $${termTex(Q[0], 'x', 1, true)}$`, `نضرب ونطرح: يبقى $${polyTex([Q[1] * Dv[0], Q[1] * Dv[1]])}$`, `نقسم: $${Q[1]}$ ، والباقي صفر.`, `الناتج: $${polyTex(Q)}$`, `تحقق: $(${polyTex(Q)})(${polyTex(Dv)}) = ${polyTex(P)}$ ✓`]
    };
  }
});

// ---------- التحليل ----------
skill({
  id: 'fact-gcf', name: 'التحليل بالعامل المشترك الأكبر', unit: U, lesson: 'u3-l5', found: ['f-mult'],
  gen(lv) {
    const g = rint(2, 6), e1 = rint(1, 3), e2 = e1 + rint(1, 3);
    let a = rint(1, 6), b = rnz(-7, 7);
    while (gcdA(a, b) !== 1) b = rnz(-7, 7);
    const ge = lv === 1 ? 0 : e1;
    const gcfTex = `${g}${ge ? `x${ge > 1 ? `^{${ge}}` : ''}` : ''}`;
    const gcfStr = `${g}${ge ? `*x^${ge}` : ''}`;
    // الحدود: g*a*x^e1 + g*b*x^e2  (المستوى 1: أس الحد الأول صفر)
    const p1 = lv === 1 ? 0 : e1;
    const t1 = termTex(g * a, 'x', p1, true), t2 = termTex(g * b, 'x', e2, false);
    const inside = `${a}${p1 - ge ? `*x^${p1 - ge}` : ''}${b < 0 ? '-' : '+'}${Math.abs(b)}*x^${e2 - ge}`;
    const insideTex = `${termTex(a, 'x', p1 - ge, true)}${termTex(b, 'x', e2 - ge, false)}`;
    return {
      prompt: `حلّل باستخدام العامل المشترك الأكبر: $${t1}${t2}$`,
      ans: { type: 'fields', fields: [{ label: 'العامل المشترك الأكبر', kind: 'expr', value: gcfStr, show: gcfTex, ph: 'مثال: 2x^2' }, { label: 'ما داخل القوس', kind: 'expr', value: inside, show: insideTex, ph: 'مثال: 3+4x^2' }] },
      hints: ['العامل المشترك من الأعداد: القاسم المشترك الأكبر للمعاملات.', 'العامل المشترك من المتغيرات: المتغير بأصغر أس.', 'اقسم كل حد على العامل المشترك لتحصل على ما داخل القوس.'],
      solution: [`ق.م.أ للمعاملات ${g * a} و ${Math.abs(g * b)} هو ${g}${ge ? `، وأصغر أس للمتغير هو ${ge}` : ''}.`, `$${t1}${t2} = ${gcfTex}(${insideTex})$`],
      why: 'أخذ أكبر أس بدل أصغر أس للمتغير المشترك.'
    };
  }
});

skill({
  id: 'fact-dos', name: 'تحليل فرق مربعين', unit: U, lesson: 'u3-l5',
  gen(lv) {
    const a = rint(1, 12), k = lv === 3 ? rint(2, 5) : 1;
    const rev = lv >= 2 && Math.random() < 0.4;
    const P = rev ? `${a * a} - ${k === 1 ? '' : k * k}x^2` : `${k === 1 ? '' : k * k}x^2 - ${a * a}`;
    const val = rev ? `${a * a}-${k * k}*x^2` : `${k * k}*x^2-${a * a}`;
    const show = rev ? `(${a} - ${k === 1 ? '' : k}x)(${a} + ${k === 1 ? '' : k}x)` : `(${k === 1 ? '' : k}x - ${a})(${k === 1 ? '' : k}x + ${a})`;
    return {
      prompt: `حلّل: $${P}$`,
      ans: { type: 'expr', value: val, form: 'factored', factors: 2, show, ph: 'مثال: (x-4)(x+4)' },
      hints: ['القاعدة: $x^2 - y^2 = (x - y)(x + y)$', `$${a * a} = ${a}^2$${k > 1 ? ` و $${k * k}x^2 = (${k}x)^2$` : ''}`],
      solution: [`نكتب كل حد كمربع: $${rev ? `${a}^2 - (${k === 1 ? '' : k}x)^2` : `(${k === 1 ? '' : k}x)^2 - ${a}^2`}$`, `$= ${show}$`],
      why: 'كتابة $(x-a)^2$ بدل $(x-a)(x+a)$.'
    };
  }
});

skill({
  id: 'fact-tri', name: 'تحليل العبارة التربيعية', unit: U, lesson: 'u3-l5', found: ['f-int', 'f-mult'],
  gen(lv) {
    let m, n, p, q;
    if (lv <= 2) { m = 1; n = 1; p = rnz(-9, 9); q = rnz(-9, 9); if (lv === 1) { p = Math.abs(p); q = Math.abs(q); } }
    else if (isAssess()) { m = 1; n = 1; do { p = rnz(-12, 12); q = rnz(-12, 12); } while (p + q === 0); } // التقييم: معامل x² = 1 فقط
    else {
      m = rint(2, 3); n = rint(1, 3); p = rnz(-5, 5); q = rnz(-5, 5);
      while (gcdA(m, p) !== 1 || gcdA(n, q) !== 1) { p = rnz(-5, 5); q = rnz(-5, 5); }
    }
    const P = polyMul([m, p], [n, q]);
    const show = `(${linTex(m, p)})(${linTex(n, q)})`;
    return {
      prompt: `حلّل: $${polyTex(P)}$`,
      ans: { type: 'expr', value: polyStr(P), form: 'factored', factors: 2, show, ph: 'مثال: (x+2)(x+3)' },
      hints: m === 1
        ? [`ابحث عن عددين حاصل ضربهما $${P[2]}$ ومجموعهما $${P[1]}$.`, `إذا كان الحد الثابت ${P[2] > 0 ? 'موجبًا فللعددين نفس إشارة الحد الأوسط' : 'سالبًا فالعددان مختلفان في الإشارة'}.`]
        : [`ابحث عن $m, n, p, q$ بحيث $mn = ${P[0]}$ و $pq = ${P[2]}$ و $mq + np = ${P[1]}$.`, 'جرّب أزواج عوامل المعامل الرئيسي والحد الثابت.'],
      solution: m === 1
        ? [`العددان هما $${p}$ و $${q}$ لأن $${paren(p)} \\times ${paren(q)} = ${P[2]}$ و $${paren(p)} + ${paren(q)} = ${P[1]}$.`, `$${polyTex(P)} = ${show}$`]
        : [`نختار $m = ${m}, n = ${n}, p = ${p}, q = ${q}$`, `تحقق: $mq + np = ${m * q} + ${paren(n * p)} = ${P[1]}$ ✓`, `$${polyTex(P)} = ${show}$`],
      why: 'اختيار عددين مجموعهما صحيح لكن حاصل ضربهما خاطئ (أو العكس).'
    };
  }
});

skill({
  id: 'ratfrac', name: 'اختصار الكسور الجبرية', unit: U, lesson: 'u3-l6', levels: [2, 3],
  gen(lv) {
    let a = rnz(-6, 6), b = rnz(-6, 6), c = rnz(-6, 6);
    while (b === c || b === a || c === a) { b = rnz(-6, 6); c = rnz(-6, 6); }
    const num = lv === 2 ? [1, a] : polyMul([1, a], [1, b]);
    const den = polyMul([1, a], [1, c]);
    const correct = lv === 2 ? `\\frac{1}{${linTex(1, c)}}` : `\\frac{${linTex(1, b)}}{${linTex(1, c)}}`;
    const ds = lv === 2
      ? [`\\frac{1}{${linTex(1, a)}}`, `${linTex(1, c)}`, `\\frac{${linTex(1, a)}}{${linTex(1, c)}}`, `\\frac{1}{${linTex(1, -c)}}`]
      : [`\\frac{${linTex(1, a)}}{${linTex(1, c)}}`, `\\frac{${linTex(1, b)}}{${linTex(1, a)}}`, `\\frac{${linTex(1, -b)}}{${linTex(1, -c)}}`, `\\frac{${linTex(1, c)}}{${linTex(1, b)}}`];
    return {
      prompt: `اختصر: $\\dfrac{${polyTex(num)}}{${polyTex(den)}}$`,
      ans: mcq(correct, ds),
      hints: ['حلّل البسط والمقام أولًا.', 'احذف العامل المشترك بين البسط والمقام (عامل كامل، وليس حدًا).'],
      solution: [`$\\dfrac{${lv === 2 ? `(${linTex(1, a)})` : `(${linTex(1, a)})(${linTex(1, b)})`}}{(${linTex(1, a)})(${linTex(1, c)})}$`, `نحذف $(${linTex(1, a)})$: $${correct}$`],
      why: 'حذف حدود مفردة مثل $x$ من البسط والمقام بدل حذف العوامل.'
    };
  }
});
