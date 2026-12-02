// مولدات أسئلة الوحدة السادسة: الهندسة المستوية والفراغية
import { skill, mcq, rint, pick, isAssess } from './gen-core.js';
import { FIG } from './figures.js';

const U = 'u6';
const PI = 3.14;
const r2 = x => Math.round(x * 100) / 100;
const piAns = (v, unit) => ({ type: 'num', value: r2(v), tol: 0.003, show: `${r2(v)}\\ ${unit}`, ph: 'استخدم π ≈ 3.14' });
const unitOf = u => ({ cm: '\\text{cm}', m: '\\text{m}' }[u]);

skill({
  id: 'geo-quad', name: 'مساحة ومحيط الأشكال الرباعية', unit: U, lesson: 'u6-l1', found: ['f-mult'],
  gen(lv) {
    const u = pick(['cm', 'm']), U1 = unitOf(u), U2 = `${U1}^2`;
    const shape = isAssess() ? 'square' : pick(lv === 1 ? ['square', 'rect'] : ['square', 'rect', 'para', 'rhombus', 'trap']);
    const reverse = lv === 3;
    if (shape === 'square') {
      const s = rint(2, 15);
      if (reverse) return { prompt: `مربع مساحته $${s * s}\\ ${U2}$ ، أوجد محيطه.`, visual: FIG.square('?'), ans: { type: 'num', value: 4 * s, show: `${4 * s}\\ ${U1}` }, hints: ['أوجد طول الضلع: $l = \\sqrt{A}$', 'ثم $P = 4l$'], solution: [`$l = \\sqrt{${s * s}} = ${s}$`, `$P = 4 \\times ${s} = ${4 * s}\\ ${U1}$`] };
      const askA = Math.random() < 0.5;
      return { prompt: `مربع طول ضلعه $${s}\\ ${U1}$ ، أوجد ${askA ? 'مساحته' : 'محيطه'}.`, visual: FIG.square(s), ans: { type: 'num', value: askA ? s * s : 4 * s, show: askA ? `${s * s}\\ ${U2}` : `${4 * s}\\ ${U1}` }, hints: [askA ? '$A = x^2$' : '$P = 4x$'], solution: [askA ? `$A = ${s}^2 = ${s * s}\\ ${U2}$` : `$P = 4 \\times ${s} = ${4 * s}\\ ${U1}$`], why: 'الخلط بين قانون المساحة وقانون المحيط.' };
    }
    if (shape === 'rect') {
      const L = rint(4, 20), Wd = rint(2, L - 1);
      if (reverse) return { prompt: `مستطيل مساحته $${L * Wd}\\ ${U2}$ وطوله $${L}\\ ${U1}$ ، أوجد محيطه.`, visual: FIG.rect(L, '?'), ans: { type: 'num', value: 2 * (L + Wd), show: `${2 * (L + Wd)}\\ ${U1}` }, hints: ['العرض = المساحة ÷ الطول.', '$P = 2(L + W)$'], solution: [`$W = ${L * Wd} \\div ${L} = ${Wd}$`, `$P = 2(${L} + ${Wd}) = ${2 * (L + Wd)}\\ ${U1}$`] };
      const askA = Math.random() < 0.5;
      return { prompt: `مستطيل طوله $${L}\\ ${U1}$ وعرضه $${Wd}\\ ${U1}$ ، أوجد ${askA ? 'مساحته' : 'محيطه'}.`, visual: FIG.rect(L, Wd), ans: { type: 'num', value: askA ? L * Wd : 2 * (L + Wd), show: askA ? `${L * Wd}\\ ${U2}` : `${2 * (L + Wd)}\\ ${U1}` }, hints: [askA ? '$A = L \\times W$' : '$P = 2(L + W)$'], solution: [askA ? `$A = ${L} \\times ${Wd} = ${L * Wd}\\ ${U2}$` : `$P = 2(${L} + ${Wd}) = ${2 * (L + Wd)}\\ ${U1}$`], why: 'حساب $P = L + W$ ونسيان الضرب في 2.' };
    }
    if (shape === 'para') {
      const b = rint(4, 16), h = rint(2, 10);
      return { prompt: `متوازي أضلاع طول قاعدته $${b}\\ ${U1}$ وارتفاعه المناظر لها $${h}\\ ${U1}$ ، أوجد مساحته.`, visual: FIG.parallelogram(b, h), ans: { type: 'num', value: b * h, show: `${b * h}\\ ${U2}` }, hints: ['$A = b \\times h$ حيث $h$ هو الارتفاع العمودي على القاعدة.'], solution: [`$A = ${b} \\times ${h} = ${b * h}\\ ${U2}$`], why: 'استخدام طول الضلع المائل بدل الارتفاع العمودي.' };
    }
    if (shape === 'rhombus') {
      const d1 = rint(2, 14), d2 = rint(2, 14) * 2;
      const askP = lv === 3;
      if (askP) { const l = rint(3, 15); return { prompt: `معين محيطه $${4 * l}\\ ${U1}$ ، أوجد طول ضلعه.`, visual: FIG.rhombus('', ''), ans: { type: 'num', value: l, show: `${l}\\ ${U1}` }, hints: ['أضلاع المعين الأربعة متساوية: $P = 4L$'], solution: [`$L = ${4 * l} \\div 4 = ${l}\\ ${U1}$`] }; }
      return { prompt: `معين طولا قطريه $${d1}\\ ${U1}$ و $${d2}\\ ${U1}$ ، أوجد مساحته.`, visual: FIG.rhombus(d1, d2), ans: { type: 'num', value: d1 * d2 / 2, show: `${d1 * d2 / 2}\\ ${U2}` }, hints: ['$A = \\frac{1}{2} \\times d_1 \\times d_2$'], solution: [`$A = \\frac{1}{2} \\times ${d1} \\times ${d2} = ${d1 * d2 / 2}\\ ${U2}$`], why: 'نسيان الضرب في $\\frac{1}{2}$.' };
    }
    const b1 = rint(6, 16), b2 = rint(2, b1 - 2), h = rint(2, 10) * (((b1 + b2) % 2) ? 2 : 1);
    return { prompt: `شبه منحرف طولا قاعدتيه $${b1}\\ ${U1}$ و $${b2}\\ ${U1}$ وارتفاعه $${h}\\ ${U1}$ ، أوجد مساحته.`, visual: FIG.trapezoid(b1, b2, h), ans: { type: 'num', value: (b1 + b2) * h / 2, show: `${(b1 + b2) * h / 2}\\ ${U2}` }, hints: ['$A = \\frac{1}{2}(b_1 + b_2) \\times h$', 'أو: القاعدة المتوسطة $m = \\frac{b_1 + b_2}{2}$ ثم $A = m \\times h$'], solution: [`$m = \\frac{${b1} + ${b2}}{2} = ${(b1 + b2) / 2}$`, `$A = ${(b1 + b2) / 2} \\times ${h} = ${(b1 + b2) * h / 2}\\ ${U2}$`], why: 'ضرب مجموع القاعدتين في الارتفاع دون القسمة على 2.' };
  }
});

