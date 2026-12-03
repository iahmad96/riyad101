// مسابقة المجموعات
// - المنشور في content/groups.json: أسماء المجموعات ونقاطها (يراها المتدربون).
// - أسماء الطلاب والملاحظات السلوكية: مشفّرة داخل نفس الملف (حقل secret) بمفتاح يعرفه المدرب فقط،
//   لأن المستودع عام. المفتاح يُدخل مرة واحدة على كل جهاز ويُحفظ فيه فقط.
// - تعديلات المدرب غير المنشورة تُحفظ كمسودة في جهازه، والنشر مباشرة إلى GitHub برمز وصول محفوظ في جهازه.
import { uid } from './util.js';

const DRAFT = 'riyad101:groups-draft:v2';
const OLD_DRAFT = 'riyad101:groups-draft:v1';
const TOKEN = 'riyad101:gh-token';
const KEYCODE = 'riyad101:groups-key';
const REPO = 'iahmad96/riyad101', PATH = 'content/groups.json';
export const COLORS = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8'];
export const NOTE_TYPES = ['إزعاج', 'عدم التزام بالمهمة', 'تأخر', 'عدم إحضار الأدوات', 'استخدام الجوال', 'أخرى'];
export const NOTE_REASON = 'خصم سلوك'; // السبب الذي يراه المتدربون في سجل النقاط

try { localStorage.removeItem(OLD_DRAFT); } catch { /* */ }

// ===== التشفير (AES-GCM بمفتاح مشتق من رمز المدرب) =====
const enc = new TextEncoder(), dec = new TextDecoder();
const toB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const normCode = s => String(s || '')
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
  .toUpperCase().replace(/[^A-Z0-9]/g, '');
const keyCache = new Map();
async function deriveKey(code) {
  code = normCode(code);
  if (keyCache.has(code)) return keyCache.get(code);
  // deriveBits ثم importKey: نفس المفتاح الناتج عن deriveKey، لكنه أوسع دعمًا في Safari
  const base = await crypto.subtle.importKey('raw', enc.encode(code), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('riyad101:groups:v1'), iterations: 150000, hash: { name: 'SHA-256' } }, base, 256);
  const k = await crypto.subtle.importKey('raw', bits, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  keyCache.set(code, k); return k;
}
async function seal(obj, code) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await deriveKey(code), enc.encode(JSON.stringify(obj)));
  return { v: 1, iv: toB64(iv), ct: toB64(ct) };
}
async function open(secret, code) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(secret.iv) }, await deriveKey(code), fromB64(secret.ct));
  return JSON.parse(dec.decode(pt));
}
export const getKeyCode = () => { try { return localStorage.getItem(KEYCODE) || ''; } catch { return ''; } };
/** يتحقق من الرمز ويحفظه: true نجاح، false مفتاح خاطئ، 'short' ناقص، أو نص الخطأ التقني */
export async function unlock(code) {
  if (normCode(code).length !== 20) return 'short';
  if (!window.crypto?.subtle) return 'nocrypto';
  const pub = await loadGroups(true);
  if (pub.secret) {
    try { await open(pub.secret, code); }
    catch (e) { return e?.name === 'OperationError' ? false : `${e?.name || 'Error'}: ${e?.message || e}`; }
  }
  try { localStorage.setItem(KEYCODE, normCode(code)); } catch { /* */ }
  privCache = null; return true;
}
export function lock() { try { localStorage.removeItem(KEYCODE); } catch { /* */ } privCache = null; }

// ===== المنشور =====
let published = null, privCache = null;
const EMPTY_PRIV = () => ({ students: {}, notes: [] });

export async function loadGroups(force = false) {
  if (published && !force) return published;
  try {
    const r = await fetch('content/groups.json?t=' + Date.now(), { cache: 'no-store' });
    published = r.ok ? await r.json() : null;
  } catch { published = null; }
  if (!published || !published.sections) published = { version: 2, updatedAt: null, sections: {}, log: [] };
  published.log ||= [];
  if (force) privCache = null;
  return published;
}

/** البيانات الخاصة المنشورة بعد فك تشفيرها، أو null إن لم يتوفر المفتاح الصحيح */
async function publishedPriv() {
  const pub = await loadGroups();
  if (!pub.secret) return EMPTY_PRIV();
  const code = getKeyCode(); if (!code) return null;
  if (privCache && privCache.ct === pub.secret.ct) return privCache.data;
  try { const data = await open(pub.secret, code); privCache = { ct: pub.secret.ct, data }; return data; }
  catch { return null; }
}

