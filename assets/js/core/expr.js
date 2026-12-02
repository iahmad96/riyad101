// محلل تعابير رياضية بسيط لقبول الإجابات المتكافئة (مثل 2x+4 و 2(x+2))

const SUP = { '²': '^2', '³': '^3', '⁴': '^4', '⁵': '^5', '¹': '^1', '⁰': '^0' };

export function normalize(s) {
  return String(s ?? '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/٫/g, '.')
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[²³⁴⁵¹⁰]/g, c => SUP[c])
    .replace(/س/g, 'x').replace(/ص/g, 'y').replace(/ع/g, 'z')
    .replace(/\*\*/g, '^')
    .replace(/sqrt/gi, '√')
    .replace(/\s+/g, '')
    .toLowerCase()
    .replace(/pi/g, 'π');
}

function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.]/.test(c)) {
      let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const t = s.slice(i, j);
      if ((t.match(/\./g) || []).length > 1) throw new Error('رقم غير صالح');
      out.push({ k: 'num', v: parseFloat(t) }); i = j; continue;
    }
    if (c === 'π') { out.push({ k: 'num', v: Math.PI, pi: true }); i++; continue; }
    if (/[a-z]/.test(c)) { out.push({ k: 'var', v: c }); i++; continue; }
    if ('+-*/^()√'.includes(c)) { out.push({ k: c }); i++; continue; }
    if (c === '[' || c === '{') { out.push({ k: '(' }); i++; continue; }
    if (c === ']' || c === '}') { out.push({ k: ')' }); i++; continue; }
    throw new Error('رمز غير معروف: ' + c);
  }
  // ضرب ضمني: 2x ، x(…) ، )( ، )x ، 2√
  const res = [];
  for (let t = 0; t < out.length; t++) {
    const a = out[t - 1], b = out[t];
    if (a && (a.k === 'num' || a.k === 'var' || a.k === ')') && (b.k === 'var' || b.k === '(' || b.k === '√' || (b.k === 'num' && (a.k !== 'num' || a.pi || b.pi)))) {
      res.push({ k: '*', implicit: true });
    }
    res.push(b);
  }
  return res;
}

export function parse(src) {
  const toks = tokenize(normalize(src));
  if (!toks.length) throw new Error('فارغ');
  let p = 0;
  const peek = () => toks[p];
  const eat = k => { if (toks[p]?.k === k) return toks[p++]; throw new Error('صيغة غير مكتملة'); };

  function expr() {
    let n = term();
    while (peek() && (peek().k === '+' || peek().k === '-')) {
      const op = toks[p++].k; n = { k: 'add', op, a: n, b: term() };
    }
    return n;
  }
  function term() {
    let n = factor();
    while (peek() && (peek().k === '*' || peek().k === '/')) {
      const op = toks[p++].k; n = { k: 'mul', op, a: n, b: factor() };
    }
    return n;
  }
  function factor() {
    if (peek() && peek().k === '-') { p++; return { k: 'neg', a: factor() }; }
    if (peek() && peek().k === '+') { p++; return factor(); }
    return power();
  }
  function power() {
    const base = atom();
    if (peek() && peek().k === '^') { p++; return { k: 'pow', a: base, b: factor() }; }
    return base;
  }
  function atom() {
    const t = peek();
    if (!t) throw new Error('صيغة غير مكتملة');
    if (t.k === 'num') { p++; return { k: 'num', v: t.v }; }
    if (t.k === 'var') { p++; return { k: 'var', n: t.v }; }
    if (t.k === '√') { p++; return { k: 'sqrt', a: power() }; }
    if (t.k === '(') { p++; const e = expr(); eat(')'); return { k: 'par', a: e }; }
    throw new Error('صيغة غير صحيحة');
  }
  const tree = expr();
  if (p !== toks.length) throw new Error('صيغة غير صحيحة');
  return tree;
}

export function evaluate(n, env = {}) {
  switch (n.k) {
    case 'num': return n.v;
    case 'var': if (!(n.n in env)) throw new Error('متغير غير متوقع: ' + n.n); return env[n.n];
    case 'par': return evaluate(n.a, env);
    case 'neg': return -evaluate(n.a, env);
    case 'sqrt': return Math.sqrt(evaluate(n.a, env));
    case 'pow': return Math.pow(evaluate(n.a, env), evaluate(n.b, env));
    case 'add': { const a = evaluate(n.a, env), b = evaluate(n.b, env); return n.op === '+' ? a + b : a - b; }
    case 'mul': { const a = evaluate(n.a, env), b = evaluate(n.b, env); return n.op === '*' ? a * b : a / b; }
  }
  throw new Error('عقدة غير معروفة');
}

export function varsOf(n, set = new Set()) {
  if (!n) return set;
  if (n.k === 'var') set.add(n.n);
  ['a', 'b'].forEach(k => n[k] && varsOf(n[k], set));
  return set;
}

const hasVar = n => varsOf(n).size > 0;

// عدد العوامل غير الثابتة في الصورة المحللة
export function factorCount(n) {
  while (n.k === 'par') n = n.a;
  if (n.k === 'neg') return factorCount(n.a);
  if (n.k === 'mul' && n.op === '*') return factorCount(n.a) + factorCount(n.b);
  if (n.k === 'pow' && n.b.k === 'num' && Number.isInteger(n.b.v)) return hasVar(n.a) ? factorCount(n.a) * n.b.v : 0;
  return hasVar(n) ? 1 : 0;
}
export function isProduct(n) {
  while (n.k === 'par') n = n.a;
  if (n.k === 'neg') return isProduct(n.a);
  return (n.k === 'mul' && n.op === '*') || n.k === 'pow';
}

// تكافؤ تعبيرين بالتعويض بقيم عشوائية
export function equivalent(aSrc, bSrc) {
  const A = typeof aSrc === 'string' ? parse(aSrc) : aSrc;
  const B = typeof bSrc === 'string' ? parse(bSrc) : bSrc;
  const vars = [...new Set([...varsOf(A), ...varsOf(B)])];
  let valid = 0;
  for (let i = 0; i < 12 && valid < 6; i++) {
    const env = {};
    vars.forEach((v, k) => { env[v] = 0.37 + i * 0.731 + k * 1.913 - (i % 3) * 2.1; });
    const x = evaluate(A, env), y = evaluate(B, env);
    if (!isFinite(x) || !isFinite(y)) continue;
    valid++;
    if (Math.abs(x - y) > 1e-7 * Math.max(1, Math.abs(x), Math.abs(y))) return false;
  }
  return valid >= 3;
}

export function numValue(src) {
  const t = parse(src);
  if (varsOf(t).size) throw new Error('توقعت عددًا وليس تعبيرًا جبريًا');
  return evaluate(t, {});
}
