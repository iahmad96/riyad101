// سجل المهارات ومولدات الأسئلة + أدوات مساعدة لصياغة المعادلات
import { rint as rint0, rnz as rnz0, pick, shuffle, uid, Frac, LEVELS } from '../core/util.js';

export const SKILLS = {};

/** تسجيل مهارة: {id, name, unit, lesson, found:[], levels:[1,2,3], gen(level)} */
export function skill(def) {
  SKILLS[def.id] = { levels: [1, 2, 3], found: [], ...def };
}

// ===== نطاق التقييم: يُفعَّل في التدريبات والواجبات والاختبارات، ويُعطَّل في الدروس والتأسيس =====
import { ASSESS_SCOPE_ON, EXCLUDED_SKILLS, EXCLUDED_BOOK, ASSESS_NAMES, SKILL_WEIGHTS } from '../../../content/scope.js';
let ASSESS = false;
// في التدريبات والاختبارات: أعداد أصغر (الموجب حتى 7، والسالب حتى −3) وأعداد سالبة أقل (احتمال السالب 20%) دون المساس بالنطاقات الصغيرة أصلًا
const CAP_POS = 7, CAP_NEG = -3, NEG_SHARE = 0.2;
function cap(a, b) {
  if (!ASSESS) return [a, b];
  if (b > CAP_POS && a <= CAP_POS) b = Math.max(a, CAP_POS);
  if (a < CAP_NEG && b >= CAP_NEG) a = Math.min(b, CAP_NEG);
  return [a, b];
}
function biased(A, B, nz) {
  // نطاق يشمل سالبًا وموجبًا: نختار السالب بنسبة NEG_SHARE فقط
  if (ASSESS && A < 0 && B > 0) return Math.random() < NEG_SHARE ? rint0(A, -1) : rint0(nz ? 1 : 0, B);
  return nz ? rnz0(A, B) : rint0(A, B);
}
export const rint = (a, b) => { const [A, B] = cap(a, b); return biased(A, B, false); };
export const rnz = (a, b) => { const [A, B] = cap(a, b); return (A === 0 && B === 0) ? rnz0(a, b) : biased(A, B, true); };
export function setAssess(v) { ASSESS = !!v && ASSESS_SCOPE_ON; }
export const isAssess = () => ASSESS;
export const skillAllowed = id => !ASSESS || !EXCLUDED_SKILLS.includes(id);
export const bookAllowed = entry => !ASSESS || (!EXCLUDED_SKILLS.includes(entry[3]) && !EXCLUDED_BOOK.includes(`${entry[0]}:${entry[1]}`));
export const skillWeight = id => (ASSESS && SKILL_WEIGHTS[id]) || 1;
export const skillTitle = S => (ASSESS && ASSESS_NAMES[S.id]) || S.name;

export function makeQ(id, level) {
  const S = SKILLS[id];
  if (!S) throw new Error('مهارة غير معروفة: ' + id);
  const lv = S.levels.includes(level) ? level : S.levels[Math.min(S.levels.length - 1, Math.max(0, (level || 1) - 1))] ?? S.levels[0];
  // إعادة المحاولة إن أنتج المولد سؤالًا غير صالح (حماية إضافية)
  for (let t = 0; t < 25; t++) {
    const q = S.gen(lv);
    if (!q) continue;
    return {
      key: `${id}:${uid()}`, gen: { skill: id, level: lv }, skill: id, skillName: skillTitle(S),
      lesson: S.lesson, unit: S.unit, level: lv, levelName: LEVELS[lv], src: 'gen',
      hints: [], solution: [], ...q
    };
  }
  throw new Error('تعذر توليد سؤال صالح للمهارة ' + id);
}

// ===== صياغة =====
export const sgn = n => (n < 0 ? '-' : '+');
export const paren = n => (n < 0 ? `(${n})` : `${n}`);

