// Logros: cada uno es un predicado sobre el estado del progreso.
import { courses, unitsOf } from '../content/index.js';
import { t } from '../i18n/index.js';

export const ACHIEVEMENTS = [
  { id: 'first-lesson', icon: 'spark', test: (s) => Object.keys(s.completed).length >= 1 },
  { id: 'perfect', icon: 'star', test: (s) => s.stats.perfectLessons >= 1 },
  { id: 'streak-3', icon: 'flame', test: (s) => s.streak.best >= 3 },
  { id: 'streak-7', icon: 'flame', test: (s) => s.streak.best >= 7 },
  { id: 'xp-100', icon: 'bolt', test: (s) => s.xp >= 100 },
  { id: 'xp-500', icon: 'bolt', test: (s) => s.xp >= 500 },
  { id: 'lab-3', icon: 'flask', test: (s) => s.stats.simsSolved >= 3 },
  { id: 'review-1', icon: 'loop', test: (s) => s.stats.reviews >= 1 },
  { id: 'lab-15', icon: 'flask', test: (s) => s.stats.simsSolved >= 15 },
  { id: 'goal-1', icon: 'target', test: (s) => s.stats.goalsMet >= 1 },
];

// Por curso: un logro por unidad (completar su última lección) y otro por terminar el curso entero.
for (const c of courses) {
  for (const u of unitsOf(c.id).filter((x) => x.ready && x.lessons.length)) {
    const last = u.lessons[u.lessons.length - 1].id;
    ACHIEVEMENTS.push({
      id: `unit-${u.id}`,
      courseId: c.id,
      icon: 'trophy',
      hue: u.hue,
      vars: { n: u.index + 1, course: c.title, badge: u.badge },
      test: (s) => !!s.completed[last],
    });
  }
  const ids = unitsOf(c.id)
    .filter((x) => x.ready)
    .flatMap((u) => u.lessons.map((l) => l.id));
  if (ids.length)
    ACHIEVEMENTS.push({
      id: `course-${c.id}`,
      courseId: c.id,
      icon: 'star',
      hue: c.hue,
      tier: 'gold',
      vars: { course: c.title },
      test: (s) => ids.every((id) => s.completed[id]),
    });
}

/** Logros generales (sin curso) y los de un curso concreto. */
export const achievementsFor = (courseId) => ACHIEVEMENTS.filter((a) => !a.courseId || a.courseId === courseId);

/** Título y descripción traducidos (los textos viven en src/i18n/<idioma>.json → «ach»). */
const kind = (a) => (a.id.startsWith('unit-') ? 'unit' : a.id.startsWith('course-') ? 'course' : null);
export const achTitle = (a) => a.vars?.badge ?? (kind(a) ? t(`ach.${kind(a)}Title`, a.vars) : t(`ach.${a.id}.title`, a.vars));
export const achDesc = (a) => (kind(a) ? t(`ach.${kind(a)}Desc`, a.vars) : t(`ach.${a.id}.desc`, a.vars));

/** Ids de logros recién conseguidos (cumplidos y aún no registrados). */
export function newlyUnlocked(state) {
  return ACHIEVEMENTS.filter((a) => !state.achievements[a.id] && a.test(state)).map((a) => a.id);
}
