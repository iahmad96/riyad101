// تحويل النص التعليمي إلى HTML مع عرض المعادلات بـ KaTeX
// الصيغة: $...$ معادلة داخل السطر، $$...$$ معادلة مستقلة، **نص** للتغميق، سطر جديد = <br>
import { esc } from './util.js';

const cache = new Map();

export function tex(src, display = false) {
  const key = (display ? 'D' : 'I') + src;
  if (cache.has(key)) return cache.get(key);
  let out;
  const warn = console.warn;
  console.warn = () => {}; // KaTeX يحذر من الحروف العربية داخل \text رغم أنها تُعرض بشكل صحيح
  try {
    out = window.katex.renderToString(src, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
  } catch (e) {
    out = `<code dir="ltr">${esc(src)}</code>`;
  } finally { console.warn = warn; }
  out = display ? `<div class="mathblock" dir="ltr">${out}</div>` : `<span class="m" dir="ltr">${out}</span>`;
  if (cache.size > 3000) cache.clear();
  cache.set(key, out);
  return out;
}

export function md(str) {
  if (str == null) return '';
  str = String(str);
  const parts = [];
  // استخراج المعادلات أولًا
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let last = 0, m;
  while ((m = re.exec(str))) {
    parts.push({ t: 'txt', v: str.slice(last, m.index) });
    parts.push(m[1] != null ? { t: 'D', v: m[1] } : { t: 'I', v: m[2] });
    last = re.lastIndex;
  }
  parts.push({ t: 'txt', v: str.slice(last) });
  return parts.map(p => {
    if (p.t === 'D') return tex(p.v, true);
    if (p.t === 'I') return tex(p.v, false);
    return esc(p.v.replace(/\\n(?![a-z])/g, '\n'))
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }).join('');
}

// عرض قيمة قد تكون LaTeX خالصًا (خيارات الأسئلة)
export function opt(v) {
  if (v == null) return '';
  const s = String(v);
  if (s.startsWith('t:')) return md(s.slice(2));       // نص عادي مع معادلات
  return tex(s, false);
}
