// مولدات أسئلة الوحدة الأولى: المجموعات
import { skill, setTex, randSet, inter, union, minus, mcq, rint, pick, shuffle } from './gen-core.js';

const U = 'u1';
const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ---------- مفهوم المجموعة وطرق كتابتها ----------
skill({
  id: 'set-welldef', name: 'تمييز المجموعة', unit: U, lesson: 'u1-l1', levels: [1],
  gen() {
    const yes = ['أيام الأسبوع', 'أشهر السنة الهجرية', 'حروف كلمة «جازان»', 'الأعداد الطبيعية الأقل من 10', 'الأعداد الزوجية بين 1 و 9', 'ألوان العلم السعودي', 'أحرف اللغة العربية'];
    const no = ['الطلاب الأذكياء في الكلية', 'المدن الجميلة في المملكة', 'الأعداد الكبيرة', 'الكتب المفيدة', 'الأطعمة اللذيذة', 'الأيام الحارة', 'الرياضيين المشهورين'];
    const c = pick(yes);
    return {
      prompt: 'أيٌّ مما يلي يُعدّ **مجموعة** رياضية؟',
      ans: mcq('t:' + c, shuffle(no).map(x => 't:' + x)),
      hints: ['المجموعة الرياضية تتطلب أن نستطيع الحكم على كل عنصر بشكل قاطع: هل ينتمي أم لا؟', 'الصفات مثل «جميل» و«ذكي» و«كبير» نسبية وتختلف من شخص لآخر.'],
      solution: [`«${c}» عناصرها معروفة ومحددة، فهي مجموعة.`, 'أما الخيارات الأخرى فتعتمد على صفة نسبية لا يمكن الحكم عليها بشكل قاطع.'],
      why: 'الخلط بين الوصف الدقيق والوصف النسبي.'
    };
  }
});

skill({
  id: 'set-list', name: 'كتابة المجموعة بطريقة السرد', unit: U, lesson: 'u1-l1',
  gen(lv) {
    if (lv === 1) {
      const kind = pick(['زوجية', 'فردية']);
      const a = rint(0, 6), b = a + rint(5, 9);
      const el = nums(a + 1, b - 1).filter(x => (kind === 'زوجية' ? x % 2 === 0 : x % 2 === 1));
      return {
        prompt: `اكتب بطريقة السرد مجموعة الأعداد ال${kind} المحصورة بين ${a} و ${b}.`,
        ans: { type: 'set', value: el },
        hints: ['«المحصورة بين» تعني أن العددين ' + a + ' و ' + b + ' غير داخلين.', 'اكتب العناصر بين قوسين { } وافصل بينها بفواصل.'],
        solution: [`الأعداد من ${a + 1} إلى ${b - 1} هي المرشحة.`, `نختار منها ال${kind}: $${setTex(el)}$`],
        why: 'إدخال طرفي الفترة رغم أن كلمة «المحصورة» تستثنيهما.'
      };
    }
    if (lv === 2) {
      const a = rint(1, 5), b = a + rint(3, 6);
      const strict = Math.random() < 0.5;
      const el = nums(a, strict ? b - 1 : b);
      return {
        prompt: `اكتب بطريقة السرد: $A = \\{x : x \\in \\mathbb{N},\\ ${a} \\le x ${strict ? '<' : '\\le'} ${b}\\}$`,
        ans: { type: 'set', value: el },
        hints: ['$\\le$ تعني أن العدد داخل، و $<$ تعني أنه غير داخل.', '$\\mathbb{N}$ هي الأعداد الطبيعية: 1، 2، 3، …'],
        solution: [`الشرط يبدأ من ${a} (داخل) وينتهي عند ${b} (${strict ? 'غير داخل' : 'داخل'}).`, `$A = ${setTex(el)}$`],
        why: 'الخلط بين $<$ و $\\le$.'
      };
    }
    const k = pick([2, 3, 4, 5]);
    const a = -rint(3, 9), b = rint(6, 15);
    const el = nums(a + 1, b).filter(x => x % k === 0);
    return {
      prompt: `اكتب بطريقة السرد: $B = \\{x : x \\in \\mathbb{Z},\\ ${a} < x \\le ${b}\\}$ حيث $x$ مضاعف للعدد ${k}.`,
      ans: { type: 'set', value: el },
      hints: ['$\\mathbb{Z}$ تشمل الأعداد السالبة والصفر.', `مضاعفات ${k} هي الأعداد التي تقبل القسمة على ${k} بدون باقٍ، والصفر منها.`],
      solution: [`الأعداد الصحيحة من ${a + 1} إلى ${b}.`, `نختار مضاعفات ${k}: $${setTex(el)}$`],
      why: 'نسيان الصفر أو الأعداد السالبة عند العمل في $\\mathbb{Z}$.'
    };
  }
});

