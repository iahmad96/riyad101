// مولدات أسئلة الوحدة الثانية: العمليات على الأعداد النسبية والحقيقية
import { skill, mcq, rint, rnz, pick, shuffle, Frac, paren, isAssess } from './gen-core.js';

const U = 'u2';
const ft = (n, d) => (d === 1 ? String(n) : `\\frac{${n}}{${d}}`);
const fr = (n, d) => (n < 0 ? `-\\frac{${-n}}{${d}}` : `\\frac{${n}}{${d}}`);

function randFrac(lv) {
  const d = rint(2, lv === 1 ? 9 : 12);
  let n = rint(1, d + (lv === 1 ? 0 : 4));
  if (lv >= 2 && Math.random() < 0.5) n = -n;
  return [n, d];
}

skill({
  id: 'frac-mul', name: 'ضرب الكسور', unit: U, lesson: 'u2-l1', found: ['f-frac', 'f-mult'],
  gen(lv) {
    const [a, b] = randFrac(lv), [c, d] = randFrac(lv);
    const r = new Frac(a * c, b * d);
    return {
      prompt: `احسب: $${fr(a, b)} \\times ${fr(c, d)}$`,
      ans: { type: 'num', value: r, show: r.tex() },
      hints: ['اضرب البسط في البسط والمقام في المقام.', 'إشارة الناتج: سالب × سالب = موجب، وسالب × موجب = سالب.'],
      solution: [`$\\frac{${paren(a)} \\times ${paren(c)}}{${b} \\times ${d}} = ${fr(a * c, b * d)}$`, r.d !== b * d || r.n !== a * c ? `نبسّط: $= ${r.tex()}$` : 'الكسر في أبسط صورة.'],
      why: 'توحيد المقامات في الضرب (غير مطلوب) أو الخطأ في الإشارة.'
    };
  }
});

skill({
  id: 'frac-div', name: 'قسمة الكسور', unit: U, lesson: 'u2-l1', found: ['f-frac', 'f-mult'],
  gen(lv) {
    const [a, b] = randFrac(lv); let [c, d] = randFrac(lv);
    if (c === 0) c = 1;
    const r = new Frac(a * d, b * c);
    return {
      prompt: `احسب: $${fr(a, b)} \\div ${fr(c, d)}$`,
      ans: { type: 'num', value: r, show: r.tex() },
      hints: ['حوّل القسمة إلى ضرب في **مقلوب** الكسر الثاني.', `مقلوب $${fr(c, d)}$ هو $${fr(d * Math.sign(c), Math.abs(c))}$`],
      solution: [`$${fr(a, b)} \\times ${fr(d * Math.sign(c), Math.abs(c))} = ${fr(a * d * Math.sign(c), b * Math.abs(c))}$`, `بالتبسيط: $${r.tex()}$`],
      why: 'قلب الكسر الأول بدل الثاني.'
    };
  }
});

skill({
  id: 'frac-add', name: 'جمع وطرح الكسور', unit: U, lesson: 'u2-l1', found: ['f-frac'],
  gen(lv) {
    const op = pick(['+', '-']);
    let a, b, c, d;
    if (lv === 1) { b = d = rint(3, 12); a = rint(1, b); c = rint(1, b); }
    else { [a, b] = randFrac(lv); [c, d] = randFrac(lv); if (b === d) d = b + 1; }
    const A = new Frac(a, b), C = new Frac(c, d);
    const r = op === '+' ? A.add(C) : A.sub(C);
    const same = b === d;
    return {
      prompt: `احسب: $${fr(a, b)} ${op} ${fr(c, d)}$`,
      ans: { type: 'num', value: r, show: r.tex() },
      hints: same ? ['المقامات متساوية: اجمع/اطرح البسطين واترك المقام كما هو.'] : ['المقامات مختلفة: وحّد المقامات بضربها ببعض.', `$\\frac{a}{b} ${op} \\frac{c}{d} = \\frac{a \\times d ${op} c \\times b}{b \\times d}$`],
      solution: same
        ? [`$\\frac{${a} ${op} ${paren(c)}}{${b}} = ${fr(op === '+' ? a + c : a - c, b)}$`, `= $${r.tex()}$`]
        : [`$\\frac{(${a} \\times ${d}) ${op} (${paren(c)} \\times ${b})}{${b} \\times ${d}} = \\frac{${a * d} ${op} ${paren(c * b)}}{${b * d}} = ${fr(op === '+' ? a * d + c * b : a * d - c * b, b * d)}$`, `بالتبسيط: $${r.tex()}$`],
      why: 'جمع المقامات مع البسوط، مثل $\\frac{1}{2} + \\frac{1}{3} = \\frac{2}{5}$ ✗'
    };
  }
});

