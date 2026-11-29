// مولدات قسم تأسيس الرياضيات (مهارات سابقة للمقرر - محتوى علاجي إثرائي)
import { skill, mcq, rint, rnz, pick, shuffle, Frac, paren } from './gen-core.js';

const U = 'found';

skill({
  id: 'f-mult', name: 'جدول الضرب', unit: U, lesson: 'f-mult',
  gen(lv) {
    const a = rint(2, lv === 1 ? 9 : 12), b = rint(2, lv === 1 ? 9 : 12);
    if (lv === 1) return { prompt: `$${a} \\times ${b} = \\;?$`, ans: { type: 'num', value: a * b }, hints: [`فكّر في ${a} مكررة ${b} مرات، أو ${b} × ${a} (الإبدال).`], solution: [`$${a} \\times ${b} = ${a * b}$`] };
    if (lv === 2) return { prompt: `$${a} \\times \\square = ${a * b}$ ، ما العدد المفقود؟`, ans: { type: 'num', value: b }, hints: ['العدد المفقود = الناتج ÷ العدد المعلوم.'], solution: [`$${a * b} \\div ${a} = ${b}$`] };
    return { prompt: `$${a * b} \\div ${a} = \\;?$`, ans: { type: 'num', value: b }, hints: [`ابحث عن العدد الذي إذا ضُرب في ${a} أعطى ${a * b}.`], solution: [`$${a} \\times ${b} = ${a * b}$ إذن الناتج $${b}$`] };
  }
});

skill({
  id: 'f-int', name: 'الأعداد السالبة والموجبة', unit: U, lesson: 'f-int',
  gen(lv) {
    const a = rnz(-15, 15), b = rnz(-15, 15);
    const op = lv === 1 ? pick(['+', '-']) : pick(['+', '-', '\\times', '\\div']);
    let A = a, B = b, v;
    if (op === '\\div') { B = rnz(-9, 9); A = B * rnz(-9, 9); v = A / B; }
    else v = op === '+' ? a + b : op === '-' ? a - b : a * b;
    const hint = { '+': 'إشارتان متشابهتان: اجمع وضع الإشارة المشتركة. مختلفتان: اطرح وضع إشارة الأكبر قيمة مطلقة.', '-': 'الطرح = جمع النظير: $a - b = a + (-b)$', '\\times': 'سالب × سالب = موجب، سالب × موجب = سالب.', '\\div': 'قواعد إشارات القسمة مثل الضرب.' }[op];
    return { prompt: `احسب: $${A} ${op} ${paren(B)}$`, ans: { type: 'num', value: v }, hints: [hint], solution: [op === '-' ? `$${A} + ${paren(-B)} = ${v}$` : `$= ${v}$`], why: 'الخطأ في قاعدة الإشارات.' };
  }
});

skill({
  id: 'f-order', name: 'ترتيب العمليات (أساسي)', unit: U, lesson: 'f-order', levels: [1, 2],
  gen(lv) {
    const a = rint(2, 9), b = rint(2, 9), c = rint(2, 9);
    const T = lv === 1
      ? [[`${a} + ${b} \\times ${c}`, a + b * c], [`${a} \\times ${b} + ${c}`, a * b + c], [`(${a} + ${b}) \\times ${c}`, (a + b) * c]]
      : [[`${a * b} \\div ${b} + ${c}`, a + c], [`${c} + ${a}^2`, c + a * a], [`${a} \\times (${b} + ${c}) - ${a}`, a * (b + c) - a]];
    const [e, v] = pick(T);
    return { prompt: `احسب: $${e}$`, ans: { type: 'num', value: v }, hints: ['الأقواس ← الأسس ← الضرب والقسمة ← الجمع والطرح.'], solution: [`$${e} = ${v}$`], why: 'الحساب من اليسار لليمين دون أولويات.' };
  }
});