// ---------- العلاقات والمجموعات الجزئية ----------
skill({
  id: 'set-member', name: 'الانتماء والاحتواء', unit: U, lesson: 'u1-l2',
  gen(lv) {
    const A = randSet(nums(1, 12), 4, 6);
    const B = randSet(A, 2, Math.min(3, A.length - 1));
    const out = nums(1, 15).filter(x => !A.includes(x));
    const cases = [
      () => { const x = pick(A); return { left: `${x}`, right: 'A', c: '\\in', why: `لأن ${x} أحد عناصر $A$` }; },
      () => { const x = pick(out); return { left: `${x}`, right: 'A', c: '\\notin', why: `لأن ${x} ليس من عناصر $A$` }; },
      () => ({ left: setTex(B), right: 'A', c: '\\subseteq', why: 'لأن جميع عناصرها موجودة في $A$' }),
      () => { const C = [pick(A), pick(out)].sort((a, b) => a - b); return { left: setTex(C), right: 'A', c: '\\not\\subseteq', why: `لأن العنصر ${C.find(x => !A.includes(x))} غير موجود في $A$` }; }
    ];
    const pickCase = lv === 1 ? pick(cases.slice(0, 2)) : pick(cases);
    const k = pickCase();
    return {
      prompt: `إذا كانت $A = ${setTex(A)}$، اختر الرمز المناسب: $${k.left} \\;\\square\\; ${k.right}$`,
      ans: { type: 'mcq', options: ['\\in', '\\notin', '\\subseteq', '\\not\\subseteq'], correct: ['\\in', '\\notin', '\\subseteq', '\\not\\subseteq'].indexOf(k.c) },
      hints: ['الرمزان $\\in$ و $\\notin$ يربطان **عنصرًا** بمجموعة.', 'الرمزان $\\subseteq$ و $\\not\\subseteq$ يربطان **مجموعة** بمجموعة.'],
      solution: [`الطرف الأيسر ${k.left.startsWith('\\{') ? 'مجموعة' : 'عنصر'}.`, `الرمز الصحيح $${k.c}$ ${k.why}.`],
      why: 'استخدام $\\in$ بين مجموعتين، أو $\\subseteq$ بين عنصر ومجموعة.'
    };
  }
});

