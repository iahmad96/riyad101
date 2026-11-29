import { icon } from '../core/icons.js';
import { sectionHidden } from '../core/config.js';
import { SECTIONS } from '../app.js';

export function render(el) {
  const list = SECTIONS.filter(s => s[0] !== 'home' && !(s[4] && sectionHidden(s[0])));
  el.innerHTML = `<div class="page-head"><h1>جميع الأقسام</h1></div>
    <div class="grid g3">${list.map(s => `<a class="tile" href="#/${s[0]}"><span class="ti">${icon(s[2])}</span><b>${s[1]}</b></a>`).join('')}</div>`;
}
