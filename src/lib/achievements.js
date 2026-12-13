// Logros: cada uno es un predicado sobre el estado del progreso.
import { units } from '../content/index.js';

const UNIT_TITLES = { u1: 'Fundamentos', u2: 'Domador de datos', u3: 'Trazador de rectas', u4: 'Arquitecto neuronal', u7: 'Atento a todo', u8: 'Susurrador de modelos' };
export const ACHIEVEMENTS = [
  { id: 'first-lesson', icon: 'spark', title: 'Primera chispa', desc: 'Completa tu primera lección.', test: (s) => Object.keys(s.completed).length >= 1 },
  { id: 'perfect', icon: 'star', title: 'Sin un fallo', desc: 'Termina una lección sin errores.', test: (s) => s.stats.perfectLessons >= 1 },
  { id: 'streak-3', icon: 'flame', title: 'Calentando motores', desc: 'Alcanza una racha de 3 días.', test: (s) => s.streak.best >= 3 },
  { id: 'streak-7', icon: 'flame', title: 'Semana neuronal', desc: 'Alcanza una racha de 7 días.', test: (s) => s.streak.best >= 7 },
  { id: 'xp-100', icon: 'bolt', title: 'Cien voltios', desc: 'Consigue 100 XP.', test: (s) => s.xp >= 100 },
  { id: 'xp-500', icon: 'bolt', title: 'Alta tensión', desc: 'Consigue 500 XP.', test: (s) => s.xp >= 500 },
  { id: 'lab-3', icon: 'flask', title: 'Científica de datos', desc: 'Resuelve 3 mini simulaciones.', test: (s) => s.stats.simsSolved >= 3 },
  { id: 'review-1', icon: 'loop', title: 'Repetir es aprender', desc: 'Completa una sesión de repaso.', test: (s) => s.stats.reviews >= 1 },
  { id: 'goal-1', icon: 'target', title: 'Meta cumplida', desc: 'Cumple tu meta diaria.', test: (s) => s.stats.goalsMet >= 1 },
];

// Un logro por cada unidad disponible: completar su última lección.
for (const u of units.filter((x) => x.ready && x.lessons.length)) {
  const last = u.lessons[u.lessons.length - 1].id;
  ACHIEVEMENTS.push({
    id: `unit-${u.id}`,
    icon: 'trophy',
    title: UNIT_TITLES[u.id] ?? u.title,
    desc: `Completa la unidad ${u.index + 1}.`,
    test: (s) => !!s.completed[last],
  });
}

/** Ids de logros recién conseguidos (cumplidos y aún no registrados). */
export function newlyUnlocked(state) {
  return ACHIEVEMENTS.filter((a) => !state.achievements[a.id] && a.test(state)).map((a) => a.id);
}
