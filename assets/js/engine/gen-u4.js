// مولدات أسئلة الوحدة الرابعة: المصفوفات والمحددات
import { skill, mcq, rint, rnz, pick, shuffle, Frac, matTex, detTex, randMat, det2, det3, matMul, paren, isAssess } from './gen-core.js';

const U = 'u4';

skill({
  id: 'mat-order', name: 'رتبة المصفوفة وعناصرها', unit: U, lesson: 'u4-l1',
  gen(lv) {
    const r = rint(1, 4), c = rint(1, 4);
    const M = randMat(r, c, -9, 9);
    if (lv === 1) {
      return {
        prompt: `ما رتبة المصفوفة $A = ${matTex(M)}$ ؟`,
        ans: { type: 'fields', fields: [{ label: 'عدد الصفوف m', kind: 'num', value: r }, { label: 'عدد الأعمدة n', kind: 'num', value: c }] },
        hints: ['الصفوف أفقية والأعمدة رأسية.', 'الرتبة تُكتب $m \\times n$ (الصفوف أولًا).'],
        solution: [`عدد الصفوف ${r} وعدد الأعمدة ${c}.`, `الرتبة: $${r} \\times ${c}$`],
        why: 'كتابة الأعمدة قبل الصفوف.'
      };
    }
    const i = rint(1, r), j = rint(1, c);
    return {
      prompt: `في المصفوفة $A = ${matTex(M)}$ ، ما قيمة العنصر $a_{${i}${j}}$ ؟`,
      ans: { type: 'num', value: M[i - 1][j - 1] },
      hints: [`$a_{ij}$: الرقم الأول ($i$) للصف، والثاني ($j$) للعمود.`, `اذهب إلى الصف ${i} ثم العمود ${j}.`],
      solution: [`الصف ${i}: $[${M[i - 1].join(',\\ ')}]$`, `العنصر في العمود ${j}: $${M[i - 1][j - 1]}$`],
      why: 'عكس ترتيب الصف والعمود.'
    };
  }
});

skill({
  id: 'mat-types', name: 'أنواع المصفوفات', unit: U, lesson: 'u4-l1', levels: [1, 2],
  gen() {
    const n = rint(2, 3);
    const kinds = {
      'صفية': () => randMat(1, rint(2, 4), -9, 9),
      'عمودية': () => randMat(rint(2, 4), 1, -9, 9),
      'صفرية': () => randMat(rint(2, 3), rint(2, 3), 0, 0),
      'الوحدة': () => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))),
      'قطرية': () => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? rint(2, 9) : 0))),
      'مربعة (عامة)': () => randMat(n, n, -9, 9).map((r, i) => r.map((x, j) => (i !== j && x === 0 ? 3 : x)))
    };
    const k = pick(Object.keys(kinds));
    const all = Object.keys(kinds);
    return {
      prompt: `ما نوع المصفوفة: $${matTex(kinds[k]())}$`,
      ans: mcq('t:' + k, shuffle(all.filter(x => x !== k)).map(x => 't:' + x)),
      hints: ['انظر إلى عدد الصفوف والأعمدة أولًا.', 'ثم انظر إلى العناصر خارج القطر الرئيسي وعلى القطر.'],
      solution: [`المصفوفة ${k}.`],
      why: 'الخلط بين المصفوفة القطرية ومصفوفة الوحدة (الوحدة قطرية وعناصر قطرها = 1).'
    };
  }
});

