// نقطة البداية: التوجيه بين الأقسام، التنقل، الوضع الليلي، البحث
import { store } from './core/store.js';
import { icon } from './core/icons.js';
import { $, esc } from './core/util.js';
import { loadConfig, sectionHidden } from './core/config.js';
import { gate, currentSection, isTrainer, isGuest } from './core/gate.js';
import { initStats, pageview, statEvent } from './core/stats.js';
import { setAssess } from './engine/gen-core.js';
import { flush as flushAttempts } from './core/attempts.js';

// الأقسام: [المعرف, العنوان, الأيقونة, وحدة العرض, قابل للإخفاء]
// أقسام شخصية للطالب (تقدمه وأخطاؤه وخطته) لا تظهر للمدرب
export const STUDENT_ONLY = ['mistakes', 'plan', 'progress', 'grades', 'contact'];
// أقسام للمدرب فقط
export const TRAINER_ONLY = ['admin', 'class', 'attempts', 'survey'];
export const GUEST_HIDE = ['official', 'grades', 'groups', 'contact'];
export const SECTIONS = [
  ['home', 'الرئيسية', 'home', 'home'],
  ['lessons', 'الدروس', 'book', 'lessons'],
  ['lab', 'مختبر الرياضيات', 'lab', 'lab', true],
  ['practice', 'التدريبات', 'pencil', 'practice'],
  ['assignments', 'نماذج الواجبات', 'doc', 'assignments', true],
  ['exams', 'الاختبارات التجريبية', 'clock', 'exams', true],
  ['foundation', 'تأسيس الرياضيات', 'base', 'foundation', true],
  ['library', 'القوانين والملخصات', 'sigma', 'library', true],
  ['mistakes', 'دفتر الأخطاء', 'alert', 'mistakes', true],
  ['plan', 'خطة المذاكرة', 'calendar', 'plan', true],
  ['groups', 'مسابقة المجموعات', 'trophy', 'groups'],
  ['class', 'وضع العرض في القاعة', 'screen', 'class'],
  ['attempts', 'محاولات الطلاب', 'doc', 'attempts'],
  ['survey', 'نتائج الاستبيان', 'chart', 'survey'],
  ['grades', 'درجاتي', 'star', 'grades'],
  ['contact', 'تواصل مع المدرب', 'send', 'contact'],
  ['progress', 'تقدمي', 'chart', 'progress'],
  ['enrich', 'إثراء: قصة الرياضيات', 'star', 'enrich', true],
  ['admin', 'لوحة المدرب', 'shield', 'admin']
];
// تقسيم الأقسام إلى مجموعات حسب ما يريد الطالب فعله (القائمة الجانبية وصفحة «المزيد»)
export const NAV_GROUPS = [
  ['أذاكر', ['lessons', 'foundation', 'library', 'lab', 'enrich']],
  ['أتدرّب', ['practice', 'assignments', 'exams', 'mistakes', 'plan']],
  ['أتابع', ['progress', 'grades', 'groups', 'contact']],
  ['المدرب', ['class', 'attempts', 'survey', 'admin']]
];
const NAV_GROUP_OF = Object.fromEntries(NAV_GROUPS.flatMap(([t, ids]) => ids.map(id => [id, t])));
const ROUTES = {
  '': 'home', home: 'home', lessons: 'lessons', lesson: 'lesson', lab: 'lab', practice: 'practice', assignments: 'assignments',
  exams: 'exams', foundation: 'foundation', library: 'library', mistakes: 'mistakes', plan: 'plan', progress: 'progress',
  admin: 'admin', search: 'search', more: 'more', enrich: 'enrich', groups: 'groups', class: 'class', attempts: 'attempts', survey: 'survey', official: 'official', grades: 'grades', contact: 'contact'
};
const BOTTOM = [['home', 'الرئيسية', 'home'], ['lessons', 'الدروس', 'book'], ['practice', 'التدريب', 'pencil'], ['exams', 'الاختبارات', 'clock'], ['more', 'المزيد', 'grid']];

function buildNav() {
  const side = $('#sidenav');
  const vis = SECTIONS.filter(s => !(s[4] && sectionHidden(s[0])) && (!TRAINER_ONLY.includes(s[0]) || isTrainer()) && !(isTrainer() && STUDENT_ONLY.includes(s[0])) && !(isGuest() && GUEST_HIDE.includes(s[0])));
  const link = s => `<a class="navlink" href="#/${s[0] === 'home' ? '' : s[0]}" data-sec="${s[0]}">${icon(s[2])}<span>${s[1]}</span></a>`;
  side.innerHTML = vis.filter(s => !NAV_GROUP_OF[s[0]]).map(link).join('') + NAV_GROUPS.map(([title, ids]) => {
    const items = ids.map(id => vis.find(s => s[0] === id)).filter(Boolean);
    return items.length ? `<div class="navhead">${title}</div>${items.map(link).join('')}` : '';
  }).join('');
  $('#bottomnav').innerHTML = BOTTOM.filter(b => !(b[0] === 'exams' && sectionHidden('exams'))).map(b => `<a class="bn" href="#/${b[0] === 'home' ? '' : b[0]}" data-sec="${b[0]}">${icon(b[2])}<span>${b[1]}</span></a>`).join('');
  $('#bottomnav').style.gridTemplateColumns = `repeat(${$('#bottomnav').children.length}, 1fr)`;
}

