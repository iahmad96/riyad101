// مولدات أسئلة الوحدة الخامسة: المعادلات
import { skill, mcq, rint, rnz, pick, Frac, polyTex, polyMul, matTex, detTex, det2, det3, paren, termTex } from './gen-core.js';

const U = 'u5';
function linEq(cs, vs, rhs) {
  let out = '', first = true;
  cs.forEach((c, i) => { if (c === 0) return; out += termTex(c, vs[i], 1, first); first = false; });
  return `${out || '0'} = ${rhs}`;
}
const lin2 = (a, b, c) => linEq([a, b], ['x', 'y'], c);
const lin3 = (a, b, c, d) => linEq([a, b, c], ['x', 'y', 'z'], d);

skill({
  id: 'eq-linear', name: 'حل معادلة من الدرجة الأولى', unit: U, lesson: 'u5-l1', found: ['f-int', 'f-alg'],
  gen(lv) {
    const x = rnz(-9, 9);
    if (lv === 1) {
      const a = rnz(-6, 9), b = rint(-12, 12), c = a * x + b;
      return {
        prompt: `حل المعادلة: $${termTex(a, 'x', 1, true)}${b ? termTex(b, 'x', 0) : ''} = ${c}$`,
        ans: { type: 'num', value: x, ph: 'قيمة x' },
        hints: ['اعزل الحد الذي فيه $x$ بنقل الثابت للطرف الآخر مع تغيير إشارته.', `ثم اقسم الطرفين على معامل $x$ وهو ${a}.`],
        solution: [`$${termTex(a, 'x', 1, true)} = ${c} - ${paren(b)} = ${c - b}$`, `$x = \\frac{${c - b}}{${a}} = ${x}$`, `تحقق: $${a}(${x}) + ${paren(b)} = ${c}$ ✓`],
        why: 'نقل الحد دون تغيير إشارته.'
      };
    }
    if (lv === 2) {
      let a = rnz(-6, 9), c = rnz(-6, 9); while (c === a) c = rnz(-6, 9);
      const b = rint(-12, 12), d = (a - c) * x + b;
      return {
        prompt: `حل المعادلة: $${termTex(a, 'x', 1, true)}${b ? termTex(b, 'x', 0) : ''} = ${termTex(c, 'x', 1, true)}${d ? termTex(d, 'x', 0) : ''}$`,
        ans: { type: 'num', value: x, ph: 'قيمة x' },
        hints: ['اجمع حدود $x$ في طرف والأعداد في الطرف الآخر.', `$${a}x - ${paren(c)}x = ${d} - ${paren(b)}$`],
        solution: [`$${termTex(a - c, 'x', 1, true)} = ${d - b}$`, `$x = \\frac{${d - b}}{${a - c}} = ${x}$`],
        why: 'نقل الحد دون تغيير إشارته.'
      };
    }
    // كسور: ax + b = x/k + c  (مثل مثال الحقيبة)
    const k = pick([2, 3, 4]), a = rint(1, 6);
    const X = k * rnz(-4, 5);
    const b = rint(-9, 9), c = a * X + b - X / k;
    return {
      prompt: `حل المعادلة: $${termTex(a, 'x', 1, true)}${b ? termTex(b, 'x', 0) : ''} = \\frac{x}{${k}}${c ? termTex(c, 'x', 0) : ''}$`,
      ans: { type: 'num', value: X, ph: 'قيمة x' },
      hints: [`اضرب طرفي المعادلة في ${k} للتخلص من الكسر.`, 'ثم اجمع حدود $x$ في طرف.'],
      solution: [`بالضرب في ${k}: $${a * k}x ${b * k < 0 ? '-' : '+'} ${Math.abs(b * k)} = x ${c * k < 0 ? '-' : '+'} ${Math.abs(c * k)}$`, `$${a * k - 1}x = ${c * k - b * k}$`, `$x = ${X}$`],
      why: 'ضرب طرف واحد فقط في المقام.'
    };
  }
});

