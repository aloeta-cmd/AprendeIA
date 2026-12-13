// Estado del progreso y sus transiciones (puras). La persistencia vive en store.js.
import { recordAnswer } from './srs.js';
import { bumpStreak, dayKey, gainHeart, loseHeart, MAX_HEARTS, regenHearts, sessionXp } from './scoring.js';
import { newlyUnlocked } from './achievements.js';

export const SCHEMA_VERSION = 1;

export function initialState(now = Date.now()) {
  return {
    v: SCHEMA_VERSION,
    xp: 0,
    xpByDay: {},
    dailyGoal: 20,
    streak: { count: 0, best: 0, lastDay: null },
    hearts: { hearts: MAX_HEARTS, lastRegen: now },
    completed: {}, // lessonId -> { bestAccuracy, times }
    cards: {}, // stepId -> tarjeta SRS
    achievements: {}, // id -> timestamp
    stats: { perfectLessons: 0, simsSolved: 0, reviews: 0, goalsMet: 0, lessons: 0, answered: 0, firstTryCorrect: 0 },
    settings: { sound: false },
    onboarded: false, // ¿ya vio la bienvenida?
    placement: null, // { unit, at }: resultado de la prueba de nivel
  };
}

/** Rellena campos que falten si el estado guardado es de una versión anterior. */
export function migrate(raw, now = Date.now()) {
  const base = initialState(now);
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    v: SCHEMA_VERSION,
    // Quien ya tenía progreso guardado antes de existir la bienvenida no la vuelve a ver.
    onboarded: raw.onboarded ?? true,
    streak: { ...base.streak, ...raw.streak },
    hearts: { ...base.hearts, ...raw.hearts },
    stats: { ...base.stats, ...raw.stats },
    settings: { ...base.settings, ...raw.settings },
  };
}

export const xpToday = (s, now) => s.xpByDay[dayKey(now)] ?? 0;

/**
 * Registra una respuesta corregida (primer intento) en el repaso espaciado y las estadísticas.
 * En los repasos (`review`) fallar no gasta energía.
 */
export function applyAnswer(s, stepId, correct, now, { review = false } = {}) {
  const cards = { ...s.cards, [stepId]: recordAnswer(s.cards[stepId], correct, now) };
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

export function heartsNow(s, now) {
  return regenHearts(s.hearts, now);
}
