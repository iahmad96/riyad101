import { EXCLUDED_SKILLS as EXCL0, ASSESS_SCOPE_ON } from '../../../content/scope.js';
const EXCL = ASSESS_SCOPE_ON ? EXCL0 : [];
import { ALL_LESSONS, FOUNDATION, SKILLS, esc, md } from './_shared.js';
import { collectItems } from './library.js';
import { TOOLS } from '../engine/visuals.js';

const norm = s => String(s || '').toLowerCase().replace(/\\[a-z]+/g, ' ').replace(/[{}$^_\\]/g, ' ')
  .replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال|\sال/g, ' ').replace(/\s+/g, ' ');

let INDEX = null;
function build() {
  INDEX = [];
  ALL_LESSONS.forEach(l => INDEX.push({ type: 'درس', title: l.title, href: `#/lesson/${l.id}`, sub: `الحقيبة ص${l.pages[0]}`, text: [l.title, ...l.objectives, ...l.summary, ...l.blocks.map(b => [b.title, b.x, b.q].join(' '))].join(' ') }));
  collectItems().forEach(i => INDEX.push({ type: i.kind === 'law' ? 'قانون' : 'تعريف', title: i.title, href: `#/lesson/${i.lesson.id}`, sub: i.lesson.title, text: i.title + ' ' + i.x, preview: i.x }));
  FOUNDATION.forEach(f => INDEX.push({ type: 'تأسيس', title: f.title, href: `#/foundation/${f.id}`, sub: 'تأسيس الرياضيات', text: f.title + ' ' + f.blocks.map(b => b.x).join(' ') }));
  Object.entries(TOOLS).forEach(([k, t]) => INDEX.push({ type: 'أداة', title: t.title, href: `#/lab/${k}`, sub: 'مختبر الرياضيات', text: t.title + ' ' + t.desc }));
  Object.values(SKILLS).filter(s => s.unit !== 'found' && !EXCL.includes(s.id)).forEach(s => INDEX.push({ type: 'تدريب', title: s.name, href: `#/practice?skill=${s.id}&unit=${s.unit}&lesson=${s.lesson}`, sub: 'تدريب على المهارة', text: s.name }));
  INDEX.forEach(x => { x.n = norm(x.text); x.nt = norm(x.title); });
}

export function search(q) {
  if (!INDEX) build();
  const words = norm(q).trim().split(' ').filter(w => w.length > 1);
  if (!words.length) return [];
  return INDEX.map(x => {
    let s = 0;
    for (const w of words) { if (x.nt.includes(w)) s += 5; if (x.n.includes(w)) s += 1; else return null; }
    return { ...x, s: s + (x.type === 'درس' ? 1 : 0) };
  }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 40);
}

export function render(el, _, params) {
  const q = params.q || '';
  el.innerHTML = `
    <div class="page-head"><h1>البحث</h1></div>
    <form class="card" id="sf" role="search"><div class="row"><input class="input" style="flex:1" type="search" name="q" value="${esc(q)}" placeholder="مثال: المحدد، المتممة، القانون العام، مساحة الدائرة" aria-label="كلمة البحث" autofocus><button class="btn btn-primary">بحث</button></div>
    <div class="chips" style="margin-top:8px">${['تقاطع', 'ديمورغان', 'تقريب', 'فرق مربعين', 'المحدد', 'كرايمر', 'المميز', 'الأسطوانة'].map(s => `<a class="chip" href="#/search?q=${encodeURIComponent(s)}">${s}</a>`).join('')}</div></form>
    <div id="sr"></div>`;
  el.querySelector('#sf').addEventListener('submit', e => { e.preventDefault(); const v = e.target.q.value.trim(); if (v) location.hash = `#/search?q=${encodeURIComponent(v)}`; });
  if (!q) return;
  const res = search(q);
  el.querySelector('#sr').innerHTML = res.length ? `<p class="muted small">${res.length} نتيجة لـ «${esc(q)}»</p>` + res.map(r => `
    <a class="card" href="${r.href}" style="display:block;text-decoration:none;color:inherit;margin-bottom:8px">
      <div class="row"><span class="chip">${r.type}</span><b>${md(r.title || '')}</b></div>
      <div class="muted small">${esc(r.sub || '')}</div>${r.preview ? `<div class="small" style="margin-top:4px;max-height:3.4em;overflow:hidden">${md(String(r.preview).split('\\n')[0])}</div>` : ''}</a>`).join('')
    : `<div class="empty">لا توجد نتائج لـ «${esc(q)}». جرّب كلمة أخرى.</div>`;
}
