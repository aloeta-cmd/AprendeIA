// Logros: cada uno es un predicado sobre el estado del progreso.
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
  { id: 'unit-u1', icon: 'trophy', title: 'Fundamentos', desc: 'Completa la unidad 1.', test: (s) => !!s.completed.u1l5 },
];

/** Ids de logros recién conseguidos (cumplidos y aún no registrados). */
export function newlyUnlocked(state) {
  return ACHIEVEMENTS.filter((a) => !state.achievements[a.id] && a.test(state)).map((a) => a.id);
}