skill({
  id: 'set-equal', name: 'تساوي مجموعتين', unit: U, lesson: 'u1-l2', levels: [2, 3],
  gen(lv) {
    const base = randSet(nums(1, 20), 3, 4);
    const x = pick(base);
    const A = shuffle(base.map(v => (v === x ? 'x' : v)));
    const B = shuffle(base);
    if (lv === 2) {
      return {
        prompt: `أوجد قيمة $x$ التي تجعل $A = B$ حيث $A = ${setTex(A)}$ و $B = ${setTex(B)}$.`,
        ans: { type: 'num', value: x },
        hints: ['المجموعتان متساويتان إذا كان لهما نفس العناصر تمامًا (الترتيب غير مهم).', 'ابحث عن العنصر الموجود في $B$ وغير الظاهر في $A$.'],
        solution: [`عناصر $B$ هي ${B.join('، ')}.`, `العنصر الناقص في $A$ هو ${x}، إذن $x = ${x}$.`]
      };
    }
    const y = x + rint(1, 4);
    return {
      prompt: `إذا كانت $A = ${setTex(A.map(v => (v === 'x' ? 'x+' + (y - x) : v)))}$ و $B = ${setTex(B)}$ متساويتين، فما قيمة $x$؟`,
      ans: { type: 'num', value: 2 * x - y },
      hints: ['ساوِ العنصر المجهول بالعنصر الناقص.', `حل المعادلة $x + ${y - x} = ${x}$.`],
      solution: [`العنصر الناقص هو ${x}.`, `$x + ${y - x} = ${x} \\Rightarrow x = ${2 * x - y}$`]
    };
  }
});

// ---------- أنواع المجموعات ----------
skill({
  id: 'set-types', name: 'أنواع المجموعات', unit: U, lesson: 'u1-l3', levels: [1, 2],
  gen() {
    const pool = [
      ['مجموعة الأعداد الزوجية المحصورة بين 5.2 و 5.3', 'خالية'],
      ['مجموعة الأعداد الطبيعية الأصغر من 1', 'خالية'],
      ['مجموعة أيام الأسبوع', 'منتهية'],
      ['مجموعة الأعداد الطبيعية', 'غير منتهية'],
      ['مجموعة الأعداد الزوجية', 'غير منتهية'],
      ['مجموعة الأعداد الزوجية الأكبر من 1 وأقل من 3', 'وحيدة العنصر'],
      [`$\\{x : x \\in \\mathbb{N},\\ x + 2 = 5\\}$`, 'وحيدة العنصر'],
      ['مجموعة أشهر السنة', 'منتهية'],
      ['مجموعة الأعداد الصحيحة الأكبر من 100', 'غير منتهية'],
    ];
    const [d, c] = pick(pool);
    const all = ['خالية', 'وحيدة العنصر', 'منتهية', 'غير منتهية'];
    return {
      prompt: `ما نوع المجموعة التالية؟\n${d}`,
      ans: { type: 'mcq', options: all.map(x => 't:' + x), correct: all.indexOf(c) },
      hints: ['عُدّ العناصر: صفر عنصر؟ عنصر واحد؟ عدد محدد؟ أم لا نهاية لها؟'],
      solution: [`المجموعة ${c}.`, c === 'خالية' ? 'لا يوجد أي عنصر يحقق الشرط، ويرمز لها $\\phi$ أو $\\{\\}$.' : c === 'وحيدة العنصر' ? 'يحقق الشرط عنصر واحد فقط.' : c === 'منتهية' ? 'عدد عناصرها محدد ويمكن عدها.' : 'عناصرها لا تنتهي.'],
      why: 'الخلط بين المجموعة الخالية $\\phi$ والمجموعة $\\{0\\}$ (وحيدة العنصر).'
    };
  }
});