// ===== المسودة =====
const blankDraft = () => ({ log: [], deleted: [], sections: null, students: null, notes: [], notesDeleted: [] });
const readDraft = () => { try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); return d ? { ...blankDraft(), ...d } : null; } catch { return null; } };
const writeDraft = d => { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* */ } };
export const hasDraft = () => !!readDraft();
export function pendingCount() {
  const d = readDraft(); if (!d) return 0;
  return d.log.length + d.deleted.length + d.notes.length + d.notesDeleted.length + (d.sections ? 1 : 0) + (d.students ? 1 : 0);
}
export function discardDraft() { try { localStorage.removeItem(DRAFT); } catch { /* */ } }
function edit(fn) { const d = readDraft() || blankDraft(); fn(d); writeDraft(d); }

const mergeById = (base, add, del) => {
  const gone = new Set(del || []), seen = new Set();
  return [...(base || []), ...(add || [])].filter(e => !gone.has(e.id) && !seen.has(e.id) && seen.add(e.id));
};
function merge(pub, priv, d) {
  const out = { ...pub, log: mergeById(pub.log, d?.log, d?.deleted), sections: d?.sections || pub.sections };
  if (priv) out.priv = { students: d?.students || priv.students || {}, notes: mergeById(priv.notes, d?.notes, d?.notesDeleted) };
  return out;
}

/** البيانات كما يراها المدرب (المنشور + المسودة). priv = null إذا كانت البيانات الخاصة مقفلة */
export async function current() {
  const pub = await loadGroups();
  const priv = await publishedPriv();
  const data = merge(pub, priv, readDraft());
  data.locked = !priv; data.hasSecret = !!pub.secret;
  if (!data.priv) data.priv = null;
  return data;
}
/** البيانات كما يراها المتدرب (المنشور فقط، بدون أسماء أو ملاحظات) */
export const publishedData = () => loadGroups();

// ===== التعديل =====
export const groupsOf = (data, sec) => data.sections?.[sec]?.groups || [];

export function addPoints(sec, g, pts, reason, extra = {}) {
  const e = { id: uid(), sec, g, pts, reason: reason || 'مشاركة', at: Date.now(), ...extra };
  edit(d => d.log.push(e));
  return e;
}
/** نتائج مسابقة: [{g, pts}] بنفس السبب والوقت */
export function addContest(sec, reason, rows) {
  const b = uid(), at = Date.now();
  edit(d => rows.forEach(r => d.log.push({ id: uid(), sec, g: r.g, pts: r.pts, reason, at, b })));
}
// حذف خصم مرتبط بملاحظة يُبقي الملاحظة؛ خصم الملاحظة يُقرأ من السجل (noteDeduction)
export function removeEntry(id) {
  edit(d => { const i = d.log.findIndex(x => x.id === id); if (i >= 0) d.log.splice(i, 1); else d.deleted.push(id); });
}
export const noteDeduction = (data, noteId) => data.log.filter(e => e.n === noteId).reduce((s, e) => s + e.pts, 0);

export async function addNote(sec, g, k, text, pts) {
  const id = uid(), at = Date.now();
  pts = -Math.abs(pts || 0);
  edit(d => {
    d.notes.push({ id, sec, g, k, text: text || '', pts, at });
    if (pts) d.log.push({ id: uid(), sec, g, pts, reason: NOTE_REASON, at, n: id });
  });
}
export async function removeNote(id) {
  const data = await current();
  const linked = data.log.filter(e => e.n === id).map(e => e.id);
  edit(d => {
    const i = d.notes.findIndex(x => x.id === id); if (i >= 0) d.notes.splice(i, 1); else d.notesDeleted.push(id);
    for (const lid of linked) { const j = d.log.findIndex(x => x.id === lid); if (j >= 0) d.log.splice(j, 1); else d.deleted.push(lid); }
  });
}

