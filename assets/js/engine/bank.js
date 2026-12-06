// بنك الأسئلة: يجمع تمارين الحقيبة + المولدات + أسئلة المدرب المضافة
import { SKILLS, makeQ, setAssess, isAssess, skillAllowed, bookAllowed, skillTitle, skillWeight } from './gen-core.js';
import './gen-u1.js'; import './gen-u2.js'; import './gen-u3.js'; import './gen-u4.js'; import './gen-u5.js'; import './gen-u6.js'; import './gen-found.js';
import { BOOK } from '../../../content/bookbank.js';
import { shuffle, pick, LEVELS, LETTERS } from '../core/util.js';
import { getConfig } from '../core/config.js';

export { SKILLS, makeQ, setAssess, isAssess, skillAllowed, bookAllowed, skillTitle };

// تلميحات عامة لأسئلة الحقيبة (حسب المهارة)
const METHOD = {
  'numsets': ['تذكّر: N طبيعية {1,2,…}، W كلية {0,1,…}، Z صحيحة، Q نسبية، Q̄ غير نسبية، R حقيقية.'],
  'set-member': ['$\\in$ بين عنصر ومجموعة، و $\\subseteq$ بين مجموعتين.'],
  'set-types': ['$\\phi$ الخالية و $U$ الشاملة.'],
  'set-union': ['الاتحاد: كل العناصر دون تكرار.'], 'set-int': ['التقاطع: العناصر المشتركة فقط.'],
  'set-diff': ['$A - B$: عناصر $A$ بعد حذف المشترك مع $B$.'], 'set-comp': ['$\\bar{A} = U - A$'],
  'set-demorgan': ['متممة التقاطع = اتحاد المتممات، ومتممة الاتحاد = تقاطع المتممات.'], 'set-symdiff': ['$A \\oplus B$ = الاتحاد ناقص التقاطع.'],
  'frac-mul': ['بسط × بسط، مقام × مقام، ثم بسّط.'], 'frac-div': ['اضرب في مقلوب الكسر الثاني.'], 'frac-add': ['وحّد المقامات أولًا.'],
  'dec-addsub': ['حاذِ الفاصلة العشرية ووحّد الخانات.'], 'dec-mul': ['خانات الناتج = مجموع خانات العددين.'], 'dec-div': ['حوّل المقسوم عليه إلى عدد صحيح بالضرب في 10 أو 100.'],
  'dec-round': ['انظر للرقم التالي مباشرة للمنزلة المطلوبة.'], 'real-inverse': ['النظير الجمعي يعكس الإشارة، والضربي يقلب العدد.'], 'order-ops': ['الأقواس ← الأسس ← × ÷ ← + −'],
  'poly-info': ['رتّب الحدود تنازليًا حسب الأس.'], 'poly-addsub': ['اجمع الحدود المتشابهة، ووزّع السالب على كل القوس.'], 'poly-scalar': ['وزّع العدد على كل الحدود.'],
  'poly-mul': ['كل حد في القوس الأول × كل حد في الثاني.'], 'poly-eval': ['عوّض بالقيمة بين أقواس.'], 'poly-div': ['تحقق: الناتج × المقسوم عليه = المقسوم.'],
  'fact-gcf': ['استخرج القاسم المشترك الأكبر وأصغر أس.'], 'fact-dos': ['$x^2 - y^2 = (x - y)(x + y)$'], 'fact-tri': ['يمكنك التحقق من كل خيار بفك الأقواس.'], 'ratfrac': ['حلّل البسط والمقام ثم احذف العامل المشترك.'],
  'mat-order': ['الرتبة: الصفوف × الأعمدة. $a_{ij}$: الصف $i$ العمود $j$.'], 'mat-equal': ['العناصر المتناظرة متساوية.'], 'mat-addsub': ['اجمع/اطرح العناصر المتناظرة.'],
  'mat-mul': ['العنصر = صف × عمود.'], 'mat-scalar': ['اضرب/اقسم كل عنصر.'], 'mat-types': ['انظر للرتبة وعناصر القطر.'], 'det2': ['$ad - bc$'], 'det3': ['طريقة الأقطار.'], 'mat-inv': ['$A^{-1} = \\frac{1}{|A|}\\begin{bmatrix} d & -b \\\\ -c & a \\end{bmatrix}$'],
  'eq-linear': ['انقل الحدود مع تغيير الإشارة ثم اقسم.'], 'eq-quad': ['يمكنك التحقق بالتعويض بكل خيار في المعادلة.'], 'eq-disc': ['$\\Delta = 0$ ⇐ حل واحد.'], 'sys-matrix': ['عوّض الخيارات في المعادلتين.'], 'cramer2': ['$x = \\frac{D_x}{D}$'], 'cramer3': ['عوّض كل خيار في المعادلات الثلاث.'],
  'geo-cube-cyl': ['المكعب: $6l^2$ و $l^3$. الأسطوانة: $\\pi r^2 h$.'], 'geo-cone-sphere': ['الكرة: $4\\pi r^2$ و $\\frac{4}{3}\\pi r^3$. المخروط: $\\frac{1}{3}\\pi r^2 h$.']
};