skill({
  id: 'f-frac', name: 'الكسور', unit: U, lesson: 'f-frac',
  gen(lv) {
    if (lv === 1) {
      const d = rint(2, 9), n = rint(1, d - 1), k = rint(2, 6);
      const r = new Frac(n, d);
      return { prompt: `اكتب الكسر $\\frac{${n * k}}{${d * k}}$ في أبسط صورة.`, ans: { type: 'num', value: r, show: r.tex() }, hints: ['اقسم البسط والمقام على القاسم المشترك الأكبر.'], solution: [`القاسم المشترك الأكبر للعددين ${n * k} و ${d * k} هو ${(n * k) / r.n}.`, `نقسم البسط والمقام عليه: $${r.tex()}$`] };
    }
    if (lv === 2) {
      const w = rint(1, 5), d = rint(2, 9), n = rint(1, d - 1);
      return { prompt: `حوّل العدد الكسري $${w}\\frac{${n}}{${d}}$ إلى كسر.`, ans: { type: 'num', value: new Frac(w * d + n, d), show: `\\frac{${w * d + n}}{${d}}` }, hints: ['البسط الجديد = العدد الصحيح × المقام + البسط.'], solution: [`$\\frac{${w} \\times ${d} + ${n}}{${d}} = \\frac{${w * d + n}}{${d}}$`] };
    }
    const d = pick([2, 3, 4, 5]), n = rint(1, d - 1), q = d * rint(2, 12);
    return { prompt: `احسب: $\\frac{${n}}{${d}}$ من ${q}`, ans: { type: 'num', value: n * q / d }, hints: ['«من» تعني الضرب.', `اقسم ${q} على ${d} ثم اضرب في ${n}.`], solution: [`$${q} \\div ${d} = ${q / d}$`, `$${q / d} \\times ${n} = ${n * q / d}$`] };
  }
});

skill({
  id: 'f-dec', name: 'الأعداد العشرية', unit: U, lesson: 'f-dec',
  gen(lv) {
    if (lv === 1) {
      const [f, dv] = pick([['\\frac{1}{2}', 0.5], ['\\frac{1}{4}', 0.25], ['\\frac{3}{4}', 0.75], ['\\frac{1}{5}', 0.2], ['\\frac{2}{5}', 0.4], ['\\frac{1}{10}', 0.1], ['\\frac{7}{10}', 0.7], ['\\frac{3}{100}', 0.03]]);
      return { prompt: `اكتب $${f}$ على صورة عدد عشري.`, ans: { type: 'num', value: dv }, hints: ['اجعل المقام 10 أو 100 أو اقسم البسط على المقام.'], solution: [`$${f} = ${dv}$`] };
    }
    if (lv === 2) {
      const x = rint(101, 9999) / 100, p = pick([10, 100, 1000]);
      const v = Number((x * p).toFixed(2));
      return { prompt: `احسب: $${x} \\times ${p}$`, ans: { type: 'num', value: v }, hints: [`الضرب في ${p} ينقل الفاصلة ${String(p).length - 1} منازل إلى اليمين.`], solution: [`$${x} \\times ${p} = ${v}$`] };
    }
    const a = rint(10, 99) / 10, b = rint(100, 999) / 100;
    const big = a > b ? a : b;
    return { prompt: `أيهما أكبر: $${a}$ أم $${b}$ ؟`, ans: mcq(String(big), [String(a === big ? b : a), 't:متساويان']), hints: ['وحّد عدد المنازل العشرية بإضافة أصفار ثم قارن.'], solution: [`$${a.toFixed(2)}$ و $${b.toFixed(2)}$`, `الأكبر: $${big}$`] };
  }
});