skill({
  id: 'geo-tri-circle', name: 'المثلث والدائرة', unit: U, lesson: 'u6-l2', found: ['f-mult', 'f-dec'],
  gen(lv) {
    const u = pick(['cm', 'm']), U1 = unitOf(u), U2 = `${U1}^2`;
    if (Math.random() < 0.4) {
      const b = rint(3, 20), h = rint(2, 12) * (b % 2 ? 2 : 1);
      if (lv === 1 || Math.random() < 0.6) return { prompt: `مثلث طول قاعدته $${b}\\ ${U1}$ وارتفاعه $${h}\\ ${U1}$ ، أوجد مساحته.`, visual: FIG.triangle(b, h), ans: { type: 'num', value: b * h / 2, show: `${b * h / 2}\\ ${U2}` }, hints: ['$A = \\frac{1}{2} b h$'], solution: [`$A = \\frac{1}{2} \\times ${b} \\times ${h} = ${b * h / 2}\\ ${U2}$`], why: 'نسيان $\\frac{1}{2}$ في مساحة المثلث.' };
      const s = [rint(3, 12), rint(3, 12), rint(3, 12)].sort((a, c) => a - c); if (s[0] + s[1] <= s[2]) s[2] = s[0] + s[1] - 1;
      return { prompt: `مثلث أطوال أضلاعه $${s.join(',\\ ')}\\ ${U1}$ ، أوجد محيطه.`, ans: { type: 'num', value: s[0] + s[1] + s[2], show: `${s[0] + s[1] + s[2]}\\ ${U1}` }, hints: ['المحيط = مجموع أطوال الأضلاع.'], solution: [`$P = ${s.join(' + ')} = ${s[0] + s[1] + s[2]}\\ ${U1}$`] };
    }
    const r = rint(2, 20), useD = lv >= 2 && Math.random() < 0.5;
    const askA = Math.random() < 0.5;
    if (isAssess()) {
      // التقييم: الإجابة بدلالة π (بدون عمليات على الأعداد العشرية)
      const k = askA ? r * r : 2 * r, UU = askA ? U2 : U1;
      return {
        prompt: `دائرة ${useD ? `طول قطرها $${2 * r}\\ ${U1}$` : `نصف قطرها $${r}\\ ${U1}$`} ، أوجد ${askA ? 'مساحتها' : 'محيطها'}. اكتب الإجابة بدلالة $\\pi$.`,
        visual: FIG.circle(useD ? '' : r),
        ans: { type: 'expr', value: `${k}*π`, show: `${k}\\pi\\ ${UU}`, ph: 'مثال: 25π' },
        hints: [useD ? `نصف القطر = القطر ÷ 2 = ${r}` : (askA ? '$A = \\pi r^2$' : '$C = 2\\pi r$'), askA ? '$A = \\pi r^2$' : '$C = 2\\pi r$', 'اكتب الرمز π من لوحة الرموز ⌨ أو اكتب pi.'],
        solution: [useD ? `$r = ${2 * r} \\div 2 = ${r}$` : `$r = ${r}$`, askA ? `$A = \\pi \\times ${r}^2 = ${k}\\pi\\ ${U2}$` : `$C = 2 \\times \\pi \\times ${r} = ${k}\\pi\\ ${U1}$`],
        why: useD ? 'استخدام القطر مكان نصف القطر في القانون.' : 'الخلط بين $\\pi r^2$ و $2\\pi r$.'
      };
    }
    const v = askA ? PI * r * r : 2 * PI * r;
    return {
      prompt: `دائرة ${useD ? `طول قطرها $${2 * r}\\ ${U1}$` : `نصف قطرها $${r}\\ ${U1}$`} ، أوجد ${askA ? 'مساحتها' : 'محيطها'} (استخدم $\\pi \\approx 3.14$).`,
      visual: FIG.circle(useD ? '' : r),
      ans: piAns(v, askA ? U2 : U1),
      hints: [useD ? `نصف القطر = القطر ÷ 2 = ${r}` : (askA ? '$A = \\pi r^2$' : '$C = 2\\pi r$'), askA ? '$A = \\pi r^2$' : '$C = 2\\pi r$'],
      solution: [useD ? `$r = ${2 * r} \\div 2 = ${r}$` : `$r = ${r}$`, askA ? `$A = 3.14 \\times ${r}^2 = ${r2(v)}\\ ${U2}$` : `$C = 2 \\times 3.14 \\times ${r} = ${r2(v)}\\ ${U1}$`],
      why: useD ? 'استخدام القطر مكان نصف القطر في القانون.' : 'الخلط بين $\\pi r^2$ و $2\\pi r$.'
    };
  }
});