/** حد جبري: معامل c للمتغير v بالأس e */
export function termTex(c, v = 'x', e = 1, first = false) {
  if (c === 0) return '';
  const abs = Math.abs(c);
  const coef = e === 0 ? String(abs) : abs === 1 ? '' : String(abs);
  const varp = e === 0 ? '' : e === 1 ? v : `${v}^{${e}}`;
  const sign = first ? (c < 0 ? '-' : '') : (c < 0 ? ' - ' : ' + ');
  return sign + coef + varp;
}
/** كثيرة حدود من المعاملات (من الأس الأعلى) */
export function polyTex(coeffs, v = 'x') {
  const deg = coeffs.length - 1;
  let out = '', first = true;
  coeffs.forEach((c, i) => {
    if (c === 0) return;
    out += termTex(c, v, deg - i, first); first = false;
  });
  return out || '0';
}
/** مواصفة إجابة لكثيرة حدود مفكوكة */
export const polyAns = (coeffs, v = 'x') => ({ type: 'expr', value: polyStr(coeffs, v), show: polyTex(coeffs, v), form: 'expanded', terms: coeffs.filter(c => c !== 0).length });
/** نفس الشيء بصيغة نصية تفهمها أداة التصحيح */
export function polyStr(coeffs, v = 'x') {
  const deg = coeffs.length - 1;
  return coeffs.map((c, i) => {
    const e = deg - i;
    if (c === 0) return '';
    const s = c < 0 ? '-' : '+';
    return `${s}${Math.abs(c)}${e === 0 ? '' : e === 1 ? '*' + v : `*${v}^${e}`}`;
  }).join('') || '0';
}
export function polyMul(a, b) {
  const r = Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; }));
  return r;
}
export function polyAdd(a, b, sign = 1) {
  const n = Math.max(a.length, b.length);
  const A = Array(n - a.length).fill(0).concat(a), B = Array(n - b.length).fill(0).concat(b);
  const r = A.map((x, i) => x + sign * B[i]);
  while (r.length > 1 && r[0] === 0) r.shift();
  return r;
}
export const polyEval = (c, x) => c.reduce((acc, k) => acc * x + k, 0);
/** عامل خطي ax+b */
export const linTex = (a, b, v = 'x') => polyTex([a, b], v);

// ===== مجموعات =====
export const setTex = arr => (arr.length ? `\\{${arr.join(', ')}\\}` : '\\phi');
export function randSet(pool, min, max) {
  return shuffle(pool).slice(0, rint(min, max)).sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
}
export const inter = (A, B) => A.filter(x => B.includes(x));
export const union = (A, B) => [...A, ...B.filter(x => !A.includes(x))].sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : 0));
export const minus = (A, B) => A.filter(x => !B.includes(x));

// ===== مصفوفات =====
export const matTex = M => `\\begin{bmatrix}${M.map(r => r.map(x => (x instanceof Frac ? x.tex() : x)).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;
export const detTex = M => `\\begin{vmatrix}${M.map(r => r.join(' & ')).join(' \\\\ ')}\\end{vmatrix}`;
export const randMat = (r, c, lo = -5, hi = 9) => Array.from({ length: r }, () => Array.from({ length: c }, () => rint(lo, hi)));
export const det2 = M => M[0][0] * M[1][1] - M[0][1] * M[1][0];
export const det3 = M =>
  M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
export const matMul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));

// ===== اختيار من متعدد =====
/** يبني خيارات فريدة: الصحيح + مشتتات */
export function mcq(correct, distractors, n = 4) {
  const seen = new Set([String(correct)]);
  const ds = [];
  for (const d of distractors) {
    const k = String(d);
    if (!seen.has(k)) { seen.add(k); ds.push(d); }
    if (ds.length >= n - 1) break;
  }
  const options = shuffle([correct, ...ds]);
  return { type: 'mcq', options, correct: options.findIndex(o => String(o) === String(correct)) };
}

export { pick, shuffle, Frac };