skill({
  id: 'eq-quad', name: 'حل معادلة من الدرجة الثانية', unit: U, lesson: 'u5-l2', found: ['f-pow', 'f-int'],
  gen(lv) {
    const r1 = rnz(-9, 9), r2 = lv === 1 ? -r1 : rnz(-9, 9);
    const a = lv === 3 ? pick([1, 2, 3]) : 1;
    const P = polyMul([a, -a * r1], [1, -r2]);
    const roots = [...new Set([r1, r2])];
    const D = P[1] ** 2 - 4 * P[0] * P[2];
    // المستوى 2: أحيانًا تُكتب بصورة غير قياسية كما في الحقيبة
    let shown = `${polyTex(P)} = 0`;
    if (lv === 2 && P[2] !== 0 && Math.random() < 0.5) shown = `${polyTex([P[0], P[1], 0])} = ${-P[2]}`;
    return {
      prompt: `حل المعادلة في $\\mathbb{R}$: $${shown}$`,
      ans: { type: 'roots', value: roots },
      hints: ['اكتب المعادلة على الصورة القياسية $ax^2 + bx + c = 0$.', `احسب المميز: $\\Delta = b^2 - 4ac$`, 'ثم استخدم القانون العام: $x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$ (أو التحليل إن أمكن).'],
      solution: [
        `الصورة القياسية: $${polyTex(P)} = 0$ ، حيث $a = ${P[0]},\\ b = ${P[1]},\\ c = ${P[2]}$`,
        `$\\Delta = (${P[1]})^2 - 4(${P[0]})(${P[2]}) = ${D}$`,
        D === 0 ? `$\\Delta = 0$ إذن يوجد حل واحد: $x = \\frac{${-P[1]}}{${2 * P[0]}} = ${r1}$` : `$x = \\frac{${-P[1]} \\pm \\sqrt{${D}}}{${2 * P[0]}} = \\frac{${-P[1]} \\pm ${Math.sqrt(D)}}{${2 * P[0]}}$`,
        `الحلول: $${roots.join(',\\ ')}$`
      ],
      why: 'نسيان أن $\\sqrt{\\Delta}$ يعطي حلين ($\\pm$)، أو الخطأ في إشارة $-b$.'
    };
  }
});

skill({
  id: 'eq-disc', name: 'المميز وعدد الحلول', unit: U, lesson: 'u5-l2', levels: [1, 2],
  gen(lv) {
    const a = rnz(-3, 4), b = rint(-8, 8);
    const kind = pick(['pos', 'zero', 'neg']);
    let c;
    if (kind === 'zero' && b % 2 === 0 && (b * b) % (4 * a) === 0) c = (b * b) / (4 * a);
    else if (kind === 'neg') c = Math.floor((b * b) / (4 * a)) + (a > 0 ? rint(1, 5) : -rint(1, 5));
    else c = Math.floor((b * b) / (4 * a)) - (a > 0 ? rint(1, 6) : -rint(1, 6));
    const D = b * b - 4 * a * c;
    if (lv === 1) {
      return {
        prompt: `احسب مميز المعادلة: $${polyTex([a, b, c])} = 0$`,
        ans: { type: 'num', value: D, ph: 'قيمة Δ' },
        hints: ['$\\Delta = b^2 - 4ac$', `هنا $a = ${a},\\ b = ${b},\\ c = ${c}$`],
        solution: [`$\\Delta = (${b})^2 - 4(${a})(${c}) = ${b * b} - ${paren(4 * a * c)} = ${D}$`],
        why: 'حساب $-b^2$ بدل $(b)^2$ عندما يكون $b$ سالبًا.'
      };
    }
    const lab = D > 0 ? 'حلان حقيقيان مختلفان' : D === 0 ? 'حل حقيقي واحد' : 'لا توجد حلول حقيقية';
    return {
      prompt: `كم عدد الحلول الحقيقية للمعادلة: $${polyTex([a, b, c])} = 0$ ؟`,
      ans: mcq('t:' + lab, ['t:حلان حقيقيان مختلفان', 't:حل حقيقي واحد', 't:لا توجد حلول حقيقية', 't:عدد لا نهائي من الحلول']),
      hints: ['احسب $\\Delta = b^2 - 4ac$.', '$\\Delta > 0$: حلان، $\\Delta = 0$: حل واحد، $\\Delta < 0$: لا حلول حقيقية.'],
      solution: [`$\\Delta = (${b})^2 - 4(${a})(${c}) = ${D}$`, `إذن: ${lab}.`]
    };
  }
});