skill({
  id: 'geo-cube-cyl', name: 'المكعب ومتوازي المستطيلات والأسطوانة', unit: U, lesson: 'u6-l3', found: ['f-mult', 'f-pow'],
  gen(lv) {
    const U1 = '\\text{cm}', U2 = `${U1}^2`, U3 = `${U1}^3`;
    const kind = isAssess() ? 'cube' : pick(lv === 1 ? ['cube', 'cuboid'] : ['cube', 'cuboid', 'cyl', 'cyl']);
    if (kind === 'cube') {
      const l = rint(2, 12);
      if (lv === 3) { const askV = isAssess() || Math.random() < 0.5; return askV ? { prompt: `مكعب حجمه $${l ** 3}\\ ${U3}$ ، أوجد طول حرفه.`, visual: FIG.cube('?'), ans: { type: 'num', value: l, show: `${l}\\ ${U1}` }, hints: ['$l = \\sqrt[3]{V}$'], solution: [`$l = \\sqrt[3]{${l ** 3}} = ${l}\\ ${U1}$`] } : { prompt: `مكعب مساحته السطحية $${6 * l * l}\\ ${U2}$ ، أوجد طول حرفه.`, visual: FIG.cube('?'), ans: { type: 'num', value: l, show: `${l}\\ ${U1}` }, hints: ['$6l^2 = S.A$ ، اقسم على 6 ثم خذ الجذر التربيعي.'], solution: [`$l^2 = ${6 * l * l} \\div 6 = ${l * l}$`, `$l = ${l}\\ ${U1}$`] }; }
      const askV = isAssess() || Math.random() < 0.5;
      return { prompt: `مكعب طول حرفه $${l}\\ ${U1}$ ، أوجد ${askV ? 'حجمه' : 'مساحته السطحية'}.`, visual: FIG.cube(l), ans: { type: 'num', value: askV ? l ** 3 : 6 * l * l, show: askV ? `${l ** 3}\\ ${U3}` : `${6 * l * l}\\ ${U2}` }, hints: [askV ? '$V = l^3$' : '$S.A = 6l^2$ (ستة أوجه مربعة)'], solution: [askV ? `$V = ${l}^3 = ${l ** 3}\\ ${U3}$` : `$S.A = 6 \\times ${l}^2 = ${6 * l * l}\\ ${U2}$`], why: 'الخلط بين $l^3$ و $3l$ أو بين $6l^2$ و $(6l)^2$.' };
    }
    if (kind === 'cuboid') {
      const l = rint(3, 12), w = rint(2, 8), h = rint(2, 8);
      const askV = Math.random() < 0.5;
      const sa = 2 * (l * w + l * h + w * h);
      return { prompt: `متوازي مستطيلات أبعاده $${l}\\ ${U1}$ ، $${w}\\ ${U1}$ ، $${h}\\ ${U1}$ ، أوجد ${askV ? 'حجمه' : 'مساحته السطحية'}.`, visual: FIG.cuboid(l, w, h), ans: { type: 'num', value: askV ? l * w * h : sa, show: askV ? `${l * w * h}\\ ${U3}` : `${sa}\\ ${U2}` }, hints: [askV ? '$V = l \\times w \\times h$' : '$S.A = 2(lw + lh + wh)$'], solution: [askV ? `$V = ${l} \\times ${w} \\times ${h} = ${l * w * h}\\ ${U3}$` : `$S.A = 2(${l * w} + ${l * h} + ${w * h}) = ${sa}\\ ${U2}$`] };
    }
    const r = rint(2, 12), h = rint(3, 20);
    const askV = Math.random() < 0.5;
    const v = askV ? PI * r * r * h : 2 * PI * r * (h + r);
    return { prompt: `أسطوانة نصف قطرها $${r}\\ ${U1}$ وارتفاعها $${h}\\ ${U1}$ ، أوجد ${askV ? 'حجمها' : 'مساحتها السطحية الكلية'} ($\\pi \\approx 3.14$).`, visual: FIG.cylinder(r, h), ans: piAns(v, askV ? U3 : U2), hints: [askV ? '$V = \\pi r^2 h$' : '$S.A = 2\\pi r(h + r)$'], solution: [askV ? `$V = 3.14 \\times ${r}^2 \\times ${h} = ${r2(v)}\\ ${U3}$` : `$S.A = 2 \\times 3.14 \\times ${r}(${h} + ${r}) = ${r2(v)}\\ ${U2}$`], why: 'نسيان تربيع نصف القطر في الحجم.' };
  }
});

