// بوابة Math 101 على Cloudflare Pages: لا يُعطى أي ملف من المنصة إلا بعد كلمة مرور الشعبة أو المدرب.
// الجلسة: ملف تعريف (cookie) موقّع بمفتاح سري AUTH_KEY (متغير سري في إعدادات المشروع، وليس في الكود).

// SHA-256 لـ riyad101:<الشعبة>:<كلمة المرور> (نفس قيم gate.js)
const HASHES = {
  '25': 'efb58cd866c701aeb8209eb672da088bfba57975b850a4ad8279a135c4ab20df',
  '27': '446ccaae8a633a10c09ea116b7cfa31aa7b8aca07fd9cea435dc76c547e6af1d',
  '28': '11bf97c9da22690ff851d0d98aa8f411171052580b52175af7e39208901a53dc',
  '29': '568a237777a2e1c8d0c161351402248a9eaf42b08f79474e070096b09a4c6eca',
  '30': '4597d1f0751e6b144d33bb53dec8292d9c6e6fd413a72a2e6b57b11fbba8b4be',
  'trainer': '929e3f5008ba2f096e6e8d9bdabcecd722dfc20906815e12067292da9efc10f5',
};
const COOKIE = 'r101';
const MAX_AGE = 150 * 24 * 3600; // نهاية الفصل تقريبًا
// ملفات عامة لا تحتاج دخول (أيقونة وملف التطبيق فقط)
const PUBLIC = [/^\/manifest\.webmanifest$/, /^\/assets\/icons\//, /^\/favicon\.ico$/];

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
const safeEq = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const arDigits = s => String(s || '').trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

async function session(req, env) {
  if (!env.AUTH_KEY) return null;
  const m = (req.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [sec, exp, sig] = decodeURIComponent(m[1]).split('.');
  if (!HASHES[sec] || !(Number(exp) > Date.now() / 1000)) return null;
  return safeEq(await hmac(env.AUTH_KEY, `${sec}.${exp}`), sig || '') ? sec : null;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const page = (body, status = 200, headers = {}) => new Response(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Math 101</title><link rel="manifest" href="/manifest.webmanifest"><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f1d3a;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#1d2433}
.card{background:#fff;border-radius:18px;padding:26px 22px;width:min(92vw,380px);box-shadow:0 10px 40px rgba(0,0,0,.25)}
h1{margin:0 0 4px;font-size:1.4rem}p{color:#5b6475;margin:0 0 16px;font-size:.92rem;line-height:1.6}
label{display:block;font-size:.85rem;margin:12px 0 6px;color:#38415a}
select,input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #cfd6e4;border-radius:12px;font-size:1rem;font-family:inherit;background:#fff}
button{margin-top:18px;width:100%;padding:13px;border:0;border-radius:12px;background:#2e7d5b;color:#fff;font-size:1.05rem;font-family:inherit;cursor:pointer}
.err{background:#fdecea;color:#9c1c10;border-radius:10px;padding:10px;margin-top:12px;font-size:.9rem}.logo{width:48px;height:48px;border-radius:12px;background:#2e7d5b;color:#fff;display:grid;place-items:center;font-size:1.6rem;margin-bottom:10px}
</style></head><body>${body}</body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', ...headers } });

const loginForm = (err = '', sec = '') => page(`<form class="card" method="post" action="/__login">
  <div class="logo">Σ</div><h1>Math 101 · رياضيات 101</h1><p>المنصة خاصة بطلاب المقرر. اختر شعبتك واكتب كلمة المرور اللي أعطاك إياها المدرب.</p>
  <label for="s">الشعبة</label><select id="s" name="sec" required><option value="">اختر</option>${['25', '27', '28', '29', '30'].map(s => `<option value="${s}"${s === sec ? ' selected' : ''}>شعبة ${s}</option>`).join('')}<option value="trainer"${sec === 'trainer' ? ' selected' : ''}>المدرب</option></select>
  <label for="p">كلمة المرور</label><input id="p" name="pw" type="password" inputmode="text" autocomplete="current-password" required>
  <button>دخول</button>${err ? `<div class="err">${esc(err)}</div>` : ''}</form>`, err ? 401 : 200);

async function handle(req, env, next) {
    const url = new URL(req.url);
    const path = url.pathname;

    if (path === '/__logout') {
      return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, 'Cache-Control': 'no-store' } });
    }

    if (path === '/__login' && req.method === 'POST') {
      const f = await req.formData();
      const sec = String(f.get('sec') || ''), pw = arDigits(f.get('pw'));
      if (!env.AUTH_KEY) return loginForm('المنصة قيد الإعداد. حاول بعد قليل.', sec);
      const h = HASHES[sec] ? await sha(`riyad101:${sec}:${pw}`) : '';
      if (!h || !safeEq(h, HASHES[sec])) {
        await new Promise(r => setTimeout(r, 900)); // إبطاء محاولات التخمين
        return loginForm('كلمة المرور غير صحيحة لهذه الشعبة.', sec);
      }
      const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
      const tok = `${sec}.${exp}.${await hmac(env.AUTH_KEY, `${sec}.${exp}`)}`;
      // نجهّز دخول المنصة نفسها (حتى لا تُطلب كلمة المرور مرتين) ثم نفتحها
      const acc = JSON.stringify({ section: sec, hash: h, at: Date.now() });
      const gp = sec === 'trainer' ? '' : JSON.stringify({ s: sec, p: pw });
      return page(`<div class="card"><h1>تم الدخول ✓</h1><p>جاري فتح المنصة…</p></div><script>
try{localStorage.setItem('riyad101:access:v1',${JSON.stringify(acc)});${gp ? `localStorage.setItem('riyad101:grades-pw',${JSON.stringify(gp)});` : ''}}catch(e){}
location.replace('/');</script>`, 200, { 'Set-Cookie': `${COOKIE}=${encodeURIComponent(tok)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax` });
    }

    if (PUBLIC.some(r => r.test(path))) return next();

    const sec = await session(req, env);
    if (!sec) {
      const wantsHtml = (req.headers.get('Accept') || '').includes('text/html') || path === '/' || path.endsWith('.html');
      return wantsHtml ? loginForm() : new Response('Unauthorized', { status: 401, headers: { 'Cache-Control': 'no-store' } });
    }
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set('X-Frame-Options', 'DENY');
    out.headers.set('Referrer-Policy', 'no-referrer');
    out.headers.set('X-Robots-Tag', 'noindex');
    if (path.endsWith('.json') || path.startsWith('/content/')) out.headers.set('Cache-Control', 'private, no-cache');
    return out;
  }

export const onRequest = ({ request, env, next }) => handle(request, env, next);