skill({
  id: 'mat-addsub', name: 'جمع وطرح المصفوفات', unit: U, lesson: 'u4-l2', found: ['f-int'],
  gen(lv) {
    const r = lv === 1 ? 2 : rint(2, 3), c = lv === 1 ? 2 : rint(2, 3);
    const A = randMat(r, c, -9, 9), B = randMat(r, c, -9, 9);
    const op = lv === 1 ? '+' : pick(['+', '-']);
    const R = A.map((row, i) => row.map((x, j) => (op === '+' ? x + B[i][j] : x - B[i][j])));
    return {
      prompt: `إذا كانت $A = ${matTex(A)}$ و $B = ${matTex(B)}$ فأوجد $A ${op} B$.`,
      ans: { type: 'matrix', value: R },
      hints: ['المصفوفتان من نفس الرتبة، فنجمع/نطرح العناصر المتناظرة.', op === '-' ? 'انتبه: طرح عدد سالب يصبح جمعًا.' : 'كل عنصر مع العنصر الذي في نفس موقعه.'],
      solution: [`نحسب كل عنصر: مثلًا $a_{11} ${op} b_{11} = ${A[0][0]} ${op} ${paren(B[0][0])} = ${R[0][0]}$`, `$A ${op} B = ${matTex(R)}$`]
    };
  }
});

skill({
  id: 'mat-scalar', name: 'ضرب المصفوفة في عدد', unit: U, lesson: 'u4-l2', found: ['f-int', 'f-mult'],
  gen(lv) {
    const k = lv === 3 ? pick([2, 3, 4]) : rnz(-5, 5);
    const A = lv === 3 ? randMat(2, 2, -6, 6).map(r => r.map(x => x * k)) : randMat(2, rint(2, 3), -6, 9);
    const div = lv === 3;
    const R = A.map(r => r.map(x => (div ? x / k : x * k)));
    return {
      prompt: div ? `إذا كانت $A = ${matTex(A)}$ فأوجد $\\frac{A}{${k}}$.` : `إذا كانت $A = ${matTex(A)}$ فأوجد $${k}A$.`,
      ans: { type: 'matrix', value: R },
      hints: [div ? `اقسم **كل** عنصر على ${k}.` : `اضرب **كل** عنصر في ${k}.`],
      solution: [`$${div ? `\\frac{A}{${k}}` : `${k}A`} = ${matTex(R)}$`]
    };
  }
});

skill({
  id: 'mat-equal', name: 'تساوي المصفوفات', unit: U, lesson: 'u4-l2', levels: [1, 2],
  gen(lv) {
    const A = randMat(2, 2, -9, 9), i = rint(0, 1), j = rint(0, 1);
    const B = A.map(r => [...r]);
    const k = rint(1, 5);
    const xval = lv === 1 ? A[i][j] : (A[i][j] - k) / 2;
    B[i][j] = lv === 1 ? 'x' : `2x + ${k}`;
    if (lv === 2 && !Number.isInteger(xval)) A[i][j] += 1;
    const v = lv === 1 ? A[i][j] : (A[i][j] - k) / 2;
    return {
      prompt: `أوجد قيمة $x$ التي تجعل $${matTex(A)} = ${matTex(B)}$`,
      ans: { type: 'num', value: v },
      hints: ['المصفوفتان متساويتان إذا كانتا من نفس الرتبة وعناصرهما المتناظرة متساوية.', `ساوِ العنصر المجهول بالعنصر المقابل له: ${A[i][j]}.`],
      solution: lv === 1 ? [`$x = ${v}$`] : [`$2x + ${k} = ${A[i][j]}$`, `$2x = ${A[i][j] - k}$`, `$x = ${v}$`]
    };
  }
});