/** تحويل تمرين من الحقيبة إلى سؤال قابل للعرض */
export function bookQ(entry, { shuffleOpts = true } = {}) {
  const [unit, n, page, skill, prompt, options, correct, alt = [], note] = entry;
  let order = options.map((_, i) => i);
  if (shuffleOpts) order = shuffle(order);
  const opts = order.map(i => options[i]);
  const S = SKILLS[skill];
  const okSet = [correct, ...alt];
  return {
    key: `book:${unit}:${n}`, id: `book:${unit}:${n}`, src: 'book', page, unit, n,
    skill, skillName: S ? skillTitle(S) : undefined, lesson: S?.lesson, level: 1, levelName: 'من الحقيبة',
    prompt, gen: S ? { skill, level: 2 } : null,
    ans: { type: 'mcq', options: opts, correct: order.indexOf(correct), alt: order.map((o, i) => (okSet.includes(o) && o !== correct ? i : -1)).filter(i => i >= 0) },
    hints: METHOD[skill] || [],
    solution: [`الخيار الصحيح هو (${LETTERS[order.indexOf(correct)]}). المهارة المطلوبة: ${S?.name || ''}.`, ...(METHOD[skill] || []).map(h => 'القاعدة: ' + h), ...(note ? [`ملاحظة: ${note}`] : []), 'لمراجعة الطريقة بالتفصيل جرّب «سؤال مشابه» أو افتح الدرس المرتبط.'],
    note
  };
}

export const BOOK_ALL = BOOK;
export function bookByUnit(unit) { return BOOK.filter(b => b[0] === unit && bookAllowed(b)); }
export function bookBySkills(skills) { return BOOK.filter(b => skills.includes(b[3]) && bookAllowed(b)); }

// أسئلة يضيفها المدرب من لوحة التحكم (اختيار من متعدد)
export function customQs() {
  return (getConfig().customQuestions || []).map(c => ({
    key: `custom:${c.id}`, id: `custom:${c.id}`, src: 'custom', unit: c.unit, skill: c.skill || null,
    skillName: SKILLS[c.skill]?.name || 'سؤال المدرب', lesson: c.lesson || SKILLS[c.skill]?.lesson || null,
    level: c.level || 2, levelName: LEVELS[c.level || 2], prompt: c.prompt,
    ans: { type: 'mcq', options: c.options.map(o => (o.startsWith('$') && o.endsWith('$') ? o.slice(1, -1) : 't:' + o)), correct: c.correct },
    hints: c.hint ? [c.hint] : [], solution: c.solution ? [c.solution] : []
  }));
}

