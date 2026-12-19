// Lo que pasa al responder y al terminar una lección o un repaso. Va aparte de progress.js para que la carga
// inicial no lleve los logros ni la corrección: solo lo usa el reproductor de lecciones.
import { DAY_MS, recordAnswer } from './srs.js';
import { bumpStreak, dayKey, gainHeart, loseHeart, sessionXp } from './scoring.js';
import { newlyUnlocked } from './achievements.js';

/**
 * Registra una respuesta corregida (primer intento) en el repaso espaciado y las estadísticas.
 * En los repasos (`review`) fallar no gasta energía. Con pista (`hinted`) cuenta como acierto, pero vuelve mañana.
 * Los puzzles sueltos solo entran en el repaso si se fallan o necesitan pista.
 */
export function applyAnswer(s, stepId, correct, now, { review = false, hinted = false } = {}) {
  let card = recordAnswer(s.cards[stepId], correct, now);
  if (correct && hinted) card = { ...card, box: 1, due: now + DAY_MS };
  const skip = stepId.startsWith('pz-') && correct && !hinted && !s.cards[stepId];
  const cards = skip ? s.cards : { ...s.cards, [stepId]: card };
  const hearts = correct || review ? s.hearts : loseHeart(s.hearts, now);
  const stats = { ...s.stats, answered: s.stats.answered + 1, firstTryCorrect: s.stats.firstTryCorrect + (correct ? 1 : 0) };
  return { ...s, cards, hearts, stats };
}

/**
 * Cierra una sesión (lección o repaso) y devuelve { state, gained, newAchievements, goalJustMet }.
 * @param {{lessonId?:string, review?:boolean, firstTryCorrect:number, graded:number, mistakes:number, simsSolved:number}} r
 */
export function finishSession(s, r, now) {
  const today = dayKey(now);
  const gained = sessionXp(r);
  const before = s.xpByDay[today] ?? 0;
  const after = before + gained;
  const goalJustMet = before < s.dailyGoal && after >= s.dailyGoal;

  const next = {
    ...s,
    xp: s.xp + gained,
    xpByDay: pruneDays({ ...s.xpByDay, [today]: after }),
    streak: bumpStreak(s.streak, today),
    stats: {
      ...s.stats,
      perfectLessons: s.stats.perfectLessons + (!r.review && r.mistakes === 0 ? 1 : 0),
      simsSolved: s.stats.simsSolved + (r.simsSolved ?? 0),
      reviews: s.stats.reviews + (r.review ? 1 : 0),
      goalsMet: s.stats.goalsMet + (goalJustMet ? 1 : 0),
      lessons: s.stats.lessons + (r.review ? 0 : 1),
    },
  };
  if (r.review) next.hearts = gainHeart(next.hearts, now); // repasar recupera una vida
  if (r.lessonId) {
    const prev = s.completed[r.lessonId];
    const acc = r.graded ? r.firstTryCorrect / r.graded : 1;
    next.completed = {
      ...s.completed,
      [r.lessonId]: { bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, acc), times: (prev?.times ?? 0) + 1 },
    };
  }
  const newAchievements = newlyUnlocked(next);
  if (newAchievements.length) {
    next.achievements = { ...next.achievements };
    for (const id of newAchievements) next.achievements[id] = now;
  }
  return { state: next, gained, newAchievements, goalJustMet };
}

/** Conserva solo los últimos 60 días de historial de XP. */
function pruneDays(byDay) {
  const keys = Object.keys(byDay).sort();
  if (keys.length <= 60) return byDay;
  return Object.fromEntries(keys.slice(-60).map((k) => [k, byDay[k]]));
}
