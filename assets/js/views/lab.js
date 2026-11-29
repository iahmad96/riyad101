import { COURSE, esc, icon } from './_shared.js';
import { TOOLS, mountTool } from '../engine/visuals.js';

const GROUPS = [['u1', 'المجموعات'], ['u2', 'العمليات على الأعداد'], ['u3', 'كثيرات الحدود'], ['u4', 'المصفوفات والمحددات'], ['u5', 'المعادلات'], ['u6', 'الهندسة'], ['found', 'التأسيس']];

export function render(el, [tool]) {
  if (tool && TOOLS[tool]) {
    const T = TOOLS[tool];
    el.innerHTML = `<div class="crumbs"><a href="#/lab">مختبر الرياضيات</a></div>
      <div class="page-head"><h1>${esc(T.title)}</h1><p class="muted">${esc(T.desc)}</p></div>
      <div class="lab-tool" id="tool"></div>
      <p class="muted small" style="margin-top:10px">غيّر القيم وراقب أثرها مباشرة. الهدف أن تفهم المفهوم بالتجربة وليس بالقراءة فقط.</p>`;
    mountTool(el.querySelector('#tool'), tool);
    return;
  }
  el.innerHTML = `<div class="page-head"><h1>مختبر الرياضيات التفاعلي</h1><p class="muted">${Object.keys(TOOLS).length} أداة بصرية مرتبطة بموضوعات المقرر. غيّر القيم وشاهد النتيجة فورًا.</p></div>
    ${GROUPS.map(([u, t]) => { const ts = Object.entries(TOOLS).filter(([, x]) => x.unit === u); if (!ts.length) return ''; const un = COURSE.units.find(x => x.id === u);
      return `<h2 style="margin-top:14px">${un ? `الوحدة ${un.n}: ` : ''}${t}</h2><div class="grid g3">${ts.map(([k, x]) => `<a class="tile" href="#/lab/${k}"><span class="ti">${icon('lab')}</span><b>${esc(x.title)}</b><small>${esc(x.desc)}</small></a>`).join('')}</div>`; }).join('')}`;
}
