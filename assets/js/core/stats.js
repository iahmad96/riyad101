// إحصائيات الاستخدام عبر GoatCounter (بدون بيانات شخصية): عدد الزيارات، الصفحات، ودخول كل شعبة
// لوحة الإحصائيات: https://math101.goatcounter.com
const ENDPOINT = 'https://math101.goatcounter.com/count';
let queue = [];

export function initStats() {
  if (!/github\.io$/.test(location.hostname)) return; // لا تُحسب التجارب المحلية
  if (document.querySelector('script[data-goatcounter]')) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = ENDPOINT;
  s.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
  s.onload = () => { const q = queue; queue = []; q.forEach(send); };
  document.head.appendChild(s);
}

function send(o) {
  try {
    if (JSON.parse(localStorage.getItem('riyad101:access:v1') || 'null')?.section === 'trainer') return; // لا تُحسب زيارات المدرب
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count(o);
    else queue.push(o);
  } catch { /* الإحصائيات لا تعطل المنصة */ }
}

export const pageview = (path, title) => send({ path, title });
export const statEvent = (name, title) => send({ path: name, title, event: true });