function sys2(lv) {
  const x = rnz(-6, 6), y = rnz(-6, 6);
  let M; do { M = [[rnz(-5, 6), rnz(-5, 6)], [rnz(-5, 6), rnz(-5, 6)]]; } while (det2(M) === 0 || (lv === 1 && Math.abs(det2(M)) > 12));
  const C = [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];
  return { x, y, M, C, D: det2(M) };
}
const sysTex = (M, C) => `\\begin{cases} ${lin2(M[0][0], M[0][1], C[0])} \\\\ ${lin2(M[1][0], M[1][1], C[1])} \\end{cases}`;

skill({
  id: 'sys-matrix', name: 'حل نظام معادلتين بالمصفوفات', unit: U, lesson: 'u5-l3', found: ['f-frac', 'f-int'],
  levels: [2, 3],
  gen() {
    const { x, y, M, C, D } = sys2(2);
    const [[a, b], [c, d]] = M;
    return {
      prompt: `حل النظام باستخدام النظير الضربي للمصفوفة: $${sysTex(M, C)}$`,
      ans: { type: 'fields', fields: [{ label: 'x', kind: 'num', value: x }, { label: 'y', kind: 'num', value: y }] },
      hints: [`المعادلة المصفوفية: $${matTex(M)}\\begin{bmatrix}x\\\\y\\end{bmatrix} = ${matTex([[C[0]], [C[1]]])}$`, `$|A| = ${D}$`, `$A^{-1} = \\frac{1}{${D}}${matTex([[d, -b], [-c, a]])}$ ثم $X = A^{-1}C$`],
      solution: [
        `$|A| = (${a})(${d}) - (${b})(${c}) = ${D}$`,
        `$A^{-1} = \\frac{1}{${D}}${matTex([[d, -b], [-c, a]])}$`,
        `$X = \\frac{1}{${D}}${matTex([[`(${d})(${C[0]}) + (${-b})(${C[1]})`], [`(${-c})(${C[0]}) + (${a})(${C[1]})`]])} = \\frac{1}{${D}}${matTex([[d * C[0] - b * C[1]], [-c * C[0] + a * C[1]]])}$`,
        `$x = ${x},\\ y = ${y}$`
      ],
      why: 'ضرب $C \\cdot A^{-1}$ بدل $A^{-1} \\cdot C$ (الترتيب مهم في ضرب المصفوفات).'
    };
  }
});

