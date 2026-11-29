// إعدادات المدرب: تُقرأ من content/overrides.json (المنشور للجميع)
// ويمكن للمدرب معاينة تعديلاته محليًا قبل تصديرها ورفعها للمستودع.
import { safeStore } from './util.js';

const DRAFT_KEY = 'riyad101:admin-draft';
const PREVIEW_KEY = 'riyad101:admin-preview';

export const DEFAULTS = {
  version: 1,
  updatedAt: null,
  announcements: [],          // [{id, title, body, date, pinned}]
  hiddenSections: [],         // معرفات الأقسام المخفية: lab, assignments, exams, foundation, library, mistakes, plan
  examLessons: [],            // الدروس المطلوبة في الاختبار القادم (فارغ = الكل)
  exam: {
    lessonCount: 5, lessonMinutes: 10,
    unitCount: 15, unitMinutes: 30,
    midtermUnits: ['u1', 'u2', 'u3'], midtermCount: 25, midtermMinutes: 60,
    finalCount: 40, finalMinutes: 90,
    bookShare: 0.35,
    // توزيع الدرجات بين مستويات الصعوبة (نسب مئوية)
    levelMix: { 1: 30, 2: 50, 3: 20 },
    totalMarks: 100
  },
  customQuestions: [],        // [{id, unit, skill, level, prompt, options[], correct, hint, solution}]
  attachments: [],            // [{id, title, url, unit}]
  lessonNotes: {}             // {lessonId: 'ملاحظة من المدرب'}
};

let published = structuredClone(DEFAULTS);

export async function loadConfig() {
  try {
    const r = await fetch('content/overrides.json', { cache: 'no-cache' });
    if (r.ok) published = merge(DEFAULTS, await r.json());
  } catch { /* لا يوجد ملف منشور: نستخدم الافتراضي */ }
}

function merge(base, over) {
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(over || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = { ...out[k], ...v };
    else out[k] = v;
  }
  return out;
}

export const isPreview = () => safeStore.get(PREVIEW_KEY, false) === true;
export function setPreview(on) { safeStore.set(PREVIEW_KEY, !!on); }

export function getConfig() {
  if (isPreview()) { const d = safeStore.get(DRAFT_KEY, null); if (d) return merge(DEFAULTS, d); }
  return published;
}
export function getPublished() { return published; }
export function getDraft() { return merge(DEFAULTS, safeStore.get(DRAFT_KEY, null) || published); }
export function saveDraft(d) { d.updatedAt = new Date().toISOString(); safeStore.set(DRAFT_KEY, d); }
export function clearDraft() { safeStore.del(DRAFT_KEY); }
export const sectionHidden = id => (getConfig().hiddenSections || []).includes(id);