skill({
  id: 'f-pow', name: 'الأسس والجذور', unit: U, lesson: 'f-pow',
  gen(lv) {
    const T1 = [() => { const a = rint(2, 15); return [`${a}^2`, a * a, 'التربيع: العدد × نفسه.']; }, () => { const a = rint(2, 15); return [`\\sqrt{${a * a}}`, a, 'ابحث عن عدد مربعه يساوي ما تحت الجذر.']; }];
    const T2 = [() => { const a = rint(2, 6); return [`${a}^3`, a ** 3, 'التكعيب: العدد × نفسه × نفسه.']; }, () => { const a = rint(2, 6); return [`\\sqrt[3]{${a ** 3}}`, a, 'ابحث عن عدد مكعبه يساوي ما تحت الجذر.']; }, () => { const n = rint(0, 5); return [`10^${n}`, 10 ** n, '$10^n$ = واحد وعلى يمينه n من الأصفار، و $10^0 = 1$.']; }];
    const T3 = [() => { const a = rint(2, 6); return [`(-${a})^2`, a * a, 'السالب داخل القوس يُربَّع أيضًا: الناتج موجب.']; }, () => { const a = rint(2, 6); return [`-${a}^2`, -a * a, 'الأس يخص العدد فقط وليس الإشارة: $-a^2 = -(a^2)$.']; }, () => { const a = rint(2, 4); return [`(-${a})^3`, -(a ** 3), 'عدد سالب مرفوع لأس فردي: الناتج سالب.']; }];
    const [e, v, h] = pick(lv === 1 ? T1 : lv === 2 ? T2 : T3)();
    return { prompt: `احسب: $${e}$`, ans: { type: 'num', value: v }, hints: [h], solution: [`$${e} = ${v}$`], why: 'الخلط بين $(-3)^2 = 9$ و $-3^2 = -9$، أو حساب $3^2$ على أنها $3 \\times 2$.' };
  }
});

skill({
  id: 'f-alg', name: 'أساسيات الجبر', unit: U, lesson: 'f-alg',
  gen(lv) {
    if (lv === 1) {
      const a = rnz(-9, 9), b = rnz(-9, 9);
      const s = a + b;
      return { prompt: `بسّط: $${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}x$`, ans: { type: 'expr', value: `${s}*x`, show: `${s}x`, form: 'expanded', terms: 1 }, hints: ['الحدود المتشابهة نجمع معاملاتها ونبقي المتغير كما هو.'], solution: [`$(${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)})x = ${s}x$`], why: 'كتابة $3x + 5x = 8x^2$ ✗' };
    }
    if (lv === 2) {
      const a = rnz(-6, 6), b = rint(-9, 9), x = rnz(-5, 5);
      return { prompt: `احسب قيمة $${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}$ عندما $x = ${x}$.`, ans: { type: 'num', value: a * x + b }, hints: ['ضع القيمة بين قوسين مكان $x$.'], solution: [`$${a}(${x}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${a * x + b}$`] };
    }
    const n = rint(2, 9);
    const items = [[`ضعف العدد مضافًا إليه ${n}`, `2x + ${n}`], [`العدد مطروحًا منه ${n}`, `x - ${n}`], [`${n} أمثال العدد`, `${n}x`], [`مربع العدد`, 'x^2'], [`نصف العدد`, '\\frac{x}{2}']];
    const [w, c] = pick(items);
    return { prompt: `إذا رمزنا للعدد بالرمز $x$ ، فما التعبير الجبري لـ: «${w}»؟`, ans: mcq(c, shuffle(items.map(i => i[1])).concat([`${n} - x`, `x + ${n}`])), hints: ['«ضعف» = ×2، «مربع» = أس 2، «نصف» = ÷2.'], solution: [`«${w}» = $${c}$`] };
  }
});

skill({
  id: 'f-symbols', name: 'قراءة الرموز الرياضية', unit: U, lesson: 'f-symbols', levels: [1],
  gen() {
    const S = [['\\in', 'ينتمي إلى'], ['\\notin', 'لا ينتمي إلى'], ['\\subseteq', 'مجموعة جزئية من'], ['\\cup', 'اتحاد'], ['\\cap', 'تقاطع'], ['\\phi', 'المجموعة الخالية'], ['\\le', 'أصغر من أو يساوي'], ['\\ne', 'لا يساوي'], ['\\approx', 'يساوي تقريبًا'], ['\\pm', 'موجب أو سالب'], ['\\infty', 'ما لا نهاية'], ['\\Delta', 'المميز (دلتا)'], ['|A|', 'محدد المصفوفة A'], ['A^{-1}', 'مقلوب المصفوفة A'], ['\\Rightarrow', 'يؤدي إلى'], ['\\forall', 'لكل']];
    const [s, m] = pick(S);
    return { prompt: `ما معنى الرمز $${s}$ ؟`, ans: mcq('t:' + m, shuffle(S.filter(x => x[1] !== m)).map(x => 't:' + x[1])), hints: ['تذكر أين رأيت هذا الرمز في المقرر.'], solution: [`$${s}$ تعني: ${m}`] };
  }
});