// ---------- العمليات: تقاطع واتحاد ----------
function opQ(kind, lv) {
  const pool = nums(1, 12);
  let A = randSet(pool, 3, 6), B = randSet(pool, 3, 6);
  if (lv === 1 && Math.random() < 0.15) B = randSet(minus(pool, A), 2, 3); // أحيانًا لا يوجد مشترك
  const r = kind === 'int' ? inter(A, B) : union(A, B);
  const sym = kind === 'int' ? '\\cap' : '\\cup';
  if (lv === 3) {
    const C = randSet(pool, 3, 5);
    const r3 = kind === 'int' ? inter(union(A, B), C) : union(inter(A, B), C);
    const expr = kind === 'int' ? '(A \\cup B) \\cap C' : '(A \\cap B) \\cup C';
    const mid = kind === 'int' ? union(A, B) : inter(A, B);
    return {
      prompt: `إذا كانت $A = ${setTex(A)}$ ، $B = ${setTex(B)}$ ، $C = ${setTex(C)}$ فأوجد $${expr}$.`,
      ans: { type: 'set', value: r3 },
      hints: ['ابدأ بما داخل القوس أولًا.', kind === 'int' ? 'ثم خذ العناصر المشتركة مع $C$.' : 'ثم اجمع الناتج مع عناصر $C$ دون تكرار.'],
      solution: [`داخل القوس: $${kind === 'int' ? 'A \\cup B' : 'A \\cap B'} = ${setTex(mid)}$`, `ثم: $${expr} = ${setTex(r3)}$`]
    };
  }
  return {
    prompt: `إذا كانت $A = ${setTex(A)}$ و $B = ${setTex(B)}$ فأوجد $A ${sym} B$.`,
    ans: { type: 'set', value: r },
    hints: kind === 'int' ? ['التقاطع = العناصر الموجودة في المجموعتين معًا.', 'إذا لم يوجد عنصر مشترك فالناتج $\\phi$.'] : ['الاتحاد = جميع عناصر المجموعتين.', 'لا تكرر العنصر المشترك.'],
    solution: kind === 'int'
      ? [`نبحث عن العناصر الموجودة في $A$ وفي $B$ في نفس الوقت.`, `$A \\cap B = ${setTex(r)}$`]
      : [`نكتب عناصر $A$ ثم نضيف عناصر $B$ غير الموجودة فيها.`, `$A \\cup B = ${setTex(r)}$`],
    why: kind === 'int' ? 'الخلط بين التقاطع (المشترك) والاتحاد (الكل).' : 'تكرار العناصر المشتركة في الاتحاد.'
  };
}
skill({ id: 'set-int', name: 'تقاطع مجموعتين', unit: U, lesson: 'u1-l4', gen: lv => opQ('int', lv) });
skill({ id: 'set-union', name: 'اتحاد مجموعتين', unit: U, lesson: 'u1-l4', gen: lv => opQ('union', lv) });

// ---------- الفرق والمتممة والفرق التناظري ----------
skill({
  id: 'set-diff', name: 'الفرق بين مجموعتين', unit: U, lesson: 'u1-l5',
  gen(lv) {
    const pool = nums(1, 12);
    const A = randSet(pool, 3, 6), B = randSet(pool, 3, 6);
    const rev = lv >= 2 && Math.random() < 0.5;
    const [X, Y, nx, ny] = rev ? [B, A, 'B', 'A'] : [A, B, 'A', 'B'];
    const r = minus(X, Y);
    return {
      prompt: `إذا كانت $A = ${setTex(A)}$ و $B = ${setTex(B)}$ فأوجد $${nx} - ${ny}$.`,
      ans: { type: 'set', value: r },
      hints: [`$${nx} - ${ny}$ = عناصر $${nx}$ بعد حذف ما يوجد منها في $${ny}$.`, `العناصر المشتركة هي $${setTex(inter(A, B))}$.`],
      solution: [`المشترك: $${setTex(inter(A, B))}$`, `نحذفه من $${nx}$: $${nx} - ${ny} = ${setTex(r)}$`],
      why: '$A - B \\ne B - A$ غالبًا؛ ترتيب المجموعتين مهم.'
    };
  }
});