// ---------- العمليات على الأعداد العشرية ----------
const D = (intVal, places) => intVal / 10 ** places;
const decStr = (x, p) => Number(x.toFixed(p)).toString();

skill({
  id: 'dec-addsub', name: 'جمع وطرح الأعداد العشرية', unit: U, lesson: 'u2-l2', found: ['f-dec'],
  gen(lv) {
    const p1 = rint(1, lv + 1), p2 = rint(1, lv + 2);
    const a = D(rint(10 ** p1, 50 * 10 ** p1), p1), b = D(rint(10 ** p2, 30 * 10 ** p2), p2);
    const op = pick(['+', '-']);
    const [x, y] = op === '-' && a < b ? [b, a] : [a, b];
    const P = Math.max(p1, p2);
    const r = Number((op === '+' ? x + y : x - y).toFixed(P));
    return {
      prompt: `احسب: $${x} ${op} ${y}$`,
      ans: { type: 'num', value: r, show: decStr(r, P) },
      hints: ['وحّد عدد المنازل العشرية بإضافة أصفار على يمين الفاصلة.', 'اجعل الفواصل تحت بعضها ثم اجمع/اطرح.'],
      solution: [`$${x.toFixed(P)} ${op} ${y.toFixed(P)}$`, `$= ${decStr(r, P)}$`],
      why: 'جمع الأرقام دون محاذاة الفاصلة العشرية.'
    };
  }
});

skill({
  id: 'dec-mul', name: 'ضرب الأعداد العشرية', unit: U, lesson: 'u2-l2', found: ['f-dec', 'f-mult'],
  gen(lv) {
    const p1 = rint(1, lv === 3 ? 3 : 2), p2 = 1;
    const ai = rint(11, lv === 1 ? 99 : 999), bi = rint(11, 59);
    const a = D(ai, p1), b = D(bi, p2);
    const r = Number((ai * bi / 10 ** (p1 + p2)).toFixed(p1 + p2));
    return {
      prompt: `احسب: $${a} \\times ${b}$`,
      ans: { type: 'num', value: r, show: decStr(r, p1 + p2) },
      hints: ['اضرب العددين كأعداد صحيحة متجاهلًا الفاصلة.', `عدد المنازل العشرية في الناتج = ${p1} + ${p2} = ${p1 + p2}`],
      solution: [`$${ai} \\times ${bi} = ${ai * bi}$`, `نضع الفاصلة بحيث يكون في الناتج ${p1 + p2} منازل عشرية: $${decStr(r, p1 + p2)}$`],
      why: 'وضع الفاصلة حسب أحد العددين فقط.'
    };
  }
});

skill({
  id: 'dec-div', name: 'قسمة الأعداد العشرية', unit: U, lesson: 'u2-l2', found: ['f-dec', 'f-mult'],
  gen(lv) {
    const di = rint(12, 89), q2 = lv === 1 ? rint(2, 9) * 10 : rint(11, 99); // ناتج بمنزلة عشرية واحدة أو عدد صحيح
    const d = D(di, 1), q = D(q2, 1);
    const n = Number((di * q2 / 100).toFixed(2));
    return {
      prompt: `احسب: $${n} \\div ${d}$`,
      ans: { type: 'num', value: q, show: decStr(q, 1) },
      hints: [`اضرب المقسوم والمقسوم عليه في 10 لتصبح القسمة على عدد صحيح: $${n} \\times 10 \\div ${di}$`, 'أجرِ القسمة المطولة.'],
      solution: [`$${n} \\div ${d} = \\frac{${n} \\times 10}{${d} \\times 10} = \\frac{${Number((n * 10).toFixed(1))}}{${di}}$`, `بالقسمة المطولة: $= ${decStr(q, 1)}$`, `تحقق: $${d} \\times ${decStr(q, 1)} = ${n}$ ✓`]
    };
  }
});

