// تحويل أي سؤال إلى اختيار من متعدد: الخيار الصحيح هو نص الإجابة، والمشتتات بتعديل رقم أو إشارة فيه
import { answerMd } from '../core/checker.js';
import { makeQ, mcq } from './gen-core.js';

const rnd = a => a[Math.floor(Math.random() * a.length)];

// يعدّل رقمًا واحدًا أو إشارة واحدة داخل أجزاء المعادلات ($...$) فقط
function mutateOnce(md) {
  const parts = md.split('$');
  const mathIdx = parts.map((_, i) => i).filter(i => i % 2 === 1);
  if (!mathIdx.length) return null;
  const i = rnd(mathIdx), t = parts[i];
  const nums = [...t.matchAll(/(?<![\\a-zA-Z])(?<!\^)(?<!\^\{)(\d+(?:\.\d+)?)/g)];
  const signs = [...t.matchAll(/(?<![\\{(^,])[+-]/g)];
  let out = null;
  if (nums.length && (Math.random() < 0.75 || !signs.length)) {
    const m = rnd(nums), n = Number(m[1]), dec = m[1].includes('.');
    let v = n + rnd(dec ? [-0.5, 0.5, -1, 1] : [-2, -1, 1, 2, 1]);
    if (v < 0 || (v === 0 && n !== 0)) v = n + 2;
    if (!dec && n >= 10 && Math.random() < 0.4) v = n * 2;
    out = t.slice(0, m.index) + String(dec ? +v.toFixed(2) : v) + t.slice(m.index + m[1].length);
  } else if (signs.length) {
    const m = rnd(signs);
    out = t.slice(0, m.index) + (m[0] === '+' ? '-' : '+') + t.slice(m.index + 1);
  } else if (nums.length === 0) return null;
  parts[i] = out;
  return parts.join('$');
}

export function toMcq(q) {
  if (!q?.ans || q.ans.type === 'mcq') return q;
  const correct = answerMd(q.ans);
  // لا نجعل الإجابة الصحيحة «الخيار المشترك» بين الخيارات: نولّد خيارًا خاطئًا (D) من الصحيحة،
  // ثم نولّد بقية الخيارات الخاطئة من D نفسه؛ فيصير D هو الأقرب للجميع وليس الصحيح.
  const ds = new Set();
  let D = null;
  for (let k = 0; k < 30 && !D; k++) { const d = mutateOnce(correct); if (d && d !== correct) D = d; }
  if (D) {
    ds.add(D);
    for (let k = 0; k < 60 && ds.size < 3; k++) {
      const d = mutateOnce(D);
      if (d && d !== correct && d !== D) ds.add(d);
    }
  }
  for (let k = 0; k < 40 && ds.size < 3; k++) { // احتياط
    const d = mutateOnce(correct);
    if (d && d !== correct) ds.add(d);
  }
  for (let k = 0; k < 12 && ds.size < 3; k++) {
    try { const o = answerMd(makeQ(q.skill, q.level || 2).ans); if (o && o !== correct) ds.add(o); } catch { /* تجاهل */ }
  }
  if (ds.size < 2) return q; // لا يمكن تحويله بأمان
  const ans = mcq('t:' + correct, [...ds].slice(0, 3).map(d => 't:' + d));
  return { ...q, ans, origType: q.ans.type };
}