skill({
  id: 'set-comp', name: 'متممة المجموعة', unit: U, lesson: 'u1-l5',
  gen(lv) {
    const U0 = nums(1, rint(8, 12));
    const A = randSet(U0, 2, 5);
    if (lv === 3) {
      const B = randSet(U0, 2, 5);
      const r = minus(U0, union(A, B));
      return {
        prompt: `إذا كانت $U = ${setTex(U0)}$ ، $A = ${setTex(A)}$ ، $B = ${setTex(B)}$ فأوجد $\\overline{A \\cup B}$.`,
        ans: { type: 'set', value: r },
        hints: ['أوجد $A \\cup B$ أولًا.', 'المتممة = عناصر $U$ غير الموجودة في الناتج.'],
        solution: [`$A \\cup B = ${setTex(union(A, B))}$`, `$\\overline{A \\cup B} = U - (A \\cup B) = ${setTex(r)}$`]
      };
    }
    const r = minus(U0, A);
    return {
      prompt: `إذا كانت $U = ${setTex(U0)}$ و $A = ${setTex(A)}$ فأوجد $\\bar{A}$.`,
      ans: { type: 'set', value: r },
      hints: ['$\\bar{A} = U - A$', 'احذف عناصر $A$ من المجموعة الشاملة.'],
      solution: [`نحذف عناصر $A$ من $U$.`, `$\\bar{A} = ${setTex(r)}$`],
      why: 'أخذ عناصر $A$ نفسها بدل العناصر غير الموجودة فيها.'
    };
  }
});

skill({
  id: 'set-symdiff', name: 'الفرق التناظري', unit: U, lesson: 'u1-l5',
  gen() {
    const pool = nums(1, 12);
    const A = randSet(pool, 3, 6), B = randSet(pool, 3, 6);
    const r = union(minus(A, B), minus(B, A));
    return {
      prompt: `إذا كانت $A = ${setTex(A)}$ و $B = ${setTex(B)}$ فأوجد $A \\oplus B$.`,
      ans: { type: 'set', value: r },
      hints: ['$A \\oplus B$ = عناصر الاتحاد ما عدا عناصر التقاطع.', '$A \\oplus B = (A - B) \\cup (B - A)$'],
      solution: [`$A \\cup B = ${setTex(union(A, B))}$ و $A \\cap B = ${setTex(inter(A, B))}$`, `نحذف المشترك: $A \\oplus B = ${setTex(r)}$`],
      why: 'إبقاء العناصر المشتركة في الناتج.'
    };
  }
});

// ---------- قوانين ديمورغان ----------
skill({
  id: 'set-demorgan', name: 'قوانين ديمورغان', unit: U, lesson: 'u1-l6',
  gen(lv) {
    if (lv === 1) {
      const both = Math.random() < 0.5;
      const opts = ['\\bar{A} \\cup \\bar{B}', '\\bar{A} \\cap \\bar{B}', '\\bar{A} \\cup B', 'A \\cap \\bar{B}'];
      const correct = both ? 0 : 1;
      return {
        prompt: `$${both ? '\\overline{A \\cap B}' : '\\overline{A \\cup B}'} = \\;?$`,
        ans: { type: 'mcq', options: opts, correct },
        hints: ['قانون ديمورغان: متممة التقاطع = اتحاد المتممات، ومتممة الاتحاد = تقاطع المتممات.', 'تنعكس العملية ($\\cap \\leftrightarrow \\cup$) وتوضع المتممة على كل مجموعة.'],
        solution: [`$${both ? '\\overline{A \\cap B} = \\bar{A} \\cup \\bar{B}' : '\\overline{A \\cup B} = \\bar{A} \\cap \\bar{B}'}$`],
        why: 'نسيان عكس العملية عند توزيع المتممة.'
      };
    }
    const U0 = nums(1, 10);
    const A = randSet(U0, 3, 5), B = randSet(U0, 3, 5);
    const useInt = Math.random() < 0.5;
    const r = useInt ? union(minus(U0, A), minus(U0, B)) : inter(minus(U0, A), minus(U0, B));
    return {
      prompt: `إذا كانت $U = ${setTex(U0)}$ ، $A = ${setTex(A)}$ ، $B = ${setTex(B)}$ فأوجد $${useInt ? '\\bar{A} \\cup \\bar{B}' : '\\bar{A} \\cap \\bar{B}'}$.`,
      ans: { type: 'set', value: r },
      hints: [`$\\bar{A} = ${setTex(minus(U0, A))}$`, `أو استخدم ديمورغان: الناتج يساوي $${useInt ? '\\overline{A \\cap B}' : '\\overline{A \\cup B}'}$`],
      solution: [`$\\bar{A} = ${setTex(minus(U0, A))}$ ، $\\bar{B} = ${setTex(minus(U0, B))}$`, `$${useInt ? '\\bar{A} \\cup \\bar{B}' : '\\bar{A} \\cap \\bar{B}'} = ${setTex(r)}$`, `للتحقق: $${useInt ? '\\overline{A \\cap B}' : '\\overline{A \\cup B}'} = ${setTex(r)}$ ✓`]
    };
  }
});