skill({
  id: 'dec-round', name: 'تقريب الأعداد العشرية', unit: U, lesson: 'u2-l2', found: ['f-dec'],
  gen(lv) {
    const intPart = rint(0, 40);
    const digits = Array.from({ length: 5 }, () => rint(0, 9));
    if (Math.random() < 0.3) digits[rint(0, 3) + 1] = 5;
    const places = lv === 1 ? pick([0, 1]) : pick([1, 2, 3]);
    const names = ['أقرب عدد صحيح', 'أقرب جزء من عشرة', 'أقرب جزء من مئة', 'أقرب جزء من ألف'];
    // تقريب يدوي (نصف لأعلى) لتفادي أخطاء الفاصلة العائمة
    const all = [intPart, ...digits];
    const kept = all.slice(0, places + 1);
    if (digits[places] >= 5) {
      let i = kept.length - 1, carry = 1;
      while (carry && i >= 0) { kept[i] += carry; carry = 0; if (i > 0 && kept[i] === 10) { kept[i] = 0; carry = 1; } i--; }
    }
    const resStr = places === 0 ? String(kept[0]) : `${kept[0]}.${kept.slice(1).join('')}`;
    const numStr = `${intPart}.${digits.join('')}`;
    return {
      prompt: `قرّب العدد $${numStr}$ إلى ${names[places]}.`,
      ans: { type: 'num', value: Number(resStr), show: resStr, ph: 'اكتب العدد بعد التقريب' },
      hints: [`انظر إلى الرقم التالي للمنزلة المطلوبة، وهو هنا ${digits[places]}.`, 'إذا كان 5 أو أكبر نضيف 1 للمنزلة، وإذا كان 4 أو أقل تبقى كما هي.'],
      solution: [`الرقم التالي للمنزلة المطلوبة هو ${digits[places]} ${digits[places] >= 5 ? '≥ 5 فنضيف 1' : '≤ 4 فيبقى الرقم كما هو'}.`, `الناتج: $${resStr}$`],
      why: 'النظر إلى آخر رقم في العدد بدل الرقم التالي مباشرة للمنزلة المطلوبة.'
    };
  }
});

// ---------- خصائص العمليات ----------
skill({
  id: 'real-props', name: 'خصائص العمليات على الأعداد الحقيقية', unit: U, lesson: 'u2-l3', levels: [1, 2],
  gen() {
    const a = rint(2, 9), b = rint(2, 9), c = rint(2, 9);
    const props = [
      [`${a} + ${b} = ${b} + ${a}`, 'الإبدال'], [`${a} \\times ${b} = ${b} \\times ${a}`, 'الإبدال'],
      [`(${a} + ${b}) + ${c} = ${a} + (${b} + ${c})`, 'التجميع'], [`(${a} \\times ${b}) \\times ${c} = ${a} \\times (${b} \\times ${c})`, 'التجميع'],
      [`${a} + 0 = ${a}`, 'العنصر المحايد'], [`${a} \\times 1 = ${a}`, 'العنصر المحايد'],
      [`${a} + (-${a}) = 0`, 'النظير'], [`${a} \\times \\frac{1}{${a}} = 1`, 'النظير'],
      [`${a}(${b} + ${c}) = ${a}(${b}) + ${a}(${c})`, 'التوزيع']
    ];
    const [e, name] = pick(props);
    const all = ['الإبدال', 'التجميع', 'العنصر المحايد', 'النظير', 'التوزيع'];
    return {
      prompt: `ما الخاصية المستخدمة في: $${e}$`,
      ans: mcq('t:' + name, all.filter(x => x !== name).map(x => 't:' + x)),
      hints: ['الإبدال: تغيير ترتيب العددين. التجميع: تغيير مكان الأقواس.', 'المحايد: لا يغيّر العدد (0 للجمع، 1 للضرب). النظير: يعطي المحايد.'],
      solution: [`الخاصية هي: ${name}.`]
    };
  }
});

skill({
  id: 'real-inverse', name: 'النظير الجمعي والضربي', unit: U, lesson: 'u2-l3',
  gen(lv) {
    const mult = Math.random() < 0.5;
    let n, d;
    if (lv === 1) { n = rnz(-12, 12); d = 1; }
    else { d = rint(2, 9); n = rnz(-9, 9); }
    const x = new Frac(n, d);
    const r = mult ? new Frac(x.d, x.n) : x.neg();
    return {
      prompt: `أوجد النظير ${mult ? 'الضربي' : 'الجمعي'} للعدد $${x.tex()}$.`,
      ans: { type: 'num', value: r, show: r.tex() },
      hints: mult ? ['النظير الضربي هو مقلوب العدد، وحاصل ضربهما = 1.', 'الإشارة لا تتغير في النظير الضربي.'] : ['النظير الجمعي هو العدد بعكس إشارته، ومجموعهما = 0.'],
      solution: mult ? [`مقلوب $${x.tex()}$ هو $${r.tex()}$`, `تحقق: $${x.tex()} \\times ${r.tex()} = 1$`] : [`نعكس الإشارة: $${r.tex()}$`, `تحقق: $${x.tex()} + (${r.tex()}) = 0$`],
      why: mult ? 'عكس الإشارة عند إيجاد النظير الضربي.' : 'قلب العدد عند إيجاد النظير الجمعي.'
    };
  }
});