skill({
  id: 'mat-mul', name: 'ضرب المصفوفات', unit: U, lesson: 'u4-l3', found: ['f-int', 'f-mult'],
  gen(lv) {
    if (lv === 1) {
      const a = randMat(1, 2, -6, 9), b = randMat(2, 1, -6, 9);
      const v = a[0][0] * b[0][0] + a[0][1] * b[1][0];
      return {
        prompt: `احسب: $${matTex(a)}${matTex(b)}$`,
        ans: { type: 'num', value: v, show: `[${v}]` },
        hints: ['ضرب صف في عمود: اضرب العناصر المتناظرة ثم اجمع.'],
        solution: [`$[${a[0][0]} \\times ${paren(b[0][0])} + ${paren(a[0][1])} \\times ${paren(b[1][0])}] = [${v}]$`]
      };
    }
    const A = randMat(2, 2, -5, 6), B = randMat(2, lv === 2 || isAssess() ? 2 : 3, -5, 6); // التقييم: لا يتجاوز 2×2
    const R = matMul(A, B);
    return {
      prompt: `إذا كانت $A = ${matTex(A)}$ و $B = ${matTex(B)}$ فأوجد $A \\cdot B$.`,
      ans: { type: 'matrix', value: R },
      hints: ['العنصر $c_{ij}$ = (الصف $i$ من $A$) × (العمود $j$ من $B$).', `الرتبة: $(2 \\times 2)(2 \\times ${B[0].length}) = 2 \\times ${B[0].length}$`, `مثال: $c_{11} = ${A[0][0]} \\times ${paren(B[0][0])} + ${paren(A[0][1])} \\times ${paren(B[1][0])}$`],
      solution: [
        `$c_{11} = ${A[0][0]} \\times ${paren(B[0][0])} + ${paren(A[0][1])} \\times ${paren(B[1][0])} = ${R[0][0]}$`,
        `$c_{12} = ${A[0][0]} \\times ${paren(B[0][1])} + ${paren(A[0][1])} \\times ${paren(B[1][1])} = ${R[0][1]}$`,
        `$c_{21} = ${A[1][0]} \\times ${paren(B[0][0])} + ${paren(A[1][1])} \\times ${paren(B[1][0])} = ${R[1][0]}$`,
        `$A \\cdot B = ${matTex(R)}$`
      ],
      why: 'ضرب العناصر المتناظرة مباشرة كما في الجمع.'
    };
  }
});

skill({
  id: 'mat-mulorder', name: 'إمكانية الضرب ورتبة الناتج', unit: U, lesson: 'u4-l3', levels: [1, 2],
  gen() {
    const m = rint(1, 5), n = rint(1, 5), p = rint(1, 5);
    const ok = Math.random() < 0.7;
    const n2 = ok ? n : (n % 5) + 1;
    const correct = ok ? `${m} \\times ${p}` : 't:لا يمكن إجراء الضرب';
    return {
      prompt: `ما رتبة ناتج الضرب $A_{${m} \\times ${n}} \\cdot B_{${n2} \\times ${p}}$ ؟`,
      ans: mcq(correct, [ok ? 't:لا يمكن إجراء الضرب' : `${m} \\times ${p}`, `${n} \\times ${n2}`, `${p} \\times ${m}`, `${m} \\times ${n}`, `${n2} \\times ${p}`]),
      hints: ['شرط الضرب: عدد أعمدة الأولى = عدد صفوف الثانية (العددان الداخليان).', 'رتبة الناتج = العددان الخارجيان.'],
      solution: ok ? [`العددان الداخليان متساويان (${n} = ${n2}).`, `الرتبة: $${m} \\times ${p}$`] : [`العددان الداخليان غير متساويين (${n} ≠ ${n2})، إذن لا يمكن الضرب.`]
    };
  }
});

skill({
  id: 'det2', name: 'حساب محدد 2×2', unit: U, lesson: 'u4-l4', found: ['f-int'],
  gen(lv) {
    const M = randMat(2, 2, lv === 1 ? 0 : -9, 9);
    const v = det2(M);
    return {
      prompt: `احسب قيمة المحدد: $${detTex(M)}$`,
      ans: { type: 'num', value: v },
      hints: ['$\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix} = ad - bc$', 'انتبه للإشارات عند الطرح.'],
      solution: [`$(${M[0][0]} \\times ${paren(M[1][1])}) - (${M[0][1]} \\times ${paren(M[1][0])}) = ${M[0][0] * M[1][1]} - ${paren(M[0][1] * M[1][0])} = ${v}$`],
      why: 'حساب $ad + bc$ بدل $ad - bc$، أو ضرب القطر الخطأ أولًا.'
    };
  }
});

