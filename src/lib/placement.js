// Prueba de nivel inicial (adaptativa y pura). Se avanza por tramos de dos unidades:
// 3 preguntas por tramo (de los desafíos de esas unidades); con 2 aciertos se pasa al siguiente tramo.
// El resultado es la unidad desde la que empezar: las anteriores quedan desbloqueadas (no completadas).
export const PER_TIER = 3;
export const PASS = 2;
const QUICK = ['mc', 'tf'];

/** Tramos de unidades ([[u1,u2],[u3,u4],…]) a partir de la lista de ids; el último par no se evalúa (no hay a dónde saltar). */
export function placementTiers(unitIds, maxTiers = 4) {
  const tiers = [];
  for (let i = 0; i + 1 < unitIds.length - 1 && tiers.length < maxTiers; i += 2) tiers.push([unitIds[i], unitIds[i + 1]]);
  return tiers;
}

/** Preguntas rápidas (opción múltiple y V/F) de una unidad completa: primero las de su desafío final. */
function quickSteps(unit) {
  const lessons = [unit.lessons.at(-1), ...unit.lessons.slice(0, -1)];
  return lessons.flatMap((l) => l.steps.filter((s) => QUICK.includes(s.type)));
}

/** Las 3 preguntas de un tramo: 2 de la primera unidad y 1 de la segunda (o las que haya). */
export function tierQuestions(unitA, unitB) {
  const a = quickSteps(unitA);
  const b = quickSteps(unitB);
  const qs = [...a.slice(0, 2), ...b.slice(0, 1)];
  for (const s of [...a.slice(2), ...b.slice(1)]) if (qs.length < PER_TIER) qs.push(s);
  return qs.slice(0, PER_TIER);
}

/** Índice del siguiente tramo a evaluar, o null si la prueba terminó. `scores` = aciertos por tramo ya hecho. */
export function nextTier(scores, tierCount) {
  if (scores.length && scores.at(-1) < PASS) return null;
  return scores.length < tierCount ? scores.length : null;
}

/** Unidad desde la que empezar (o null = desde el principio) según los tramos superados seguidos. */
export function placementUnit(scores, unitIds) {
  let passed = 0;
  while (passed < scores.length && scores[passed] >= PASS) passed++;
  return passed ? unitIds[Math.min(passed * 2, unitIds.length - 1)] : null;
}
