import { COURSE, ALL_LESSONS, store, esc, md, icon } from './_shared.js';
import { shuffle } from '../core/util.js';

export function collectItems() {
  const out = [];
  ALL_LESSONS.forEach(l => l.blocks.forEach((b, i) => {
    if (b.t !== 'law' && b.t !== 'def') return;
    const ex = l.blocks.slice(i + 1).find(x => x.t === 'ex');
    out.push({ id: b.id || `${l.id}-${i}`, kind: b.t, title: b.title, x: b.x, page: b.page, lesson: l, unit: l.unit, ex });
  }));
  return out;
}

const norm = s => String(s).replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

export function render(el, _, params) {
  const items = collectItems();
  let tab = params.tab || 'laws', unit = params.unit || '', favOnly = false, q = '';
  el.innerHTML = `
    <div class="page-head no-print"><h1>مكتبة القوانين والملخصات</h1><p class="muted">${items.filter(i => i.kind === 'law').length} قاعدة وقانونًا و${items.filter(i => i.kind === 'def').length} تعريفًا من الحقيبة، مع رقم الصفحة ورابط الدرس.</p></div>
    <div class="row no-print" style="margin-bottom:12px">
      <div class="seg" role="tablist">${[['laws', 'القوانين والتعريفات'], ['cards', 'بطاقات المراجعة'], ['sum', 'ملخصات الوحدات'], ['map', 'خرائط المفاهيم'], ['print', 'أوراق مراجعة']].map(([v, t]) => `<button type="button" role="tab" data-tab="${v}" class="${v === tab ? 'on' : ''}">${t}</button>`).join('')}</div>
    </div>
    <div class="row no-print" style="margin-bottom:12px">
      <select class="input" id="lu" style="max-width:280px"><option value="">كل الوحدات</option>${COURSE.units.map(u => `<option value="${u.id}" ${unit === u.id ? 'selected' : ''}>الوحدة ${u.n}: ${esc(u.title)}</option>`).join('')}</select>
      <input class="input" id="lq" type="search" placeholder="تصفية…" style="max-width:220px" aria-label="تصفية القوانين">
      <label class="check"><input type="checkbox" id="lf"> ★ المفضلة فقط</label>
    </div>
    <div id="lib"></div>`;
  const box = el.querySelector('#lib');
  const filtered = () => items.filter(i => (!unit || i.unit === unit) && (!favOnly || store.isFav(i.id)) && (!q || norm(i.title + ' ' + i.x).includes(norm(q))));

  const draw = () => {
    el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const list = filtered();
    if (tab === 'laws') {
      box.innerHTML = list.length ? COURSE.units.filter(u => list.some(i => i.unit === u.id)).map(u => `
        <h2>الوحدة ${u.n}: ${esc(u.title)}</h2>
        ${list.filter(i => i.unit === u.id).map(i => `
          <div class="box ${i.kind === 'law' ? 'box-law' : 'box-def'}" style="margin-bottom:10px">
            <div class="bt"><span class="tag">${i.kind === 'law' ? 'قاعدة' : 'تعريف'}</span>${md(i.title || '')}<span class="pref">ص ${i.page ?? i.lesson.pages[0]}</span>
              <button type="button" class="fav ${store.isFav(i.id) ? 'on' : ''}" data-fav="${i.id}" aria-label="المفضلة">★</button></div>
            <div>${md(i.x)}</div>
            ${i.ex ? `<details style="margin-top:6px"><summary class="small">مثال مختصر</summary><div class="small">${md(i.ex.q)}<br>← ${md(i.ex.s[i.ex.s.length - 1])}</div></details>` : ''}
            <a class="small" href="#/lesson/${i.lesson.id}">الدرس: ${esc(i.lesson.title)}</a>
          </div>`).join('')}`).join('') : '<div class="empty">لا توجد عناصر مطابقة.</div>';
      box.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on', store.toggleFav(b.dataset.fav)); if (favOnly) draw(); }));
    }
    if (tab === 'cards') {
      let deck = shuffle(list), k = 0, flipped = false;
      const card = () => {
        if (!deck.length) { box.innerHTML = '<div class="empty">لا توجد بطاقات. غيّر التصفية.</div>'; return; }
        const c = deck[k];
        box.innerHTML = `<p class="muted small center">بطاقة ${k + 1} من ${deck.length} — اضغط على البطاقة لقلبها</p>
          <div class="card flash" tabindex="0" role="button" aria-label="اقلب البطاقة"><div class="face">${flipped ? md(c.x) : `<h2>${md(c.title || '')}</h2><p class="muted">${c.kind === 'law' ? 'ما نص القاعدة؟' : 'ما التعريف؟'} تذكّر ثم اقلب البطاقة.</p><span class="chip">${esc(c.lesson.title)}</span>`}</div></div>
          <div class="row" style="justify-content:center"><button type="button" class="btn" data-c="prev">→ السابقة</button><button type="button" class="btn btn-primary" data-c="flip">اقلب</button><button type="button" class="btn" data-c="next">التالية ←</button>
          <button type="button" class="fav ${store.isFav(c.id) ? 'on' : ''}" data-c="fav" aria-label="المفضلة">★</button></div>`;
        const flip = () => { flipped = !flipped; card(); };
        box.querySelector('.flash').addEventListener('click', flip);
        box.querySelector('.flash').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
        box.querySelector('[data-c=flip]').addEventListener('click', flip);
        box.querySelector('[data-c=next]').addEventListener('click', () => { k = (k + 1) % deck.length; flipped = false; card(); });
        box.querySelector('[data-c=prev]').addEventListener('click', () => { k = (k - 1 + deck.length) % deck.length; flipped = false; card(); });
        box.querySelector('[data-c=fav]').addEventListener('click', e => e.target.classList.toggle('on', store.toggleFav(c.id)));
      };
      card();
    }
    if (tab === 'sum') {
      box.innerHTML = COURSE.units.filter(u => !unit || u.id === unit).map(u => `
        <div class="card"><h2>الوحدة ${u.n}: ${esc(u.title)} <span class="chip">ص${u.pages[0]}–${u.pages[1]}</span></h2>
          <p><b>الهدف العام:</b> ${esc(u.goal)}</p>
          <p><b>الأهداف التفصيلية:</b></p><ul>${u.objectives.map(o => `<li>${md(o)}</li>`).join('')}</ul>
          ${u.lessons.map(l => `<h3 style="margin-top:12px"><a href="#/lesson/${l.id}">${md(l.title)}</a></h3><ul class="summary">${l.summary.map(s => `<li>${md(s)}</li>`).join('')}</ul>`).join('')}
        </div>`).join('');
    }
    if (tab === 'map') {
      box.innerHTML = COURSE.units.filter(u => !unit || u.id === unit).map(u => `<div class="card"><h2>خريطة مفاهيم: ${esc(u.title)}</h2><div class="cmap">${conceptMap(u)}</div></div>`).join('');
    }
    if (tab === 'print') {
      const us = COURSE.units.filter(u => !unit || u.id === unit);
      box.innerHTML = `<div class="no-print row" style="margin-bottom:10px"><button type="button" class="btn btn-primary" id="pr">${icon('doc')} طباعة ورقة المراجعة / حفظ PDF</button><span class="muted small">اختر وحدة من القائمة أعلاه لطباعة ورقة واحدة، أو اترك «كل الوحدات».</span></div>
        <div class="print-sheet card">${us.map(u => `<div class="ph"><b>ورقة مراجعة — رياضيات 101 — الوحدة ${u.n}: ${esc(u.title)}</b></div>
          ${items.filter(i => i.unit === u.id && i.kind === 'law').map(i => `<div class="pq"><b>${md(i.title || '')}</b> <span class="muted small">(ص${i.page ?? ''})</span><div>${md(i.x)}</div></div>`).join('')}`).join('<div style="break-before:page"></div>')}</div>`;
      box.querySelector('#pr').addEventListener('click', () => window.print());
    }
  };
  el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
  el.querySelector('#lu').addEventListener('change', e => { unit = e.target.value; draw(); });
  el.querySelector('#lq').addEventListener('input', e => { q = e.target.value.trim(); draw(); });
  el.querySelector('#lf').addEventListener('change', e => { favOnly = e.target.checked; draw(); });
  draw();
}