skill({
  id: 'cramer2', name: 'طريقة كرايمر لنظام معادلتين', unit: U, lesson: 'u5-l4', found: ['f-int'],
  gen(lv) {
    if (lv === 3) {
      // تصنيف النظام: وحيد / مستحيل / لا نهائي
      const a = rnz(-4, 5), b = rnz(-4, 5), k = rnz(-3, 3), c = rint(-9, 9);
      const kind = pick(['none', 'inf', 'one']);
      let M, C;
      if (kind === 'one') { const s = sys2(1); M = s.M; C = s.C; }
      else { M = [[a, b], [k * a, k * b]]; C = [c, kind === 'inf' ? k * c : k * c + rnz(-4, 4)]; }
      const lab = { one: 'حل وحيد', none: 'لا يوجد حل (نظام مستحيل)', inf: 'عدد لا نهائي من الحلول' }[kind];
      const Dx = C[0] * M[1][1] - M[0][1] * C[1], Dy = M[0][0] * C[1] - C[0] * M[1][0];
      return {
        prompt: `حدد نوع حل النظام: $${sysTex(M, C)}$`,
        ans: mcq('t:' + lab, ['t:حل وحيد', 't:لا يوجد حل (نظام مستحيل)', 't:عدد لا نهائي من الحلول']),
        hints: ['احسب $D$ أولًا: إذا كان $D \\ne 0$ فللنظام حل وحيد.', 'إذا كان $D = 0$ احسب $D_x$ و $D_y$.'],
        solution: [`$D = ${det2(M)}$ ، $D_x = ${Dx}$ ، $D_y = ${Dy}$`, `إذن: ${lab}.`]
      };
    }
    const { x, y, M, C, D } = sys2(lv);
    const Dx = C[0] * M[1][1] - M[0][1] * C[1], Dy = M[0][0] * C[1] - C[0] * M[1][0];
    const fields = lv === 1
      ? [{ label: 'D', kind: 'num', value: D }, { label: 'D_x', kind: 'num', value: Dx }, { label: 'D_y', kind: 'num', value: Dy }]
      : [{ label: 'x', kind: 'num', value: x }, { label: 'y', kind: 'num', value: y }];
    return {
      prompt: lv === 1 ? `للنظام $${sysTex(M, C)}$ احسب المحددات $D$ و $D_x$ و $D_y$.` : `حل النظام بطريقة كرايمر: $${sysTex(M, C)}$`,
      ans: { type: 'fields', fields },
      hints: ['$D$: محدد المعاملات.', '$D_x$: استبدل عمود معاملات $x$ بعمود الثوابت. $D_y$: استبدل عمود $y$.', '$x = \\frac{D_x}{D}$ و $y = \\frac{D_y}{D}$'],
      solution: [
        `$D = ${detTex(M)} = ${D}$`,
        `$D_x = ${detTex([[C[0], M[0][1]], [C[1], M[1][1]]])} = ${Dx}$`,
        `$D_y = ${detTex([[M[0][0], C[0]], [M[1][0], C[1]]])} = ${Dy}$`,
        `$x = \\frac{${Dx}}{${D}} = ${x}$ ، $y = \\frac{${Dy}}{${D}} = ${y}$`
      ],
      why: 'استبدال عمود خاطئ بعمود الثوابت.'
    };
  }
});

skill({
  id: 'cramer3', name: 'كرايمر لنظام ثلاث معادلات', unit: U, lesson: 'u5-l5', found: ['f-int'], levels: [2, 3],
  gen(lv) {
    const X = [rnz(-4, 4), rnz(-4, 4), rnz(-4, 4)];
    let M; do { M = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => rint(-3, 4))); } while (det3(M) === 0 || Math.abs(det3(M)) > 40);
    const C = M.map(r => r[0] * X[0] + r[1] * X[1] + r[2] * X[2]);
    const D = det3(M);
    const rep = k => M.map((r, i) => r.map((v, j) => (j === k ? C[i] : v)));
    const [Dx, Dy, Dz] = [0, 1, 2].map(k => det3(rep(k)));
    const sys = `\\begin{cases} ${M.map((r, i) => lin3(r[0], r[1], r[2], C[i])).join(' \\\\ ')} \\end{cases}`;
    const fields = lv === 2
      ? [{ label: 'D', kind: 'num', value: D }, { label: 'D_x', kind: 'num', value: Dx }]
      : [{ label: 'x', kind: 'num', value: X[0] }, { label: 'y', kind: 'num', value: X[1] }, { label: 'z', kind: 'num', value: X[2] }];
    return {
      prompt: lv === 2 ? `للنظام $${sys}$ احسب $D$ و $D_x$.` : `حل النظام بطريقة كرايمر: $${sys}$`,
      ans: { type: 'fields', fields },
      hints: ['$D$ هو محدد معاملات المجاهيل (3×3) ويحسب بطريقة الأقطار.', 'لحساب $D_x$ استبدل العمود الأول بعمود الثوابت.', '$x = \\frac{D_x}{D}$ ، $y = \\frac{D_y}{D}$ ، $z = \\frac{D_z}{D}$'],
      solution: [`$D = ${detTex(M)} = ${D}$`, `$D_x = ${detTex(rep(0))} = ${Dx}$`, `$D_y = ${Dy}$ ، $D_z = ${Dz}$`, `$x = \\frac{${Dx}}{${D}} = ${X[0]}$ ، $y = \\frac{${Dy}}{${D}} = ${X[1]}$ ، $z = \\frac{${Dz}}{${D}} = ${X[2]}$`],
      why: 'الخطأ في إشارات الأقطار الثانية عند حساب محدد 3×3.'
    };
  }
});