/** يحفظ مجموعات شعبة كاملة: groups = [{id, name, color, students}] */
export async function saveSection(sec, groups, { resetPoints = false } = {}) {
  const data = await current();
  if (data.locked) throw new Error('locked');
  const sections = JSON.parse(JSON.stringify(data.sections || {}));
  sections[sec] = { groups: groups.map(({ id, name, color }) => ({ id, name, color })) };
  const students = JSON.parse(JSON.stringify(data.priv.students || {}));
  const oldIds = groupsOf(data, sec).map(g => g.id);
  oldIds.forEach(id => { if (!groups.some(g => g.id === id)) delete students[id]; });
  groups.forEach(g => { students[g.id] = g.students || []; });
  const dropLog = resetPoints ? data.log.filter(e => e.sec === sec).map(e => e.id) : data.log.filter(e => e.sec === sec && !groups.some(g => g.id === e.g)).map(e => e.id);
  const dropNotes = resetPoints ? data.priv.notes.filter(n => n.sec === sec).map(n => n.id) : data.priv.notes.filter(n => n.sec === sec && !groups.some(g => g.id === n.g)).map(n => n.id);
  edit(d => {
    d.sections = sections; d.students = students;
    for (const id of dropLog) { const j = d.log.findIndex(x => x.id === id); if (j >= 0) d.log.splice(j, 1); else d.deleted.push(id); }
    for (const id of dropNotes) { const j = d.notes.findIndex(x => x.id === id); if (j >= 0) d.notes.splice(j, 1); else d.notesDeleted.push(id); }
  });
}
export const newGroup = (i, used = []) => ({ id: uid(), name: 'مجموعة ' + (i + 1), color: COLORS.find(c => !used.includes(c)) || COLORS[i % 8], students: [] });

// ===== الحساب =====
export function totals(data, sec) {
  const t = groupsOf(data, sec).map((x, i) => ({ g: x.id, i, name: x.name, color: x.color || COLORS[i % 8], pts: 0, n: 0 }));
  const by = Object.fromEntries(t.map(x => [x.g, x]));
  for (const e of data.log) if (e.sec === sec && by[e.g]) { by[e.g].pts += e.pts; by[e.g].n++; }
  return t;
}
export const ranked = t => [...t].sort((a, b) => b.pts - a.pts || a.i - b.i);

// ===== النشر =====
export const getToken = () => { try { return localStorage.getItem(TOKEN) || ''; } catch { return ''; } };
export const setToken = v => { try { v ? localStorage.setItem(TOKEN, v.trim()) : localStorage.removeItem(TOKEN); } catch { /* */ } };

const b64 = s => btoa(unescape(encodeURIComponent(s)));
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));

/** يبني الملف المنشور من أحدث نسخة + المسودة، ويعيد تشفير الجزء الخاص إن تغيّر */
async function build(latest) {
  latest.log ||= [];
  const d = readDraft();
  const privChanged = !!(d && (d.students || d.notes.length || d.notesDeleted.length));
  const out = { version: 2, updatedAt: new Date().toISOString(), sections: d?.sections || latest.sections, log: mergeById(latest.log, d?.log, d?.deleted) };
  if (privChanged) {
    const code = getKeyCode(); if (!code) throw new Error('locked');
    let priv = EMPTY_PRIV();
    if (latest.secret) { try { priv = await open(latest.secret, code); } catch { throw new Error('locked'); } }
    const m = merge({ log: [] }, priv, d).priv;
    out.secret = await seal(m, code);
  } else if (latest.secret) out.secret = latest.secret;
  return out;
}

export async function publish() {
  const token = getToken();
  if (!token) throw new Error('no-token');
  const H = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  const url = `https://api.github.com/repos/${REPO}/contents/${PATH}`;
  const g = await fetch(url + '?ref=main', { headers: H, cache: 'no-store' });
  if (g.status === 401 || g.status === 403) throw new Error('auth');
  if (!g.ok) throw new Error('net');
  const j = await g.json();
  const merged = await build(JSON.parse(unb64(j.content)));
  const body = { message: 'تحديث نقاط المجموعات', content: b64(JSON.stringify(merged, null, 2) + '\n'), sha: j.sha, branch: 'main' };
  const p = await fetch(url, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (p.status === 401 || p.status === 403) throw new Error('auth');
  if (p.status === 409) throw new Error('conflict');
  if (!p.ok) throw new Error('net');
  discardDraft();
  published = merged; privCache = null;
  return merged;
}

/** ملف groups.json جاهز للرفع (الأسماء والملاحظات مشفرة) */
export async function exportJson() {
  const pub = await loadGroups(true);
  return JSON.stringify(await build(JSON.parse(JSON.stringify(pub))), null, 2);
}
/** نسخة احتياطية مقروءة للمدرب (فيها الأسماء والملاحظات بدون تشفير) */
export async function exportBackup() {
  const data = await current();
  return JSON.stringify({ exportedAt: new Date().toISOString(), sections: data.sections, log: data.log, students: data.priv?.students || null, notes: data.priv?.notes || null }, null, 2);
}