// خريطة مفاهيم بسيطة: الوحدة ← الدروس ← أهم القواعد
function conceptMap(u) {
  const W = 760, colW = W / u.lessons.length;
  const wrap = (s, n) => { const w = String(s).replace(/\$[^$]*\$/g, '').replace(/[()]/g, '').trim().split(/\s+/); const lines = []; let cur = ''; w.forEach(x => { if ((cur + ' ' + x).trim().length > n) { if (cur) lines.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); if (cur) lines.push(cur); return lines.slice(0, 3); };
  let svg = `<svg viewBox="0 0 ${W} 330" role="img" aria-label="خريطة مفاهيم الوحدة">`;
  const rootLines = wrap(u.title, 40);
  svg += `<g class="node root"><rect x="${W / 2 - 150}" y="10" width="300" height="44" rx="10"/>${rootLines.map((t, i) => `<text x="${W / 2}" y="${36 + i * 14 - (rootLines.length - 1) * 7}" text-anchor="middle">${esc(t)}</text>`).join('')}</g>`;
  u.lessons.forEach((l, i) => {
    const cx = W - (i + 0.5) * colW;
    const lines = wrap(l.title, Math.max(10, Math.floor(colW / 8)));
    svg += `<path d="M${W / 2} 54 C ${W / 2} 90, ${cx} 80, ${cx} 110"/>`;
    svg += `<g class="node"><a href="#/lesson/${l.id}"><rect x="${cx - colW / 2 + 6}" y="110" width="${colW - 12}" height="${20 + lines.length * 15}" rx="8"/>${lines.map((t, k) => `<text x="${cx}" y="${126 + k * 15}" text-anchor="middle">${esc(t)}</text>`).join('')}</a></g>`;
    const laws = l.blocks.filter(b => b.t === 'law' || b.t === 'def').slice(0, 3);
    laws.forEach((b, k) => {
      const y = 190 + k * 44, t = wrap(b.title || '', Math.max(10, Math.floor(colW / 8)))[0] || '';
      svg += `<path d="M${cx} ${k ? y - 16 : 130 + lines.length * 15} L${cx} ${y}"/><g class="node"><rect x="${cx - colW / 2 + 12}" y="${y}" width="${colW - 24}" height="28" rx="6" style="stroke-dasharray:4 3"/><text x="${cx}" y="${y + 18}" text-anchor="middle" style="font-size:11.5px">${esc(t)}</text></g>`;
    });
  });
  return svg + '</svg>';
}
