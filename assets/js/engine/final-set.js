// تدريب «تدرب على الاختبار النهائي»: 35 سؤالًا بشكل الاختبار النهائي (30 اختيار من ثلاثة + 5 صح أو خطأ)
// كل سؤال يُولَّد بقيم جديدة في كل مرة. كل خانة في SLOTS / TF_SLOTS تنتج سؤالًا واحدًا من موضوعها.
import { SKILLS, polyTex, polyAdd, polyEval, setTex, inter, union, minus, matTex, detTex, det2 } from './gen-core.js';
import { FIG } from './figures.js';
import { rint, pick, shuffle, sample, uid } from '../core/util.js';

export const FINAL_TITLE = 'تدرب على الاختبار النهائي';
export const FINAL_TOPICS = [
  ['المجموعات', 'أنواع المجموعات، التقاطع، الفرق، المجموعات العددية'],
  ['الأعداد النسبية والحقيقية', 'ضرب الكسور وطرحها، النظير الجمعي، العنصر المحايد'],
  ['كثيرات الحدود', 'الدرجة والمعامل الرئيسي، الجمع، الضرب في عدد، التعويض، التحليل'],
  ['المصفوفات والمحددات', 'الرتبة، قيمة العنصر، الأنواع، الجمع والضرب في عدد، المحدد 2×2'],
  ['المعادلات', 'الدرجة الأولى، الدرجة الثانية، نوع الحل بالمميز'],
  ['الهندسة', 'مساحة المربع، محيط المستطيل، مساحة المثلث، محيط الدائرة']
];

