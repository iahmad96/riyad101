// حفظ تقدم المتدرب محليًا (LocalStorage) مع واجهة قابلة للربط بمزامنة سحابية مستقبلًا
import { safeStore, today, addDays, uid } from './util.js';

const KEY = 'riyad101:progress:v1';
const SR_INTERVALS = [1, 2, 4, 8, 16]; // أيام التكرار المتباعد (صناديق لايتنر)

function blank() {
  return {
    version: 1,
    createdAt: Date.now(),
    lessons: {},      // id -> {opened, visits, quizBest, completed, lastVisit}
    skills: {},       // id -> {a, c, ema, last}
    attempts: [],     // [{t, s, ok, src}]
    exams: [],        // نتائج الاختبارات
    mistakes: {},     // دفتر الأخطاء
    favorites: [],    // معرفات القوانين المفضلة
    plan: null,       // خطة المذاكرة
    log: {},          // date -> {q, ok, min}
    lastLesson: null,
    diagnostic: null, // نتيجة الاختبار التشخيصي
    settings: { theme: 'auto', keyboard: true }
  };
}

let state = Object.assign(blank(), safeStore.get(KEY, {}));
let timer = null;
const listeners = new Set();

function save() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (state.attempts.length > 3000) state.attempts = state.attempts.slice(-3000);
    safeStore.set(KEY, state);
    listeners.forEach(fn => { try { fn(state); } catch { /* */ } });
  }, 150);
}

function dayLog(d = today()) {
  if (!state.log[d]) state.log[d] = { q: 0, ok: 0, min: 0 };
  return state.log[d];
}

export const store = {
  get state() { return state; },
  save,
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  // ===== الدروس =====
  lessonOpened(id) {
    const L = state.lessons[id] || (state.lessons[id] = { visits: 0, quizBest: null, completed: false });
    L.visits++; L.lastVisit = Date.now(); if (!L.opened) L.opened = Date.now();
    state.lastLesson = id; save();
  },
  lessonQuiz(id, score) {
    const L = state.lessons[id] || (state.lessons[id] = { visits: 1, quizBest: null, completed: false });
    L.quizBest = Math.max(L.quizBest ?? 0, score);
    if (score >= 70) L.completed = true; // الإكمال مرتبط بالأداء وليس بفتح الدرس
    save();
  },
  lesson(id) { return state.lessons[id] || null; },

  // ===== المهارات والمحاولات =====
  recordAttempt({ skill, ok, src = 'practice', q = null, userAns = '', correctAns = '', lesson = null }) {
    if (skill) {
      const S = state.skills[skill] || (state.skills[skill] = { a: 0, c: 0, ema: 0, last: 0 });
      S.a++; if (ok) S.c++;
      S.ema = S.a === 1 ? (ok ? 1 : 0) : S.ema * 0.7 + (ok ? 1 : 0) * 0.3;
      S.last = Date.now();
    }
    state.attempts.push({ t: Date.now(), s: skill, ok: !!ok, src });
    const L = dayLog(); L.q++; if (ok) L.ok++;
    if (!ok && q) this.addMistake({ q, userAns, correctAns, skill, lesson });
    save();
  },
  mastery(skill) {
    const S = state.skills[skill];
    if (!S || !S.a) return null;
    // لا نعتبر المهارة متقنة قبل عدد كافٍ من المحاولات
    const conf = Math.min(1, S.a / 4);
    return Math.round(S.ema * conf * 100);
  },
  addMinute() { dayLog().min++; save(); },

  // ===== دفتر الأخطاء والتكرار المتباعد =====
  addMistake({ q, userAns, correctAns, skill, lesson }) {
    const key = q.key || q.id || uid();
    const ex = state.mistakes[key];
    if (ex) {
      ex.count++; ex.box = 0; ex.due = today(); ex.userAns = userAns; ex.resolved = false; ex.t = Date.now();
    } else {
      state.mistakes[key] = {
        id: key, t: Date.now(), count: 1, box: 0, due: today(), resolved: false,
        prompt: q.prompt, ans: q.ans?.type === 'mcq' ? { type: 'mcq', options: q.ans.options } : null,
        userAns, correctAns, why: q.why || null, solution: q.solution || [],
        skill, lesson: lesson || q.lesson || null, gen: q.gen || null, level: q.level || 1
      };
    }
  },
  reviewMistake(key, ok) {
    const m = state.mistakes[key]; if (!m) return;
    if (ok) {
      m.box = Math.min(m.box + 1, SR_INTERVALS.length);
      if (m.box >= SR_INTERVALS.length) { m.resolved = true; m.due = null; }
      else m.due = addDays(today(), SR_INTERVALS[m.box - 1]);
    } else { m.box = 0; m.due = addDays(today(), 1); m.count++; }
    m.lastReview = Date.now(); save();
  },
  deleteMistake(key) { delete state.mistakes[key]; save(); },
  dueMistakes() {
    const d = today();
    return Object.values(state.mistakes).filter(m => !m.resolved && m.due && m.due <= d);
  },

  // ===== الاختبارات =====
  addExam(r) { state.exams.push({ ...r, id: uid(), date: Date.now() }); save(); },

  // ===== المفضلة =====
  toggleFav(id) {
    const i = state.favorites.indexOf(id);
    if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(id);
    save(); return i < 0;
  },
  isFav(id) { return state.favorites.includes(id); },

  // ===== إعدادات وخطة =====
  setSetting(k, v) { state.settings[k] = v; save(); },
  setPlan(p) { state.plan = p; save(); },
  setDiagnostic(d) { state.diagnostic = d; save(); },

  // ===== النسخ الاحتياطي =====
  exportJSON() { return JSON.stringify({ app: 'riyad101', exportedAt: new Date().toISOString(), data: state }, null, 1); },
  importJSON(text) {
    const obj = JSON.parse(text);
    if (!obj || obj.app !== 'riyad101' || !obj.data) throw new Error('الملف ليس نسخة احتياطية من المنصة');
    state = Object.assign(blank(), obj.data); save();
  },
  reset() { state = blank(); safeStore.del(KEY); save(); },

  totals() {
    const att = state.attempts;
    return {
      questions: att.length,
      correct: att.filter(a => a.ok).length,
      completedLessons: Object.values(state.lessons).filter(l => l.completed).length
    };
  }
};

// نقطة الربط المستقبلية للمزامنة بين الأجهزة:
// يمكن تسجيل دالة ترسل الحالة إلى خادم بعد تسجيل الدخول، مثال:
// store.onChange(s => fetch('/api/progress', {method:'PUT', body: JSON.stringify(s)}))
