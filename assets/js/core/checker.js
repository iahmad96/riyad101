// تصحيح الإجابات مع قبول الصيغ المتكافئة
import { parse, equivalent, numValue, isProduct, factorCount, normalize } from './expr.js';

const EMPTY = new Set(['∅', 'φ', 'ϕ', '{}', 'فاي', 'خالية', 'المجموعةالخالية', 'empty', 'Ø', 'ø']);

function canonEl(e) {
  e = normalize(e).replace(/^[{(]+|[})]+$/g, '');
  if (e === '') return null;
  try { const v = numValue(e); return 'n:' + Math.round(v * 1e9) / 1e9; } catch { return 's:' + e; }
}

export function parseSet(s) {
  const raw = String(s ?? '').trim();
  const compact = raw.replace(/\s+/g, '');
  if (EMPTY.has(compact) || EMPTY.has(compact.toLowerCase())) return [];
  const inner = compact.replace(/^\{/, '').replace(/\}$/, '');
  if (inner === '') return [];
  return [...new Set(inner.split(/[,،؛;]/).map(canonEl).filter(Boolean))];
}

function numList(s) {
  let t = normalize(s).replace(/[xyz]=/g, '').replace(/و/g, ',');
  const out = [];
  t.split(/[,،;؛]/).filter(Boolean).forEach(part => {
    if (part.startsWith('±')) { const v = numValue(part.slice(1)); out.push(v, -v); }
    else if (part.includes('±')) throw new Error('صيغة ± غير مدعومة هنا، اكتب الحلين مفصولين بفاصلة');
    else out.push(numValue(part));
  });
  return out;
}

const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

function checkNum(input, spec) {
  const v = numValue(input);
  const target = typeof spec.value === 'object' && spec.value !== null ? spec.value.n / spec.value.d : Number(spec.value);
  const tol = spec.tol ?? 1e-9;
  return spec.abs ? Math.abs(v - target) <= tol : close(v, target, tol);
}

function hasPar(n) { return !!n && (n.k === 'par' || hasPar(n.a) || hasPar(n.b)); }
function countTerms(n) { return n.k === 'add' ? countTerms(n.a) + countTerms(n.b) : 1; }
function countVars(n) { return !n ? 0 : (n.k === 'var' ? 1 : 0) + countVars(n.a) + countVars(n.b); }

function checkExpr(input, spec) {
  const tree = parse(input);
  if (!equivalent(tree, spec.value)) return false;
  if (spec.form === 'expanded') {
    if (hasPar(tree)) return { ok: false, msg: 'الإجابة مكافئة، لكن المطلوب فك الأقواس وكتابة الناتج في أبسط صورة.' };
    if (spec.terms && countTerms(tree) > spec.terms) return { ok: false, msg: 'الإجابة مكافئة، لكن يجب جمع الحدود المتشابهة.' };
    if (spec.single && countVars(tree) > 1) return { ok: false, msg: 'الإجابة مكافئة، لكنها غير مبسطة تمامًا.' };
  }
  if (spec.form === 'factored') {
    if (!isProduct(tree)) return { ok: false, msg: 'الإجابة مكافئة لكنها غير مكتوبة على صورة حاصل ضرب عوامل.' };
    if (spec.factors && factorCount(tree) < spec.factors) return { ok: false, msg: 'الإجابة مكافئة لكن التحليل غير كامل.' };
  }
  return true;
}

// يعيد {ok:boolean, msg?:string, invalid?:boolean}
export function check(spec, input) {
  try {
    switch (spec.type) {
      case 'mcq': return input == null ? { invalid: true, msg: 'اختر إجابة أولًا.' } : { ok: Number(input) === spec.correct || (spec.alt || []).includes(Number(input)) };
      case 'num': {
        if (String(input).trim() === '') return { invalid: true, msg: 'اكتب إجابتك أولًا.' };
        return { ok: checkNum(input, spec) };
      }
      case 'expr': {
        if (String(input).trim() === '') return { invalid: true, msg: 'اكتب إجابتك أولًا.' };
        const r = checkExpr(input, spec);
        return typeof r === 'object' ? r : { ok: r };
      }
      case 'set': {
        const a = parseSet(input), b = spec.value.map(String).map(canonEl).filter(Boolean);
        const ok = a.length === new Set(b).size && b.every(x => a.includes(x));
        return { ok };
      }
      case 'roots': {
        if (String(input).trim() === '') return { invalid: true, msg: 'اكتب الحلول مفصولة بفاصلة.' };
        const a = [...new Set(numList(input).map(v => Math.round(v * 1e9) / 1e9))];
        const b = [...new Set(spec.value.map(v => Math.round(Number(v) * 1e9) / 1e9))];
        return { ok: a.length === b.length && b.every(x => a.some(y => close(y, x))) };
      }
      case 'matrix': {
        const rows = spec.value;
        for (let i = 0; i < rows.length; i++) for (let j = 0; j < rows[i].length; j++) {
          const cell = input?.[i]?.[j];
          if (cell == null || String(cell).trim() === '') return { invalid: true, msg: 'أكمل جميع خانات المصفوفة.' };
          if (!close(numValue(cell), Number(rows[i][j]))) return { ok: false };
        }
        return { ok: true };
      }
      case 'fields': {
        let all = true;
        for (let i = 0; i < spec.fields.length; i++) {
          const f = spec.fields[i], v = input?.[i];
          if (v == null || String(v).trim() === '') return { invalid: true, msg: 'أكمل جميع الخانات.' };
          const ok = f.kind === 'expr' ? checkExpr(v, f) === true : checkNum(v, f);
          if (!ok) all = false;
        }
        return { ok: all };
      }
    }
  } catch (e) {
    return { invalid: true, msg: 'لم أستطع قراءة الإجابة: ' + e.message };
  }
  return { invalid: true, msg: 'نوع سؤال غير معروف' };
}

// نص الإجابة الصحيحة للعرض (LaTeX)
export function answerTex(spec) {
  if (spec.show) return spec.show;
  switch (spec.type) {
    case 'num': return typeof spec.value === 'object' && spec.value?.tex ? spec.value.tex() : String(spec.value);
    case 'set': return spec.value.length ? `\\{${spec.value.join(', ')}\\}` : '\\phi';
    case 'roots': return spec.value.join(',\\ ');
    case 'matrix': return `\\begin{bmatrix}${spec.value.map(r => r.join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;
    default: return '';
  }
}

// نص الإجابة الصحيحة بصيغة نصية تدعم المعادلات
export function answerMd(spec) {
  if (spec.type === 'mcq') {
    const o = String(spec.options[spec.correct]);
    return o.startsWith('t:') ? o.slice(2) : `$${o}$`;
  }
  if (spec.type === 'fields') return spec.fields.map(f => `${f.label}: $${f.show ?? f.value}$`).join('، ');
  return `$${answerTex(spec)}$`;
}