// ===== أدوات =====
const byNum = (a, b) => a - b;
const nums = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const frac = (n, d) => `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;

/** ثلاثة خيارات: الصحيح وأول مشتتين مختلفين عنه وعن بعضهما */
function three(correct, distractors) {
  const wrong = [...new Set(distractors.map(String))].filter(d => d !== String(correct)).slice(0, 2);
  const options = shuffle([String(correct), ...wrong]);
  return { type: 'mcq', options, correct: options.indexOf(String(correct)) };
}
const threeText = (correct, distractors) => three('t:' + correct, distractors.map(d => 't:' + d));

/** سؤال من قائمة مفاهيم: [السؤال، الإجابة، [مشتتان], التوضيح] */
function concept(skill, list, hint) {
  const [prompt, correct, wrong, why] = pick(list);
  return { skill, prompt, ans: threeText(correct, wrong), hints: [hint], solution: [why] };
}

// ===== المجموعات =====
function setTypeByExample() {
  return concept('set-types', [
    ['مجموعة أيام الأسبوع هي مجموعة:', 'منتهية', ['خالية', 'غير منتهية'], 'عدد أيام الأسبوع 7، أي أن عناصرها محدودة، فهي منتهية.'],
    ['مجموعة الأعداد الطبيعية الزوجية هي مجموعة:', 'غير منتهية', ['منتهية', 'خالية'], 'الأعداد الزوجية $2, 4, 6, \\dots$ لا تتوقف، فهي غير منتهية.'],
    ['المجموعة $\\{0\\}$ هي مجموعة:', 'وحيدة العنصر', ['خالية', 'غير منتهية'], 'فيها عنصر واحد هو الصفر، فهي وحيدة العنصر وليست خالية.'],
    ['مجموعة الأعداد الطبيعية المحصورة بين 6 و 7 هي مجموعة:', 'خالية', ['وحيدة العنصر', 'غير منتهية'], 'لا يوجد عدد طبيعي بين 6 و 7، فهي خالية $\\phi$.'],
    ['مجموعة الأعداد الطبيعية المحصورة بين 4 و 6 هي مجموعة:', 'وحيدة العنصر', ['خالية', 'غير منتهية'], 'العدد الوحيد بينهما هو 5، فهي وحيدة العنصر $\\{5\\}$.'],
    ['مجموعة حروف اللغة العربية هي مجموعة:', 'منتهية', ['غير منتهية', 'وحيدة العنصر'], 'عدد الحروف محدود (28 حرفًا)، فهي منتهية.']
  ], 'اسأل نفسك: كم عنصرًا في المجموعة؟ لا شيء، أو واحد، أو عدد محدود، أو لا تنتهي؟');
}
function setTypeByMeaning() {
  return concept('set-types', [
    ['المجموعة التي فيها عنصر واحد فقط تسمى:', 'وحيدة العنصر', ['الشاملة', 'الخالية'], 'المجموعة المكونة من عنصر واحد تسمى وحيدة العنصر.'],
    ['المجموعة التي لا يمكن عد جميع عناصرها لأنها لا تتوقف تسمى:', 'غير المنتهية', ['المنتهية', 'وحيدة العنصر'], 'إذا كان عدد العناصر غير محدود فالمجموعة غير منتهية.'],
    ['يرمز للمجموعة الشاملة بالرمز:', 'U', ['φ', 'R'], 'المجموعة الشاملة رمزها $U$، والخالية رمزها $\\phi$.'],
    ['يرمز للمجموعة الخالية بالرمز:', 'φ', ['U', '{0}'], 'الخالية رمزها $\\phi$ أو $\\{\\}$، أما $\\{0\\}$ ففيها عنصر واحد.'],
    ['ندرس طلاب شعبة كاملة، فمجموعة كل طلاب الشعبة هي المجموعة:', 'الشاملة', ['الخالية', 'وحيدة العنصر'], 'المجموعة الشاملة تضم كل ما ندرسه، وهو هنا جميع طلاب الشعبة.']
  ], 'تذكّر: الخالية $\\phi$، والشاملة $U$، ووحيدة العنصر، والمنتهية، وغير المنتهية.');
}
const NUMSETS = [['الطبيعية', '\\mathbb{N}'], ['الكلية', '\\mathbb{W}'], ['النسبية', '\\mathbb{Q}'], ['الحقيقية', '\\mathbb{R}']];
function numsetSymbol() {
  const [name, sym] = pick(NUMSETS);
  return {
    skill: 'numsets', prompt: `يُرمز لمجموعة الأعداد ${name} بالرمز:`,
    ans: three(sym, shuffle(['\\mathbb{Z}', ...NUMSETS.map(n => n[1])])),
    hints: ['الترتيب من الأصغر إلى الأكبر: $\\mathbb{N}, \\mathbb{W}, \\mathbb{Z}, \\mathbb{Q}, \\mathbb{R}$'],
    solution: ['$\\mathbb{N}$ الطبيعية، $\\mathbb{W}$ الكلية، $\\mathbb{Z}$ الصحيحة، $\\mathbb{Q}$ النسبية، $\\mathbb{R}$ الحقيقية.', `إذن رمز الأعداد ${name} هو $${sym}$`]
  };
}
function numsetClassify() {
  const n = rint(2, 9), p = pick([2, 3, 7, 11]), [a, b] = pick([[1, 2], [2, 3], [3, 4], [2, 5]]);
  const [prompt, ok, bad, why] = pick([
    ['أي الأعداد التالية عدد طبيعي؟', `${n}`, [`-${n}`, frac(a, b)], `الأعداد الطبيعية هي $1, 2, 3, \\dots$ ومنها ${n}.`],
    ['أي الأعداد التالية عدد صحيح؟', `-${n}`, [frac(a, b), `\\sqrt{${p}}`], `الأعداد الصحيحة تشمل السالبة بدون كسور، ومنها $-${n}$.`],
    ['أي الأعداد التالية عدد غير نسبي؟', `\\sqrt{${p}}`, [frac(a, b), `-${n}`], `${p} ليس مربعًا كاملًا، لذلك لا يمكن كتابة $\\sqrt{${p}}$ على صورة كسر.`],
    ['أي الأعداد التالية عدد نسبي وليس صحيحًا؟', frac(a, b), [`${n}`, `\\sqrt{${p}}`], `$${frac(a, b)}$ كسر، فهو نسبي، وليس عددًا صحيحًا.`]
  ]);
  return {
    skill: 'numsets', prompt, ans: three(ok, bad),
    hints: ['الطبيعية تبدأ من 1، والكلية من 0، والصحيحة تضيف السالبة، والنسبية تضيف الكسور.'], solution: [why]
  };
}
/** مجموعتان بينهما عنصران مشتركان */
function twoSets(na, nb) {
  const all = sample(nums(1, 9), na + nb - 2), common = all.slice(0, 2);
  return [[...common, ...all.slice(2, na)].sort(byNum), [...common, ...all.slice(na)].sort(byNum)];
}
function setIntersection() {
  const [A, B] = twoSets(4, 4);
  return {
    skill: 'set-int', prompt: `إذا كانت $A = ${setTex(A)}$ و $B = ${setTex(B)}$ فإن $A \\cap B$ تساوي:`,
    ans: three(setTex(inter(A, B)), shuffle([setTex(union(A, B)), setTex(minus(A, B)), setTex(minus(B, A))])),
    hints: ['التقاطع: العناصر المشتركة بين المجموعتين فقط.'],
    solution: ['نبحث عن العناصر الموجودة في $A$ وفي $B$ معًا.', `$A \\cap B = ${setTex(inter(A, B))}$`],
    why: 'لا تخلط بين التقاطع $\\cap$ (المشترك فقط) والاتحاد $\\cup$ (كل العناصر).'
  };
}
function setDifference() {
  const [A, B] = twoSets(4, 3);
  return {
    skill: 'set-diff', prompt: `إذا كانت $A = ${setTex(A)}$ و $B = ${setTex(B)}$ فإن $A - B$ تساوي:`,
    ans: three(setTex(minus(A, B)), shuffle([setTex(inter(A, B)), setTex(minus(B, A)), setTex(union(A, B))])),
    hints: ['$A - B$: عناصر $A$ بعد حذف ما هو موجود في $B$.'],
    solution: [`العناصر المشتركة هي $${setTex(inter(A, B))}$`, `نحذفها من $A$ فيبقى: $A - B = ${setTex(minus(A, B))}$`],
    why: 'الترتيب مهم: $A - B$ لا تساوي $B - A$.'
  };
}

// ===== الأعداد النسبية والحقيقية =====
function additiveInverse() {
  const n = pick([-3, -4, -5, -6, -7, 2, 3, 4, 5, 6, 9]), abs = Math.abs(n);
  return {
    skill: 'real-inverse', prompt: `النظير الجمعي للعدد $${n}$ هو:`,
    ans: three(-n, [n, frac(Math.sign(n), abs)]),
    hints: ['النظير الجمعي يعكس الإشارة فقط، ومجموع العدد ونظيره يساوي صفرًا.'],
    solution: [`نعكس الإشارة: النظير الجمعي هو $${-n}$`, `التحقق: $${n} + (${-n}) = 0$`],
    why: 'قلب العدد يعطي النظير الضربي وليس الجمعي.'
  };
}
function fractionProduct() {
  const [a, c] = sample([2, 3, 4, 5, 7], 2), [b, d] = sample([3, 5, 7, 9].filter(x => x !== a && x !== c), 2);
  const n = a * c, m = b * d;
  // المشتتات مختلفة القيمة عن الإجابة: ضرب تبادلي، وجمع، وبسط خاطئ
  const wrong = [[a * d, b * c], [a + c, b + d], [a + c, m]].filter(([x, y]) => x * m !== n * y);
  return {
    skill: 'frac-mul', prompt: `ناتج $${frac(a, b)} \\times ${frac(c, d)}$ يساوي:`,
    ans: three(frac(n, m), wrong.map(([x, y]) => frac(x, y))),
    hints: ['البسط في البسط، والمقام في المقام.'],
    solution: [`$\\frac{${a} \\times ${c}}{${b} \\times ${d}} = ${frac(n, m)}$`],
    why: 'الضرب التبادلي (المقص) لا يُستخدم في ضرب الكسور.'
  };
}
function fractionDifference() {
  const d = pick([7, 9, 11, 13]), [a, b] = sample(nums(1, d - 1), 2);
  return {
    skill: 'frac-add', prompt: `ناتج $${frac(a, d)} - ${frac(b, d)}$ يساوي:`,
    ans: three(frac(a - b, d), [frac(b - a, d), frac(a + b, d)]),
    hints: ['المقامان متساويان: اطرح البسطين واكتب المقام نفسه.'],
    solution: [`$\\frac{${a} - ${b}}{${d}} = ${frac(a - b, d)}$`],
    why: 'انتبه للإشارة: إذا كان البسط الأول أصغر من الثاني فالناتج سالب.'
  };
}

// ===== كثيرات الحدود =====
/** كثيرة حدود من ثلاثة حدود بترتيب مخلوط */
function mixedPoly() {
  const deg = rint(3, 6), mid = rint(1, deg - 1);
  const [lead, m, c] = sample([2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== deg), 3);
  const one = (k, e) => polyTex([k, ...Array(e).fill(0)]);
  return { deg, mid, lead, m, c, tex: shuffle([one(lead, deg), one(m, mid), String(c)]).join(' + ') };
}
function polyDegree() {
  const p = mixedPoly();
  return {
    skill: 'poly-info', prompt: `درجة كثيرة الحدود $${p.tex}$ هي:`,
    ans: three(p.deg, [p.lead, p.mid, p.c]),
    hints: ['الدرجة هي أكبر أس للمتغير $x$.'],
    solution: [`الأسس هي ${p.deg} و ${p.mid} و 0، وأكبرها ${p.deg}.`, `إذن الدرجة $= ${p.deg}$`],
    why: 'الدرجة هي الأس وليست العدد المضروب في $x$.'
  };
}
function polyLeading() {
  const p = mixedPoly();
  return {
    skill: 'poly-info', prompt: `المعامل الرئيسي لكثيرة الحدود $${p.tex}$ هو:`,
    ans: three(p.lead, shuffle([p.m, p.c, p.deg])),
    hints: ['المعامل الرئيسي هو العدد المضروب في الحد ذي الأس الأكبر.'],
    solution: [`الحد ذو الأس الأكبر هو $${polyTex([p.lead, ...Array(p.deg).fill(0)])}$`, `معامله $${p.lead}$`],
    why: 'لا تعتمد على ترتيب الكتابة: ابحث عن أكبر أس أولًا.'
  };
}
function polySum() {
  const P = [rint(3, 6), rint(1, 6), rint(1, 6)], Q = [rint(1, 4), rint(1, 6), rint(1, 6)], S = polyAdd(P, Q);
  return {
    skill: 'poly-addsub', prompt: `ناتج $(${polyTex(P)}) + (${polyTex(Q)})$ يساوي:`,
    ans: three(polyTex(S), shuffle([polyTex([S[0], 0, S[1], S[2]]), polyTex([S[0], 0, 0, S[1], S[2]]), polyTex([S[0], S[1], P[2] * Q[2] + S[2]])])),
    hints: ['اجمع معاملات الحدود المتشابهة، والأسس تبقى كما هي.'],
    solution: [`$(${P[0]} + ${Q[0]})x^2 + (${P[1]} + ${Q[1]})x + (${P[2]} + ${Q[2]})$`, `$= ${polyTex(S)}$`],
    why: 'عند الجمع لا نجمع الأسس، نجمع المعاملات فقط.'
  };
}
function polyScalar() {
  const k = pick([2, 3, 4, 6]), a = rint(2, 6), b = rint(2, 9);
  return {
    skill: 'poly-scalar', prompt: `ناتج $${k}(${polyTex([a, 0, b])})$ يساوي:`,
    ans: three(polyTex([k * a, 0, k * b]), [polyTex([k * a, 0, b]), polyTex([k + a, 0, k + b]), polyTex([a, 0, k * b])]),
    hints: ['وزّع العدد على كل حد داخل القوس.'],
    solution: [`$${k} \\times ${a}x^2 + ${k} \\times ${b}$`, `$= ${polyTex([k * a, 0, k * b])}$`],
    why: 'العدد يُضرب في كل الحدود وليس في الحد الأول فقط.'
  };
}
function polyValue() {
  const x = rint(2, 5), b = rint(1, 9), P = pick([[rint(2, 5), b], [1, 0, b]]);
  const v = polyEval(P, x), square = P.length === 3;
  return {
    skill: 'poly-eval', prompt: `قيمة $${polyTex(P)}$ عند $x = ${x}$ تساوي:`,
    ans: three(v, square ? [2 * x + b, v - b, v + 1] : [P[0] + x + b, v - b, v + 1]),
    hints: [`ضع $${x}$ مكان $x$ ثم احسب.`],
    solution: [square ? `$(${x})^2 + ${b} = ${x * x} + ${b}$` : `$${P[0]}(${x}) + ${b} = ${P[0] * x} + ${b}$`, `$= ${v}$`],
    why: square ? `$${x}^2$ تعني $${x} \\times ${x}$ وليس $${x} \\times 2$.` : 'الضرب قبل الجمع.'
  };
}
const factors = (m, n) => `(${polyTex([1, m])})(${polyTex([1, n])})`;
function factorSquares() {
  const k = pick([2, 3, 4, 5, 7, 8, 9]);
  return {
    skill: 'fact-dos', prompt: `تحليل $x^2 - ${k * k}$ هو:`,
    ans: three(factors(k, -k), [factors(-k, -k), factors(k, k)]),
    hints: ['فرق مربعين: $x^2 - y^2 = (x + y)(x - y)$'],
    solution: [`$${k * k} = ${k}^2$ إذن $x^2 - ${k}^2$`, `$= ${factors(k, -k)}$`],
    why: 'في فرق المربعين يكون أحد القوسين جمعًا والآخر طرحًا.'
  };
}
function factorTrinomial() {
  const [p, q] = sample(nums(1, 6), 2), [m, n] = pick([[p, q], [-p, -q], [p, -q]]);
  return {
    skill: 'fact-tri', prompt: `تحليل $${polyTex([1, m + n, m * n])}$ هو:`,
    ans: three(factors(m, n), shuffle([factors(-m, -n), factors(m, -n), factors(-m, n)])),
    hints: [`ابحث عن عددين حاصل ضربهما $${m * n}$ ومجموعهما $${m + n}$`],
    solution: [`العددان هما $${m}$ و $${n}$: الضرب $${m * n}$ والمجموع $${m + n}$`, `$= ${factors(m, n)}$`],
    why: 'تحقق دائمًا من الإشارات بفك القوسين.'
  };
}

// ===== المصفوفات والمحددات =====
const mat = (r, c) => { const v = sample(nums(1, 9), r * c); return nums(0, r - 1).map(i => v.slice(i * c, (i + 1) * c)); };
function matrixElement() {
  const [r, c] = pick([[2, 3], [3, 2]]), M = mat(r, c), [i, j] = pick([[0, 1], [1, 0], [r - 1, c - 1]]);
  const others = shuffle(M.flat().filter(x => x !== M[i][j]));
  return {
    skill: 'mat-order', prompt: `إذا كانت $A = ${matTex(M)}$ فإن قيمة العنصر $a_{${i + 1}${j + 1}}$ هي:`,
    ans: three(M[i][j], [M[j]?.[i] ?? others[0], ...others]),
    hints: ['الرقم الأول للصف، والثاني للعمود.'],
    solution: [`الصف ${i + 1} والعمود ${j + 1}`, `$a_{${i + 1}${j + 1}} = ${M[i][j]}$`],
    why: 'الصف أولًا ثم العمود، وليس العكس.'
  };
}
function matrixOrder() {
  const [r, c] = pick([[3, 2], [1, 3], [3, 1], [1, 2], [2, 1], [2, 4]]);
  return {
    skill: 'mat-order', prompt: `رتبة المصفوفة $${matTex(mat(r, c))}$ هي:`,
    ans: three(`${r} \\times ${c}`, [`${c} \\times ${r}`, `${Math.max(r, c)} \\times ${Math.max(r, c)}`]),
    hints: ['الرتبة = عدد الصفوف × عدد الأعمدة.'],
    solution: [`عدد الصفوف ${r}، وعدد الأعمدة ${c}`, `الرتبة $${r} \\times ${c}$`],
    why: 'نكتب عدد الصفوف أولًا.'
  };
}
function matrixScalar() {
  const k = pick([2, 3, 4, 5]), M = mat(2, 2), map = f => matTex(M.map((row, i) => row.map((x, j) => f(x, i, j))));
  return {
    skill: 'mat-scalar', prompt: `إذا كانت $A = ${matTex(M)}$ فإن $${k}A$ تساوي:`,
    ans: three(map(x => k * x), [map((x, i) => (i === 0 ? k * x : x)), map(x => k + x)]),
    hints: ['اضرب العدد في كل عناصر المصفوفة.'],
    solution: [`نضرب كل عنصر في ${k}`, `$${k}A = ${map(x => k * x)}$`],
    why: 'العدد يُضرب في جميع الصفوف وليس في الصف الأول فقط.'
  };
}
function determinant() {
  let M, d;
  do { M = [[rint(2, 7), rint(1, 4)], [rint(1, 5), rint(2, 6)]]; d = det2(M); } while (d === 0);
  const [[a, b], [c, e]] = M;
  return {
    skill: 'det2', prompt: `قيمة المحدد $${detTex(M)}$ تساوي:`,
    ans: three(d, [a * e + b * c, -d]),
    hints: ['$\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix} = ad - bc$'],
    solution: [`$(${a} \\times ${e}) - (${b} \\times ${c})$`, `$= ${a * e} - ${b * c} = ${d}$`],
    why: 'نطرح حاصل ضرب القطر الآخر، ولا نجمعه.'
  };
}
const MAT_NAMES = ['صفية', 'عمودية', 'صفرية', 'قطرية', 'وحدة'];
function matrixName() {
  const [a, b, c] = sample(nums(2, 9), 3);
  const [M, name, why] = pick([
    [[[a, b, c]], 'صفية', 'فيها صف واحد فقط.'],
    [[[a], [b], [c]], 'عمودية', 'فيها عمود واحد فقط.'],
    [[[0, 0, 0], [0, 0, 0]], 'صفرية', 'جميع عناصرها أصفار.'],
    [[[a, 0], [0, b]], 'قطرية', 'كل العناصر أصفار ما عدا القطر الرئيسي.'],
    [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], 'وحدة', 'القطر الرئيسي كله 1 وبقية العناصر أصفار.']
  ]);
  // مصفوفة الوحدة قطرية أيضًا، فلا تظهر «قطرية» معها كخيار
  const wrong = MAT_NAMES.filter(n => n !== name && !(name === 'وحدة' && n === 'قطرية'));
  return {
    skill: 'mat-types', prompt: `المصفوفة $${matTex(M)}$ تسمى مصفوفة:`, ans: threeText(name, shuffle(wrong)),
    hints: ['انظر إلى عدد الصفوف والأعمدة أولًا، ثم إلى أماكن الأصفار.'], solution: [why, `إذن هي مصفوفة ${name}.`]
  };
}
function matrixMeaning() {
  return concept('mat-types', [
    ['المصفوفة التي فيها صف واحد فقط تسمى مصفوفة:', 'صفية', ['عمودية', 'مربعة'], 'صف واحد = مصفوفة صفية.'],
    ['المصفوفة التي فيها عمود واحد فقط تسمى مصفوفة:', 'عمودية', ['صفية', 'مربعة'], 'عمود واحد = مصفوفة عمودية.'],
    ['مصفوفة الوحدة هي مصفوفة مربعة قطرها الرئيسي كله:', '1 وبقية عناصرها أصفار', ['0 وبقية عناصرها 1', '1 وبقية عناصرها 1'], 'في مصفوفة الوحدة القطر الرئيسي 1 وبقية العناصر أصفار.'],
    ['المصفوفة القطرية هي مصفوفة مربعة تكون أصفارها:', 'خارج القطر الرئيسي', ['على القطر الرئيسي', 'في الصف الأول فقط'], 'في المصفوفة القطرية كل ما هو خارج القطر الرئيسي يساوي صفرًا.']
  ], 'تذكّر أنواع المصفوفات: الصفية والعمودية والمربعة والصفرية والقطرية والوحدة.');
}
function matrixSquare() {
  const n = pick([2, 3]);
  return {
    skill: 'mat-types', prompt: 'أي الرتب التالية هي رتبة مصفوفة مربعة؟',
    ans: three(`${n} \\times ${n}`, shuffle([`${n} \\times ${n + 1}`, `${n + 1} \\times ${n}`, `1 \\times ${n}`])),
    hints: ['قارن عدد الصفوف بعدد الأعمدة.'],
    solution: [`في الرتبة $${n} \\times ${n}$ عدد الصفوف يساوي عدد الأعمدة، فهي مربعة.`]
  };
}

// ===== المعادلات =====
function linearEquation() {
  const a = pick([2, 4, 5, 6]), x = rint(2, 7), b = rint(1, 9), plus = Math.random() < 0.5, c = plus ? a * x + b : a * x - b;
  return {
    skill: 'eq-linear', prompt: `حل المعادلة $${polyTex([a, plus ? b : -b])} = ${c}$ هو:`,
    ans: three(`x = ${x}`, shuffle([`x = -${x}`, `x = ${x + 1}`, `x = ${x - 1}`])),
    hints: ['انقل العدد للطرف الآخر مع تغيير إشارته، ثم اقسم على معامل $x$.'],
    solution: [`$${a}x = ${c} ${plus ? '-' : '+'} ${b} = ${a * x}$`, `$x = \\frac{${a * x}}{${a}} = ${x}$`],
    why: 'عند نقل العدد إلى الطرف الآخر تتغير إشارته.'
  };
}
function squareEquation() {
  const k = rint(3, 9);
  return {
    skill: 'eq-quad', prompt: `حل المعادلة $x^2 = ${k * k}$ هو:`,
    ans: three(`\\{${k}, -${k}\\}`, shuffle([`\\{${k}, ${k}\\}`, `\\{${k * k}, -${k * k}\\}`, `\\{${2 * k}, -${2 * k}\\}`])),
    hints: ['خذ الجذر التربيعي للطرفين، ولا تنسَ الموجب والسالب.'],
    solution: [`$x = \\pm\\sqrt{${k * k}} = \\pm ${k}$`, `الحل $\\{${k}, -${k}\\}$`],
    why: `للمعادلة حلان لأن $(${k})^2 = (-${k})^2 = ${k * k}$`
  };
}
const SOLUTION_KINDS = ['حلان حقيقيان', 'حل حقيقي واحد', 'لا يوجد حل حقيقي'];
function discriminant() {
  const kind = rint(0, 2);
  let b, c;
  if (kind === 0) { const [p, q] = sample(nums(1, 5), 2); b = p + q; c = p * q; }
  if (kind === 1) { const k = rint(1, 5); b = 2 * k; c = k * k; }
  if (kind === 2) { b = pick([1, 3, 4]); c = Math.floor(b * b / 4) + rint(1, 3); }
  const D = b * b - 4 * c;
  return {
    skill: 'eq-disc', prompt: `باستخدام المميز، نوع حل المعادلة $${polyTex([1, b, c])} = 0$ هو:`,
    ans: threeText(SOLUTION_KINDS[kind], SOLUTION_KINDS),
    hints: ['المميز $\\Delta = b^2 - 4ac$: موجب = حلان، صفر = حل واحد، سالب = لا يوجد حل حقيقي.'],
    solution: [`$\\Delta = (${b})^2 - 4(1)(${c}) = ${b * b} - ${4 * c} = ${D}$`, `المميز ${D > 0 ? 'موجب' : D < 0 ? 'سالب' : 'يساوي صفرًا'}، إذن: ${SOLUTION_KINDS[kind]}.`]
  };
}

// ===== الهندسة =====
const cm = n => `${n}\\ \\text{cm}`, cm2 = n => `${n}\\ \\text{cm}^2`;
function squareArea() {
  const s = pick([3, 5, 6, 8, 9, 11]);
  return {
    skill: 'geo-quad', prompt: `مساحة المربع الذي طول ضلعه $${cm(s)}$ تساوي:`, visual: FIG.square(s),
    ans: three(cm2(s * s), [cm(4 * s), cm(s * s)]),
    hints: ['مساحة المربع = الضلع × الضلع، ووحدتها مربعة.'],
    solution: [`$A = ${s} \\times ${s} = ${cm2(s * s)}$`], why: 'وحدة المساحة $\\text{cm}^2$ ووحدة المحيط $\\text{cm}$.'
  };
}
function rectanglePerimeter() {
  const L = rint(6, 12), w = L - rint(2, 4), P = 2 * (L + w);
  return {
    skill: 'geo-quad', prompt: `مستطيل طوله $${cm(L)}$ وعرضه $${cm(w)}$ ، محيطه يساوي:`, visual: FIG.rect(L, w),
    ans: three(cm(P), [cm(L + w), cm(L * w), cm(P + 2)]),
    hints: ['المحيط $P = 2(L + W)$'],
    solution: [`$P = 2(${L} + ${w}) = 2 \\times ${L + w} = ${cm(P)}$`], why: 'لا تنسَ الضرب في 2، فللمستطيل طولان وعرضان.'
  };
}
function triangleArea() {
  const b = pick([4, 6, 10, 12]), h = rint(3, 9), A = b * h / 2;
  return {
    skill: 'geo-tri-circle', prompt: `مثلث قاعدته $${cm(b)}$ وارتفاعه $${cm(h)}$ ، مساحته تساوي:`, visual: FIG.triangle(b, h),
    ans: three(cm2(A), [cm2(b * h), cm2(b + h), cm2(A + 2)]),
    hints: ['المساحة $A = \\frac{1}{2} \\times$ القاعدة $\\times$ الارتفاع'],
    solution: [`$A = \\frac{1}{2} \\times ${b} \\times ${h} = ${cm2(A)}$`], why: 'لا تنسَ الضرب في نصف.'
  };
}
function circumference() {
  const r = rint(3, 9);
  return {
    skill: 'geo-tri-circle', prompt: `محيط الدائرة التي نصف قطرها $${cm(r)}$ يساوي:`, visual: FIG.circle(r),
    ans: three(cm(`${2 * r}\\pi`), [cm(`${r}\\pi`), cm(`${r * r}\\pi`)]),
    hints: ['المحيط $C = 2\\pi r$'],
    solution: [`$C = 2 \\times \\pi \\times ${r} = ${cm(`${2 * r}\\pi`)}$`], why: '$\\pi r^2$ هو قانون المساحة وليس المحيط.'
  };
}

// ===== صح أو خطأ =====
function trueFalse(skill, list) {
  const [text, ok, why] = pick(list);
  return {
    skill, prompt: `صح أم خطأ؟\n${text}`,
    ans: { type: 'mcq', options: ['t:صح', 't:خطأ'], correct: ok ? 0 : 1 },
    solution: [`العبارة ${ok ? 'صحيحة' : 'خاطئة'}.`, why]
  };
}
const TF_SLOTS = [
  () => trueFalse('exp-rules', [
    ['ناتج $x^2 \\cdot x^3$ يساوي $x^5$', true, 'عند الضرب نجمع الأسس: $2 + 3 = 5$'],
    ['ناتج $x^2 \\cdot x^4$ يساوي $x^8$', false, 'عند الضرب نجمع الأسس ولا نضربها، والصحيح $x^6$'],
    ['ناتج $2x \\cdot 3x$ يساوي $6x^2$', true, 'نضرب المعاملات $2 \\times 3 = 6$ ونجمع الأسس $1 + 1 = 2$'],
    ['ناتج $x^3 + x^3$ يساوي $x^6$', false, 'هذه عملية جمع، فنجمع المعاملات فقط، والصحيح $2x^3$']
  ]),
  () => trueFalse('mat-addsub', [
    ['يمكن جمع مصفوفة رتبتها $2 \\times 3$ مع مصفوفة رتبتها $3 \\times 2$', false, 'لا بد أن تكون للمصفوفتين الرتبة نفسها.'],
    ['يمكن طرح مصفوفتين رتبة كل منهما $3 \\times 3$', true, 'لهما الرتبة نفسها، فيمكن الطرح.'],
    ['عند جمع مصفوفتين نجمع العناصر المتناظرة', true, 'نجمع كل عنصر مع العنصر الذي في الموقع نفسه.'],
    ['ناتج جمع مصفوفتين رتبة كل منهما $2 \\times 2$ مصفوفة رتبتها $4 \\times 4$', false, 'الجمع لا يغير الرتبة، فالناتج رتبته $2 \\times 2$']
  ]),
  () => trueFalse('mat-types', [
    ['المصفوفة $\\begin{bmatrix} 7 \\\\ 2 \\end{bmatrix}$ مصفوفة عمودية', true, 'فيها عمود واحد فقط.'],
    ['المصفوفة $\\begin{bmatrix} 5 & 8 & 1 \\end{bmatrix}$ مصفوفة صفية', true, 'فيها صف واحد فقط.'],
    ['المصفوفة $\\begin{bmatrix} 6 \\\\ 9 \\end{bmatrix}$ مصفوفة صفية', false, 'فيها عمود واحد، فهي عمودية.'],
    ['المصفوفة $\\begin{bmatrix} 2 & 5 & 1 \\\\ 4 & 3 & 7 \\end{bmatrix}$ مصفوفة مربعة', false, 'عدد الصفوف 2 وعدد الأعمدة 3، فهي ليست مربعة.']
  ]),
  () => trueFalse('real-props', [
    ['الواحد هو العنصر المحايد في الضرب', true, 'لأن $a \\times 1 = a$'],
    ['الصفر هو العنصر المحايد في الجمع', true, 'لأن $a + 0 = a$'],
    ['الواحد هو العنصر المحايد في الجمع', false, 'المحايد في الجمع هو الصفر لأن $a + 0 = a$']
  ]),
  () => trueFalse('set-types', [
    ['المجموعة $\\{0\\}$ مجموعة خالية', false, 'فيها عنصر واحد هو الصفر، فهي وحيدة العنصر.'],
    ['المجموعة $\\{3, 6, 9\\}$ مجموعة منتهية', true, 'عدد عناصرها محدود وهو 3.'],
    ['إذا لم يوجد عنصر مشترك بين $A$ و $B$ فإن $A \\cap B = \\phi$', true, 'التقاطع هو العناصر المشتركة، وإذا لم توجد فالناتج المجموعة الخالية.'],
    ['مجموعة الأعداد الطبيعية مجموعة منتهية', false, 'الأعداد $1, 2, 3, \\dots$ لا تتوقف، فهي غير منتهية.']
  ])
];

const SLOTS = [
  setTypeByExample, setTypeByMeaning, numsetSymbol, numsetClassify, setIntersection, setDifference,
  additiveInverse, fractionProduct, fractionDifference,
  polyDegree, polyLeading, polySum, polyScalar, polyValue, factorSquares, factorTrinomial,
  matrixElement, matrixOrder, matrixScalar, determinant, matrixName, matrixMeaning, matrixSquare,
  linearEquation, squareEquation, discriminant,
  squareArea, rectanglePerimeter, triangleArea, circumference
];

function build(slot) {
  const q = slot(), S = SKILLS[q.skill];
  return {
    key: `final:${q.skill}:${uid()}`, src: 'gen', gen: { skill: q.skill, level: 1 },
    skillName: S.name, lesson: S.lesson, unit: S.unit, level: 1, hints: [], ...q,
    remake: () => build(slot) // «سؤال مشابه» يبقى على الموضوع نفسه وبالشكل نفسه
  };
}

/** نموذج كامل: أسئلة الاختيار بترتيب عشوائي، ثم صح أو خطأ في الآخر */
export function buildFinalSet() {
  return [...shuffle(SLOTS).map(build), ...shuffle(TF_SLOTS).map(build)];
}
export const FINAL_COUNT = SLOTS.length + TF_SLOTS.length;
