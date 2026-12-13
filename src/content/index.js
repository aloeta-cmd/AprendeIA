// Carga el temario y ofrece consultas sobre él.
import course from './course.json';
import { GRADED_TYPES } from '../lib/checker.js';

const files = import.meta.glob('./units/*.json', { eager: true, import: 'default' });
const unitData = Object.fromEntries(Object.values(files).map((u) => [u.id, u]));

export const units = course.units.map((u, index) => ({
  ...u,
  index,
  lessons: u.ready && unitData[u.id] ? unitData[u.id].lessons : [],
}));

export const allLessons = units.flatMap((u) => u.lessons.map((l) => ({ ...l, unitId: u.id })));

const stepIndex = new Map();
for (const l of allLessons) for (const s of l.steps) stepIndex.set(s.id, { step: s, lesson: l });

export const getLesson = (id) => allLessons.find((l) => l.id === id);
export const getStep = (id) => stepIndex.get(id)?.step;
export const lessonOfStep = (id) => stepIndex.get(id)?.lesson;
export const isGraded = (s) => GRADED_TYPES.includes(s.type);

export function gradedIdsOfUnit(unitId) {
  const u = units.find((x) => x.id === unitId);
  return (u?.lessons ?? []).flatMap((l) => l.steps.filter(isGraded).map((s) => s.id));
}

/** Una lección se desbloquea al completar la anterior en el orden del temario. */
export function isLessonUnlocked(lessonId, completed) {
  const i = allLessons.findIndex((l) => l.id === lessonId);
  if (i <= 0) return i === 0;
  return !!completed[allLessons[i - 1].id];
}

export function nextLessonId(completed) {
  return allLessons.find((l) => !completed[l.id])?.id ?? null;
}