// ---------- المجموعات العددية ----------
skill({
  id: 'numsets', name: 'تصنيف الأعداد', unit: U, lesson: 'u1-l7', levels: [1, 2],
  gen(lv) {
    const items = [
      ['5', 'N'], ['12', 'N'], ['0', 'W'], ['-3', 'Z'], ['-7', 'Z'], ['\\frac{2}{3}', 'Q'], ['-\\frac{5}{4}', 'Q'], ['0.75', 'Q'],
      ['\\sqrt{2}', 'QB'], ['\\pi', 'QB'], ['e', 'QB'], ['\\sqrt{9}', 'N'], ['\\sqrt{7}', 'QB'], ['-\\sqrt{16}', 'Z'], ['\\frac{8}{4}', 'N']
    ];
    const names = { N: 't:$\\mathbb{N}$ الطبيعية', W: 't:$\\mathbb{W}$ الكلية', Z: 't:$\\mathbb{Z}$ الصحيحة', Q: 't:$\\mathbb{Q}$ النسبية', QB: 't:$\\bar{\\mathbb{Q}}$ غير النسبية' };
    const order = ['N', 'W', 'Z', 'Q', 'QB'];
    const [n, c] = pick(items);
    if (lv === 1) {
      return {
        prompt: `ما **أصغر** مجموعة عددية ينتمي إليها العدد $${n}$؟`,
        ans: { type: 'mcq', options: order.map(k => names[k]), correct: order.indexOf(c) },
        hints: ['تذكّر التداخل: $\\mathbb{N} \\subseteq \\mathbb{W} \\subseteq \\mathbb{Z} \\subseteq \\mathbb{Q} \\subseteq \\mathbb{R}$', 'بسّط العدد أولًا إن أمكن (مثل $\\sqrt{9} = 3$).'],
        solution: [`العدد $${n}$ ينتمي أولًا إلى مجموعة الأعداد ${names[c].slice(2)}.`, c === 'QB' ? 'لأنه لا يمكن كتابته على صورة كسر $\\frac{a}{b}$.' : 'وبالتالي ينتمي أيضًا لكل المجموعات الأكبر منها.'],
        why: 'الحكم على $\\sqrt{9}$ أو $\\frac{8}{4}$ بأنهما غير صحيحين قبل التبسيط.'
      };
    }
    const truth = { N: ['N', 'W', 'Z', 'Q'], W: ['W', 'Z', 'Q'], Z: ['Z', 'Q'], Q: ['Q'], QB: ['QB'] };
    const set = pick(['N', 'W', 'Z', 'Q', 'QB']);
    const ok = truth[c].includes(set);
    const symb = { N: '\\mathbb{N}', W: '\\mathbb{W}', Z: '\\mathbb{Z}', Q: '\\mathbb{Q}', QB: '\\bar{\\mathbb{Q}}' }[set];
    return {
      prompt: `هل العبارة التالية صحيحة؟ $\\quad ${n} \\in ${symb}$`,
      ans: { type: 'mcq', options: ['t:صحيحة', 't:خاطئة'], correct: ok ? 0 : 1 },
      hints: ['حدد أصغر مجموعة ينتمي إليها العدد ثم استخدم التداخل.'],
      solution: [`أصغر مجموعة ينتمي إليها العدد $${n}$ هي ${names[c].slice(2)}.`, ok ? 'إذن العبارة صحيحة.' : 'إذن العبارة خاطئة.']
    };
  }
});