skill({
  id: 'geo-cone-sphere', name: 'المخروط والكرة والبيضاوي', unit: U, lesson: 'u6-l4', found: ['f-pow', 'f-dec'], levels: [2, 3],
  gen(lv) {
    const U1 = '\\text{cm}', U2 = `${U1}^2`, U3 = `${U1}^3`;
    const kind = isAssess() ? 'sphere' : pick(['cone', 'sphere', 'ell']);
    if (kind === 'cone') {
      const [r, h, l] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 5, 13]]);
      const askV = Math.random() < 0.5;
      const v = askV ? PI * r * r * h / 3 : PI * r * (l + r);
      return { prompt: `مخروط دائري قائم نصف قطر قاعدته $${r}\\ ${U1}$ وارتفاعه $${h}\\ ${U1}$ وطول مولده $${l}\\ ${U1}$ ، أوجد ${askV ? 'حجمه' : 'مساحته السطحية الكلية'} ($\\pi \\approx 3.14$).`, visual: FIG.cone(r, h, l), ans: piAns(v, askV ? U3 : U2), hints: [askV ? '$V = \\frac{1}{3}\\pi r^2 h$ (يستخدم الارتفاع)' : '$S.A = \\pi r(l + r)$ (يستخدم المولد)'], solution: [askV ? `$V = \\frac{1}{3} \\times 3.14 \\times ${r}^2 \\times ${h} = ${r2(v)}\\ ${U3}$` : `$S.A = 3.14 \\times ${r}(${l} + ${r}) = ${r2(v)}\\ ${U2}$`], why: 'استخدام المولد $l$ في قانون الحجم بدل الارتفاع $h$.' };
    }
    if (kind === 'sphere' && isAssess()) {
      // التقييم: حجم الكرة بدلالة π، ونصف القطر من مضاعفات 3 ليكون المعامل عددًا صحيحًا
      const r = pick([3, 6, 9, 12]), k = 4 * r ** 3 / 3;
      return { prompt: `كرة نصف قطرها $${r}\\ ${U1}$ ، أوجد حجمها. اكتب الإجابة بدلالة $\\pi$.`, visual: FIG.sphere(r), ans: { type: 'expr', value: `${k}*π`, show: `${k}\\pi\\ ${U3}`, ph: 'مثال: 36π' }, hints: ['$V = \\frac{4}{3}\\pi r^3$', `$${r}^3 = ${r ** 3}$ ، ثم اضرب في $\\frac{4}{3}$`, 'اكتب الرمز π من لوحة الرموز ⌨ أو اكتب pi.'], solution: [`$V = \\frac{4}{3} \\times \\pi \\times ${r}^3 = \\frac{4}{3} \\times ${r ** 3}\\pi = ${k}\\pi\\ ${U3}$`], why: 'الخلط بين $r^2$ و $r^3$، أو نسيان الضرب في $\\frac{4}{3}$.' };
    }
    if (kind === 'sphere') {
      const r = rint(2, 15), askV = Math.random() < 0.5;
      const v = askV ? 4 / 3 * PI * r ** 3 : 4 * PI * r * r;
      return { prompt: `كرة نصف قطرها $${r}\\ ${U1}$ ، أوجد ${askV ? 'حجمها' : 'مساحتها السطحية'} ($\\pi \\approx 3.14$).`, visual: FIG.sphere(r), ans: piAns(v, askV ? U3 : U2), hints: [askV ? '$V = \\frac{4}{3}\\pi r^3$' : '$S.A = 4\\pi r^2$'], solution: [askV ? `$V = \\frac{4}{3} \\times 3.14 \\times ${r}^3 = ${r2(v)}\\ ${U3}$` : `$S.A = 4 \\times 3.14 \\times ${r}^2 = ${r2(v)}\\ ${U2}$`], why: 'الخلط بين $r^2$ (المساحة) و $r^3$ (الحجم).' };
    }
    const a = rint(3, 12), b = rint(2, a), c = rint(1, b);
    const v = 4 / 3 * PI * a * b * c;
    return { prompt: `بيضاوي أنصاف أقطاره $a = ${a}$ ، $b = ${b}$ ، $c = ${c}$ (بالسنتيمتر)، أوجد حجمه ($\\pi \\approx 3.14$).`, visual: FIG.ellipsoid(a, b, c), ans: piAns(v, U3), hints: ['$V = \\frac{4}{3}\\pi abc$', 'لاحظ: الكرة حالة خاصة عندما $a = b = c = r$.'], solution: [`$V = \\frac{4}{3} \\times 3.14 \\times ${a} \\times ${b} \\times ${c} = ${r2(v)}\\ ${U3}$`] };
  }
});
