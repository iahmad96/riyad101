// «تواصل مع المدرب»: الطالب يكتب رسالته هنا، وتصل للمدرب على تيليجرام عبر بوت
// الإرسال يمر بـ Apps Script (رمز البوت محفوظ هناك فقط، وليس في المنصة)
import { ATTEMPTS_URL } from '../../../content/attempts-config.js';
import { currentSection } from '../core/gate.js';
import { getName } from '../core/attempts.js';
import { esc, toast, uid } from '../core/util.js';

const LOG = 'riyad101:msg-log', DEV = 'riyad101:dev-id';
const MAX_PER_HOUR = 3, MAX_LEN = 800;
const sentLastHour = () => { try { return JSON.parse(localStorage.getItem(LOG) || '[]').filter(t => Date.now() - t < 3600e3); } catch { return []; } };
const devId = () => { try { let d = localStorage.getItem(DEV); if (!d) { d = uid(); localStorage.setItem(DEV, d); } return d; } catch { return 'x'; } };

export function render(el) {
  el.innerHTML = `<div class="page-head"><h1>تواصل مع المدرب</h1><p class="muted">عندك سؤال أو استفسار أو ملاحظة؟ اكتبها هنا وتصل للمدرب مباشرة، ومعها اسمك وشعبتك.</p></div>
    <form class="card" id="cForm" style="max-width:640px">
      <p class="small muted" style="margin-top:0">المرسل: <b>${esc(getName() || '—')}</b> · شعبة ${esc(currentSection() || '')}</p>
      <textarea class="input" id="cText" rows="6" maxlength="${MAX_LEN}" placeholder="اكتب رسالتك…" style="width:100%;resize:vertical"></textarea>
      <div class="row" style="margin-top:8px"><span class="small muted" id="cCount">0 / ${MAX_LEN}</span><span class="spacer"></span><button class="btn btn-primary">إرسال</button></div>
      <p class="small muted">يرد المدرب عليك في القاعة أو بالطريقة المعتادة. لا ترسل أكثر من ${MAX_PER_HOUR} رسائل في الساعة. للأعذار الرسمية راجع المدرب مباشرة.</p>
    </form>`;
  const ta = el.querySelector('#cText'), cnt = el.querySelector('#cCount');
  ta.addEventListener('input', () => { cnt.textContent = `${ta.value.length} / ${MAX_LEN}`; });
  el.querySelector('#cForm').addEventListener('submit', async e => {
    e.preventDefault();
    const text = ta.value.trim();
    if (text.length < 3) return toast('اكتب رسالتك أولًا', 'bad');
    const log = sentLastHour();
    if (log.length >= MAX_PER_HOUR) return toast('وصلت للحد: 3 رسائل في الساعة. حاول لاحقًا', 'bad');
    if (!ATTEMPTS_URL || !navigator.onLine) return toast('لا يوجد اتصال، حاول لاحقًا', 'bad');
    const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'جاري الإرسال…';
    try {
      await fetch(ATTEMPTS_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ type: 'msg', sec: currentSection() || '', name: getName() || 'بدون اسم', text: text.slice(0, MAX_LEN), dev: devId(), at: Date.now() }) });
      try { localStorage.setItem(LOG, JSON.stringify([...log, Date.now()])); } catch { /* */ }
      ta.value = ''; cnt.textContent = `0 / ${MAX_LEN}`;
      e.target.insertAdjacentHTML('beforeend', '<div class="fb fb-ok" style="margin-top:8px">تم إرسال رسالتك للمدرب ✅</div>');
    } catch { toast('تعذّر الإرسال، حاول مرة أخرى', 'bad'); }
    finally { btn.disabled = false; btn.textContent = 'إرسال'; }
  });
}
