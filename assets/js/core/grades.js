// درجات الطالب: ملف content/grades.json فيه درجات كل شعبة مشفّرة بكلمة سر الشعبة
// الطالب يرى درجة الاسم المسجّل به فقط
import { currentSection, gradesPw } from './gate.js';
import { getName } from './attempts.js';

export const normName = s => (s || '').replace(/\(؟\)|\.\.\.|[‏ـً-ْ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/\s+/g, '');
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let cache = null;

/** يعيد {st:'ok',r} أو {st:'pw'} (يحتاج كلمة سر الشعبة) أو {st:'none',name} أو {st:'err'} */
export async function myGrades() {
  const sec = currentSection(), name = getName();
  if (!sec || sec === 'trainer') return { st: 'err' };
  const pw = gradesPw(); if (!pw) return { st: 'pw' };
  try {
    const ck = sec + '|' + pw;
    if (!cache || cache.k !== ck) {
      const data = await (await fetch('./content/grades.json', { cache: 'no-store' })).json();
      const blob = data.s?.[sec]; if (!blob) return { st: 'none', name };
      const enc = new TextEncoder();
      const base = await crypto.subtle.importKey('raw', enc.encode(`riyad101:grades:${sec}:${pw}`), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode(data.salt), iterations: data.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const [iv, ct] = blob.split('.');
      cache = { k: ck, map: JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(iv) }, key, b64(ct)))), updated: data.updated };
    }
    const r = cache.map[normName(name)];
    return r ? { st: 'ok', r, updated: cache.updated } : { st: 'none', name };
  } catch { return { st: 'err' }; }
}
