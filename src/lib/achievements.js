// Logros: cada uno es un predicado sobre el estado del progreso.
import { units } from '../content/index.js';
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

// Un logro por cada unidad disponible: completar su última lección.
for (const u of units.filter((x) => x.ready && x.lessons.length)) {
  const last = u.lessons[u.lessons.length - 1].id;
  ACHIEVEMENTS.push({
    id: `unit-${u.id}`,
    icon: 'trophy',
    hue: u.hue,
    vars: { n: u.index + 1 },
    test: (s) => !!s.completed[last],
  });
}

// Completar todas las lecciones disponibles del curso.
const allIds = units.filter((x) => x.ready).flatMap((u) => u.lessons.map((l) => l.id));
if (allIds.length) ACHIEVEMENTS.push({ id: 'course', icon: 'star', hue: 45, tier: 'gold', test: (s) => allIds.every((id) => s.completed[id]) });

/** Título y descripción traducidos (los textos viven en src/i18n/<idioma>.json → «ach»). */
export const achTitle = (a) => t(`ach.${a.id}.title`, a.vars);
export const achDesc = (a) => t(a.id.startsWith('unit-') ? 'ach.unitDesc' : `ach.${a.id}.desc`, a.vars);

/** Ids de logros recién conseguidos (cumplidos y aún no registrados). */
export function newlyUnlocked(state) {
  return ACHIEVEMENTS.filter((a) => !state.achievements[a.id] && a.test(state)).map((a) => a.id);
}
