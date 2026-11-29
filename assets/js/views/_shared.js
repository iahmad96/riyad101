// أدوات مشتركة بين الصفحات: عرض كتل الدروس، حساب التقدم، التوصيات
import { md, tex } from '../core/mathx.js';
import { esc, uid } from '../core/util.js';
import { store } from '../core/store.js';
import { COURSE, ALL_LESSONS, lessonById } from '../../../content/course.js';
import { FOUNDATION } from '../../../content/foundation.js';
import { SKILLS, makeQ } from '../engine/bank.js';
import { renderQuestion } from '../engine/runner.js';
import { mountTool, TOOLS } from '../engine/visuals.js';
import { FIG } from '../engine/figures.js';
import { icon } from '../core/icons.js';

export { COURSE, ALL_LESSONS, lessonById, FOUNDATION, SKILLS };

// ===== التقدم =====
export function lessonDone(id) { return !!store.lesson(id)?.completed; }
export function overall() {
  const done = ALL_LESSONS.filter(l => lessonDone(l.id)).length;
  return { done, total: ALL_LESSONS.length, pct: Math.round((done / ALL_LESSONS.length) * 100) };
}
export function unitProgress(u) {
  const done = u.lessons.filter(l => lessonDone(l.id)).length;
  return { done, total: u.lessons.length, pct: Math.round((done / u.lessons.length) * 100) };
}
export function nextLesson() {
  const last = store.state.lastLesson && lessonById(store.state.lastLesson);
  if (last && !lessonDone(last.id)) return last;
  return ALL_LESSONS.find(l => !lessonDone(l.id)) || last || ALL_LESSONS[0];
}
/** المهارات الأضعف (بناءً على أداء فعلي) */
export function weakSkills(n = 5, includeFound = true) {
  return Object.entries(store.state.skills)
    .filter(([id, s]) => SKILLS[id] && s.a >= 2 && (includeFound || SKILLS[id].unit !== 'found'))
    .map(([id]) => ({ id, m: store.mastery(id), s: SKILLS[id] }))
    .filter(x => x.m < 70)
    .sort((a, b) => a.m - b.m)
    .slice(0, n);
}
export function masteryClass(m) { return m == null ? '' : m < 50 ? 'mastery-0' : m < 80 ? 'mastery-1' : 'mastery-2'; }
export function skillLink(id) { const S = SKILLS[id]; if (!S) return ''; return S.unit === 'found' ? `#/foundation/${S.lesson}` : `#/lesson/${S.lesson}`; }

// ===== عرض كتل المحتوى =====
const TAGS = { def: ['تعريف', 'box-def'], law: ['قاعدة', 'box-law'], ex: ['مثال محلول', 'box-ex'], note: ['ملاحظة', 'box-note'], mistake: ['خطأ شائع', 'box-mistake'], app: ['تطبيق عملي', 'box-app'], enrich: ['إثرائي', 'box-app'], erratum: ['ملاحظة على الحقيبة', 'box-erratum'] };
const VISUAL_TITLES = { venn: 'جرّب بنفسك', numsets: 'جرّب بنفسك', numberline: 'جرّب بنفسك', fraction: 'جرّب بنفسك', rounding: 'جرّب بنفسك', orderops: 'نفّذ الخطوات', tiles: 'جرّب بنفسك', areamodel: 'جرّب بنفسك', factorfinder: 'جرّب بنفسك', matrixexplorer: 'جرّب بنفسك', matmul: 'جرّب بنفسك', sarrus: 'جرّب بنفسك', cramer: 'جرّب بنفسك', balance: 'جرّب بنفسك', parabola: 'جرّب بنفسك', shapes2d: 'جرّب بنفسك', circlelab: 'جرّب بنفسك', solids: 'جرّب بنفسك', timestable: 'جرّب بنفسك' };

export function blocksHTML(blocks, { lessonId = null } = {}) {
  return blocks.map((b, i) => {
    const pg = b.page ? `<span class="pref" title="رقم الصفحة في الحقيبة">ص ${b.page}</span>` : '';
    if (b.t === 'p') return `<div class="blk">${md(b.x)}</div>`;
    if (b.t === 'h') return `<h3 class="blk" style="margin-top:22px">${md(b.x)}</h3>`;
    if (b.t === 'fig') return `<div class="blk figwrap">${FIG[b.shape] ? FIG[b.shape](...(b.labels || [])) : ''}</div>`;
    if (b.t === 'check') return `<div class="blk" data-check="${i}"><div class="mvt small muted" style="margin-bottom:4px">✎ تحقق من فهمك</div><div class="qslot"></div></div>`;
    if (b.t === 'visual') return `<div class="blk mini-visual" data-visual="${b.kind}" data-op="${b.op || ''}"><div class="mvt">${icon('lab')} ${VISUAL_TITLES[b.kind] || 'جرّب بنفسك'}: ${esc(TOOLS[b.kind]?.title || '')}</div><div class="vslot"></div></div>`;
    const [tag, cls] = TAGS[b.t] || ['', ''];
    if (b.t === 'ex') {
      const rid = uid();
      return `<div class="blk box ${cls}"><div class="bt"><span class="tag">${tag}</span>${md(b.title || '')}${pg}</div>
        <div>${md(b.q)}</div>
        <button type="button" class="btn btn-sm reveal-btn" aria-expanded="false" aria-controls="s${rid}" data-reveal="s${rid}">حاول أولًا، ثم اعرض الحل</button>
        <ol class="steps" id="s${rid}" hidden>${b.s.map(s => `<li>${md(s)}</li>`).join('')}</ol></div>`;
    }
    const favBtn = b.t === 'law' && b.id ? `<button type="button" class="fav ${store.isFav(b.id) ? 'on' : ''}" data-fav="${b.id}" aria-label="حفظ في المفضلة" title="حفظ في المفضلة">★</button>` : '';
    return `<div class="blk box ${cls}"><div class="bt"><span class="tag">${tag}</span>${md(b.title || '')}${pg}${favBtn}</div><div>${md(b.x)}</div></div>`;
  }).join('');
}

export function mountBlocks(root, blocks, { lessonId = null } = {}) {
  root.querySelectorAll('[data-reveal]').forEach(btn => btn.addEventListener('click', () => {
    const ol = root.querySelector('#' + btn.dataset.reveal); ol.hidden = !ol.hidden;
    btn.setAttribute('aria-expanded', String(!ol.hidden));
    btn.textContent = ol.hidden ? 'حاول أولًا، ثم اعرض الحل' : 'إخفاء الحل';
  }));
  root.querySelectorAll('[data-fav]').forEach(btn => btn.addEventListener('click', () => {
    const onx = store.toggleFav(btn.dataset.fav); btn.classList.toggle('on', onx);
  }));
  root.querySelectorAll('[data-visual]').forEach(v => mountTool(v.querySelector('.vslot'), v.dataset.visual, { op: v.dataset.op || undefined }));
  root.querySelectorAll('[data-check]').forEach(c => {
    const b = blocks[+c.dataset.check];
    const slot = c.querySelector('.qslot');
    const show = () => renderQuestion(slot, makeQ(b.skill, b.level || 1), { mode: 'check', onSimilar: show });
    show();
  });
}

export function lessonHead(l, u) {
  return `<div class="crumbs"><a href="#/lessons">الدروس</a> › <a href="#/lessons#${u.id}">الوحدة ${u.n}: ${esc(u.title)}</a></div>`;
}

export const pctBar = (p, cls = '') => `<div class="bar ${cls}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>`;
export { md, tex, esc, icon, store, renderQuestion, makeQ };