skill({
  id: 'det3', name: 'حساب محدد 3×3 (طريقة الأقطار)', unit: U, lesson: 'u4-l4', levels: [2, 3],
  gen(lv) {
    const M = randMat(3, 3, lv === 2 ? 0 : -5, lv === 2 ? 5 : 6);
    const v = det3(M);
    const [a1, b1, c1] = M[0], [a2, b2, c2] = M[1], [a3, b3, c3] = M[2];
    const p = [a1 * b2 * c3, b1 * c2 * a3, c1 * a2 * b3], q = [a3 * b2 * c1, b3 * c2 * a1, c3 * a2 * b1];
    return {
      prompt: `احسب قيمة المحدد: $${detTex(M)}$`,
      ans: { type: 'num', value: v },
      hints: ['أضف العمودين الأول والثاني على يمين المحدد.', 'مجموع حواصل الأقطار الرئيسية (من أعلى لأسفل) ناقص مجموع حواصل الأقطار الأخرى.'],
      solution: [
        `الأقطار الرئيسية: $${p.map(paren).join(' + ')} = ${p[0] + p[1] + p[2]}$`,
        `الأقطار الأخرى: $${q.map(paren).join(' + ')} = ${q[0] + q[1] + q[2]}$`,
        `المحدد $= ${p[0] + p[1] + p[2]} - ${paren(q[0] + q[1] + q[2])} = ${v}$`
      ],
      why: 'نسيان طرح مجموع الأقطار الثانية كاملًا (توزيع إشارة السالب).'
    };
  }
});

skill({
  id: 'mat-inv', name: 'مقلوب مصفوفة 2×2', unit: U, lesson: 'u4-l5', found: ['f-frac'],
  gen(lv) {
    if (lv === 1) {
      const singular = Math.random() < 0.4;
      let M;
      if (singular) { const a = rnz(1, 6), b = rnz(-6, 6), k = rnz(-3, 3); M = [[a, b], [a * k, b * k]]; }
      else { do { M = randMat(2, 2, -6, 9); } while (det2(M) === 0); }
      return {
        prompt: `هل للمصفوفة $${matTex(M)}$ مقلوب؟`,
        ans: { type: 'mcq', options: ['t:نعم، لأن محددها لا يساوي صفرًا', 't:لا، لأن محددها يساوي صفرًا'], correct: singular ? 1 : 0 },
        hints: ['احسب المحدد أولًا.', 'يوجد المقلوب فقط إذا كان المحدد ≠ 0.'],
        solution: [`$|A| = ${det2(M)}$`, singular ? 'المحدد صفر، إذن لا يوجد مقلوب.' : 'المحدد ≠ 0، إذن يوجد مقلوب.']
      };
    }
    let M, d;
    do { M = randMat(2, 2, -5, 7); d = det2(M); } while (lv === 2 || isAssess() ? Math.abs(d) !== 1 : ![2, -2, 4, -4, 3, -3].includes(d)); // التقييم: المحدد ±1 فقط (بدون كسور)
    const [[a, b], [c, e]] = M;
    const adj = [[e, -b], [-c, a]];
    const R = adj.map(r => r.map(x => new Frac(x, d)));
    return {
      prompt: `أوجد مقلوب المصفوفة $A = ${matTex(M)}$`,
      ans: { type: 'matrix', value: R.map(r => r.map(x => x.val())), show: matTex(R) },
      hints: [`$|A| = ad - bc = ${d}$`, '$A^{-1} = \\frac{1}{|A|}\\begin{bmatrix} d & -b \\\\ -c & a \\end{bmatrix}$ : بدّل عنصري القطر الرئيسي وغيّر إشارة الآخرَين.', 'يمكنك كتابة الكسور مثل 1/2 داخل الخانات.'],
      solution: [`$|A| = (${a})(${e}) - (${b})(${c}) = ${d}$`, `$A^{-1} = \\frac{1}{${d}}${matTex(adj)}$`, `$= ${matTex(R)}$`],
      why: 'تغيير إشارات عناصر القطر الرئيسي بدل تبديلها.'
    };
  }
});
