// مسابقة المجموعات: النقاط المنشورة في content/groups.json، وتعديلات المدرب غير المنشورة تُحفظ كمسودة في جهازه
// النشر: مباشرة إلى GitHub برمز وصول يحفظه المدرب في جهازه فقط (لا يُرفع للمستودع)، أو بتنزيل الملف وإرساله.
import { uid } from './util.js';

const DRAFT = 'riyad101:groups-draft:v1';
const TOKEN = 'riyad101:gh-token';
const REPO = 'iahmad96/riyad101', PATH = 'content/groups.json';
let published = null;

export async function loadGroups(force = false) {
  if (published && !force) return published;
  try {
    const r = await fetch('content/groups.json?t=' + Date.now(), { cache: 'no-store' });
    published = r.ok ? await r.json() : null;
  } catch { published = null; }
  if (!published || !published.sections) published = { version: 1, updatedAt: null, sections: {}, log: [] };
  published.log ||= [];
  return published;
}

const readDraft = () => { try { return JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch { return null; } };
const writeDraft = d => { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* */ } };
export const hasDraft = () => !!readDraft();
export function pendingCount() { const d = readDraft(); return d ? d.log.length + d.deleted.length + (d.sections ? 1 : 0) : 0; }
export function discardDraft() { localStorage.removeItem(DRAFT); }

function merge(pub, d) {
  if (!d) return pub;
  const del = new Set(d.deleted || []);
  const ids = new Set();
  const log = [...(pub.log || []), ...(d.log || [])].filter(e => !del.has(e.id) && !ids.has(e.id) && ids.add(e.id));
  return { ...pub, sections: d.sections || pub.sections, log };
}

/** البيانات كما يراها المدرب (المنشور + المسودة) */
export async function current() { return merge(await loadGroups(), readDraft()); }
/** البيانات كما يراها الطالب (المنشور فقط) */
export const publishedData = () => loadGroups();

function edit(fn) { const d = readDraft() || { log: [], deleted: [], sections: null }; fn(d); writeDraft(d); }

export function addPoints(sec, g, pts, reason) {
  const e = { id: uid(), sec, g, pts, reason: reason || 'مشاركة', at: Date.now() };
  edit(d => d.log.push(e));
  return e;
}
export function removeEntry(id) {
  edit(d => { const i = d.log.findIndex(e => e.id === id); if (i >= 0) d.log.splice(i, 1); else d.deleted.push(id); });
}
export async function setGroups(sec, names) {
  const cur = await current();
  const sections = JSON.parse(JSON.stringify(cur.sections));
  sections[sec] = { groups: names };
  edit(d => { d.sections = sections; });
}

export function totals(data, sec) {
  const names = data.sections?.[sec]?.groups || [];
  const t = names.map((name, g) => ({ g, name, pts: 0, n: 0 }));
  for (const e of data.log) if (e.sec === sec && t[e.g]) { t[e.g].pts += e.pts; t[e.g].n++; }
  return t;
}
export const ranked = t => [...t].sort((a, b) => b.pts - a.pts || a.g - b.g);

// ===== النشر =====
export const getToken = () => { try { return localStorage.getItem(TOKEN) || ''; } catch { return ''; } };
export const setToken = v => { try { v ? localStorage.setItem(TOKEN, v.trim()) : localStorage.removeItem(TOKEN); } catch { /* */ } };

const b64 = s => btoa(unescape(encodeURIComponent(s)));
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));

export async function publish() {
  const token = getToken();
  if (!token) throw new Error('no-token');
  const H = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  const url = `https://api.github.com/repos/${REPO}/contents/${PATH}`;
  const g = await fetch(url + '?ref=main', { headers: H, cache: 'no-store' });
  if (g.status === 401 || g.status === 403) throw new Error('auth');
  if (!g.ok) throw new Error('net');
  const j = await g.json();
  const latest = JSON.parse(unb64(j.content));
  latest.log ||= [];
  const merged = merge(latest, readDraft());
  merged.updatedAt = new Date().toISOString();
  const body = { message: 'تحديث نقاط المجموعات', content: b64(JSON.stringify(merged, null, 2) + '\n'), sha: j.sha, branch: 'main' };
  const p = await fetch(url, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (p.status === 401 || p.status === 403) throw new Error('auth');
  if (p.status === 409) throw new Error('conflict');
  if (!p.ok) throw new Error('net');
  discardDraft();
  published = merged;
  return merged;
}

export async function exportJson() {
  const data = await current();
  return JSON.stringify({ ...data, updatedAt: new Date().toISOString() }, null, 2);
}