function setActive(sec) {
  const map = { lesson: 'lessons', search: 'home' };
  const s = map[sec] || sec;
  document.querySelectorAll('[data-sec]').forEach(a => a.classList.toggle('active', a.dataset.sec === s));
  const inMore = !['home', 'lessons', 'practice', 'exams', 'lesson', ''].includes(sec);
  const more = document.querySelector('.bn[data-sec="more"]');
  if (more && inMore) more.classList.add('active');
  $('#btnBack').hidden = !(['lesson', 'search'].includes(sec) || location.hash.replace(/^#\/?/, '').split('?')[0].includes('/'));
}

let cleanup = null;
async function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  let [pathPart, query = ''] = hash.split('?');
  pathPart = pathPart.split('#')[0];
  const parts = pathPart.split('/').filter(Boolean);
  const sec = parts[0] || '';
  const view = ROUTES[sec];
  if (TRAINER_ONLY.includes(view) && !isTrainer()) { location.hash = '#/'; return; } // أقسام المدرب للمدرب فقط
  if (isGuest() && GUEST_HIDE.includes(view)) { location.hash = '#/'; return; } // الزائر لا يرى الاختبار الرسمي ولا الدرجات ولا المجموعات
  const main = $('#main');
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* */ } }
  cleanup = null;
  if (!view) { main.innerHTML = `<div class="empty"><h2>الصفحة غير موجودة</h2><a class="btn" href="#/">العودة للرئيسية</a></div>`; return; }
  const secDef = SECTIONS.find(s => s[0] === sec);
  if (secDef && secDef[4] && sectionHidden(sec)) { main.innerHTML = `<div class="empty"><h2>هذا القسم غير متاح حاليًا</h2><p>قام المدرب بإخفائه مؤقتًا.</p><a class="btn" href="#/">العودة للرئيسية</a></div>`; return; }
  setActive(sec);
  try {
    // نطاق التقييم: يُطبق في التدريبات والواجبات والاختبارات وخطة المذاكرة ودفتر الأخطاء فقط
    setAssess(['practice', 'assignments', 'exams', 'plan', 'mistakes', 'class', 'official'].includes(view));
    const mod = await import(`./views/${view}.js`);
    const params = Object.fromEntries(new URLSearchParams(query));
    main.innerHTML = '';
    cleanup = await mod.render(main, parts.slice(1), params);
    const t = main.querySelector('h1')?.textContent;
    document.title = t ? `${t} | رياضيات 101` : 'رياضيات 101 | منصة الرياضيات التفاعلية';
    pageview('/' + (pathPart || 'home'), t || 'الرئيسية');
    if (!params.keepScroll) window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="empty"><h2>حدث خطأ أثناء فتح الصفحة</h2><p class="muted small">${esc(e.message)}</p><a class="btn" href="#/">العودة للرئيسية</a></div>`;
  }
}

function applyTheme(t) {
  const eff = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
  document.documentElement.dataset.theme = eff;
}

// احتساب وقت المذاكرة الفعلي (دقيقة لكل دقيقة نشاط)
function trackTime() {
  let lastAct = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
  setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastAct < 120000) store.addMinute(); }, 60000);
}

async function init() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // عند وصول نسخة جديدة من المنصة: إعادة تحميل الصفحة مرة واحدة تلقائيًا
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  }
  initStats();
  setTimeout(flushAttempts, 3000); addEventListener('online', flushAttempts);
  if (!(await gate())) return;
  if (currentSection() && !isTrainer() && !isGuest()) statEvent(`section-${currentSection()}`, `فتح المنصة — شعبة ${currentSection()}`);
  await loadConfig();
  buildNav();
  applyTheme(store.state.settings.theme || 'auto');
  $('#btnTheme').addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme;
    const next = cur === 'dark' ? 'light' : 'dark';
    store.setSetting('theme', next); applyTheme(next);
  });
  $('#btnBack').addEventListener('click', () => history.length > 1 ? history.back() : (location.hash = '#/'));
  $('#searchForm').addEventListener('submit', e => { e.preventDefault(); const q = $('#searchInput').value.trim(); if (q) location.hash = `#/search?q=${encodeURIComponent(q)}`; });
  addEventListener('hashchange', route);
  // انتظار تحميل KaTeX (ملف محلي صغير)
  if (!window.katex) await new Promise(r => { const s = document.querySelector('script[src*="katex"]'); s.addEventListener('load', r, { once: true }); setTimeout(r, 4000); });
  await route();
  trackTime();
}
init();