// ---------- ترتيب العمليات ----------
skill({
  id: 'order-ops', name: 'ترتيب العمليات', unit: U, lesson: 'u2-l4', found: ['f-order', 'f-int'],
  gen(lv) {
    const T1 = [
      () => { const a = rint(1, 20), b = rint(2, 9), c = rint(2, 9); return [`${a} + ${b} \\times ${c}`, a + b * c, [`الضرب أولًا: $${b} \\times ${c} = ${b * c}$`, `ثم الجمع: $${a} + ${b * c} = ${a + b * c}$`]]; },
      () => { const c = rint(2, 9), q = rint(2, 9), b = c * q, a = rint(q, 30); return [`${a} - ${b} \\div ${c}`, a - q, [`القسمة أولًا: $${b} \\div ${c} = ${q}$`, `ثم الطرح: $${a} - ${q} = ${a - q}$`]]; },
      () => { const a = rint(2, 9), b = rint(2, 9), c = rint(1, 20); return [`${a} \\times ${b} - ${c}`, a * b - c, [`الضرب أولًا: $${a * b}$`, `ثم: $${a * b} - ${c} = ${a * b - c}$`]]; },
      () => { const a = rint(1, 15), b = rint(1, 15), c = rint(1, 15); return [`${a} - ${b} + ${c}`, a - b + c, ['الجمع والطرح لهما نفس الأولوية، نبدأ من اليسار.', `$${a} - ${b} = ${a - b}$ ثم $${a - b} + ${c} = ${a - b + c}$`]]; }
    ];
    const T2 = [
      () => { const a = rint(1, 9), b = rint(1, 9), c = rint(2, 6), d = rint(1, 20); return [`(${a} + ${b}) \\times ${c} - ${d}`, (a + b) * c - d, [`الأقواس: $${a + b}$`, `الضرب: $${a + b} \\times ${c} = ${(a + b) * c}$`, `الطرح: $${(a + b) * c - d}$`]]; },
      () => { const a = rint(10, 30), b = rint(2, 9), c = rint(1, 9), d = rint(2, 4); return [`${a} - (${b} - ${c}) \\times ${d}`, a - (b - c) * d, [`الأقواس: $${b - c}$`, `الضرب: $${paren(b - c)} \\times ${d} = ${(b - c) * d}$`, `الطرح: $${a} - ${paren((b - c) * d)} = ${a - (b - c) * d}$`]]; },
      () => { const a = rint(2, 9), b = rint(2, 6), c = rint(2, 6); return [`${a}^2 - ${b} \\times ${c}`, a * a - b * c, [`الأس: $${a}^2 = ${a * a}$`, `الضرب: $${b * c}$`, `الطرح: $${a * a - b * c}$`]]; },
      () => { const a = rint(1, 9), b = rint(-9, -1); return [`${a} - (${b})`, a - b, ['طرح عدد سالب يتحول إلى جمع.', `$${a} + ${-b} = ${a - b}$`]]; }
    ];
    const T3 = [
      () => { const p = rint(1, 4), q = rint(p + 1, 7), s = rint(2, 6), r = rint(1, s), t = rint(1, s); const res = new Frac(p, q).mul(new Frac(r + t, s)); return [`\\frac{${p}}{${q}}\\left(\\frac{${r}}{${s}} + \\frac{${t}}{${s}}\\right)`, res, [`الأقواس: $\\frac{${r + t}}{${s}}$`, `الضرب: $\\frac{${p}}{${q}} \\times \\frac{${r + t}}{${s}} = ${res.tex()}$`]]; },
      () => { const a = rint(2, 6), b = rint(1, 5), c = rint(1, 3); const num = a + b, den = c * (a + 1); const res = new Frac(num, den); return [`\\frac{${a} + ${b}}{${c}(${a} + 1)}`, res, [`البسط: $${num}$`, `المقام (الأقواس أولًا): $${c} \\times ${a + 1} = ${den}$`, `الناتج: $${res.tex()}$`]]; },
      () => { const a = rint(2, 5), b = rint(2, 4), c = rint(1, 3), d = isAssess() ? 2 : rint(2, 3), e = rint(1, 9); const v = e + a * (b + c) ** d; return [`${e} + ${a}(${b} + ${c})^${d}`, v, [`الأقواس: $${b + c}$`, `الأس: $${b + c}^${d} = ${(b + c) ** d}$`, `الضرب: $${a * (b + c) ** d}$`, `الجمع: $${v}$`]]; }
    ];
    const [e, v, sol] = pick(lv === 1 ? T1 : lv === 2 ? T2 : T3)();
    const val = v instanceof Frac ? v : new Frac(v, 1);
    return {
      prompt: `احسب مع مراعاة ترتيب العمليات: $${e}$`,
      ans: { type: 'num', value: val, show: val.tex() },
      hints: ['الترتيب: الأقواس ← الأسس ← الضرب والقسمة (من اليسار) ← الجمع والطرح (من اليسار).'],
      solution: sol,
      why: 'إجراء العمليات من اليسار إلى اليمين دون مراعاة الأولوية.'
    };
  }
});