export function skillsOfUnit(unit) { return Object.values(SKILLS).filter(s => s.unit === unit).map(s => s.id); }
export function skillsOfLesson(lesson) { return Object.values(SKILLS).filter(s => s.lesson === lesson).map(s => s.id); }

/**
 * يبني مجموعة أسئلة متنوعة
 * opts: {skills:[], units:[], count, levels:[1,2,3], includeBook:true, bookShare:0.3}
 */
export function buildSet({ skills = [], units = [], count = 10, levels = [1, 2, 3], includeBook = true, bookShare = 0.3, types = null } = {}) {
  let sk = skills.length ? skills : units.flatMap(skillsOfUnit);
  sk = sk.filter(s => SKILLS[s] && skillAllowed(s));
  if (!sk.length) return [];
  const out = [];
  if (includeBook) {
    let pool = BOOK.filter(b => sk.includes(b[3]) && bookAllowed(b) && (!units.length || units.includes(b[0])));
    pool = shuffle(pool).slice(0, Math.round(count * bookShare));
    pool.forEach(b => out.push(bookQ(b)));
    const cq = customQs().filter(q => (q.skill && sk.includes(q.skill)) || (units.length && units.includes(q.unit)));
    shuffle(cq).slice(0, Math.max(0, Math.round(count * 0.15))).forEach(q => out.push(q));
  }
  // توزيع عادل على المهارات
  const order = shuffle(sk.flatMap(s => Array(Math.max(1, Math.round(skillWeight(s)))).fill(s)));
  let i = 0, guard = 0;
  while (out.length < count && guard++ < count * 8) {
    const s = order[i++ % order.length];
    if (skillWeight(s) < 1 && Math.random() > skillWeight(s)) continue; // مهارة أقل تكرارًا
    const lvAvail = SKILLS[s].levels.filter(l => levels.includes(l));
    if (!lvAvail.length) continue;
    const q = makeQ(s, pick(lvAvail));
    if (types && !types.includes(q.ans.type === 'mcq' ? 'mcq' : 'input')) continue;
    out.push(q);
  }
  return shuffle(out).slice(0, count);
}


/**
 * أسئلة اختبار بمهارات غير مكررة قدر الإمكان، مع توزيع للمستويات.
 * الاختيار موزون (مهارة وزنها أكبر تظهر أكثر)، ولا تتكرر مهارة إلا إذا كانت المهارات أقل من عدد الأسئلة،
 * وعندها تُوزَّع المكررات بحيث لا تتجاور.
 */
export function buildExamSet({ skills, count, mix = { 1: 30, 2: 50, 3: 20 } }) {
  const sk = [...new Set(skills)].filter(s => SKILLS[s] && skillAllowed(s));
  if (!sk.length) return [];
  // ترتيب موزون عشوائي (Efraimidis–Spirakis)
  const ranked = sk.map(s => ({ s, k: Math.random() ** (1 / skillWeight(s)) })).sort((a, b) => b.k - a.k).map(x => x.s);
  const chosen = [];
  while (chosen.length < count) chosen.push(...ranked.slice(0, count - chosen.length));
  // توزيع المستويات
  const sum = (+mix[1] + +mix[2] + +mix[3]) || 100;
  const lv = [];
  [1, 2, 3].forEach(l => { for (let i = 0; i < Math.round(count * (+mix[l] / sum)); i++) lv.push(l); });
  while (lv.length < count) lv.push(2);
  const levels = shuffle(lv).slice(0, count);
  const qs = chosen.map((s, i) => {
    const av = SKILLS[s].levels;
    const want = levels[i];
    const l = av.includes(want) ? want : av.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
    return makeQ(s, l);
  });
  // ترتيب عشوائي مع تجنب تجاور نفس المهارة
  let out = shuffle(qs);
  for (let t = 0; t < 50 && out.some((q, i) => i && q.skill === out[i - 1].skill); t++) out = shuffle(qs);
  return out;
}
