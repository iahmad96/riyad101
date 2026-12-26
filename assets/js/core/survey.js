// استبيان الطلاب: حالة الإجابة على هذا الجهاز، والإرسال بدون اسم الطالب، وقراءة النتائج للمدرب
import { ATTEMPTS_URL } from '../../../content/attempts-config.js';
import { SURVEY, QUESTIONS } from '../../../content/survey.js';
import { currentSection, isTrainer, isGuest } from './gate.js';
import { enqueue, getKey } from './attempts.js';
import { safeStore, uid, today } from './util.js';

const DONE = `riyad101:survey-done:${SURVEY.id}`;
const DRAFT = `riyad101:survey-draft:${SURVEY.id}`;
let doneNow = false; // احتياط لو كان التخزين معطلًا في المتصفح

/** هل على الطالب استبيان لم يجاوب عليه؟ */
export const surveyDue = () => SURVEY.on && !!ATTEMPTS_URL && !isTrainer() && !isGuest() && !doneNow && !safeStore.get(DONE);

export const getDraft = () => safeStore.get(DRAFT, {}) || {};
export const saveDraft = d => safeStore.set(DRAFT, d);

/** answers: { معرف السؤال: رقم الاختيار أو نص }. لا يُرسل الاسم ولا وقت الإجابة، اليوم والشعبة فقط */
export function submitSurvey(answers) {
  enqueue({
    id: uid(), type: 'survey', survey: SURVEY.id, day: today(), sec: currentSection() || '',
    a: QUESTIONS.map(x => answers[x.id]),
    x: SURVEY.texts.map(t => String(answers[t.id] || '').trim().slice(0, SURVEY.maxText))
  });
  doneNow = true;
  safeStore.set(DONE, 1);
  safeStore.del(DRAFT);
}

/** للمدرب. الخطأ 'old-script' يعني أن كود Apps Script لم يُحدّث بعد */
export async function fetchSurvey() {
  const r = await fetch(`${ATTEMPTS_URL}?key=${encodeURIComponent(getKey())}&what=survey&t=${Date.now()}`);
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  if (!j.survey) throw new Error('old-script');
  const seen = new Set();
  return j.survey.filter(x => x.id && !seen.has(x.id) && seen.add(x.id));
}
