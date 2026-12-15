// Estado del progreso y sus transiciones (puras). La persistencia vive en store.js.
import { DAY_MS, recordAnswer } from './srs.js';
import { bumpStreak, dayKey, daysBetween, gainHeart, loseHeart, MAX_HEARTS, regenHearts, sessionXp } from './scoring.js';
import { newlyUnlocked } from './achievements.js';

// v1: un solo curso. v2: varios cursos (curso activo, nivel por curso, logro de curso por curso), recordatorios.
export const SCHEMA_VERSION = 2;
export const DEFAULT_COURSE_ID = 'ia';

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
    settings: { sound: false, reminder: { enabled: false, time: '20:00' } },
    onboarded: false, // ¿ya vio la bienvenida?
    currentCourse: DEFAULT_COURSE_ID,
    placements: {}, // courseId -> { unit, at }: resultado de la prueba de nivel de cada curso
    puzzles: {}, // conjunto -> { r: nivel, seen: ids vistos, ok: resueltos }
    game: null, // partida de ajedrez a medias: { level, color, moves }
  };
}

/** v1 → v2: el contenido existente pasa a ser el curso «ia». Los ids de lecciones y ejercicios no cambian. */
function v1toV2(raw) {
  const { placement, ...rest } = raw;
  const achievements = { ...raw.achievements };
  if ('course' in achievements) {
    achievements[`course-${DEFAULT_COURSE_ID}`] = achievements.course;
    delete achievements.course;
  }
  return {
    ...rest,
    achievements,
    currentCourse: DEFAULT_COURSE_ID,
    placements: placement ? { [DEFAULT_COURSE_ID]: placement } : {},
  };
}

/** Lleva un estado guardado de cualquier versión anterior a la actual y rellena los campos que falten. */
export function migrate(raw, now = Date.now()) {
  const base = initialState(now);
  if (!raw || typeof raw !== 'object') return base;
  let s = raw;
  if ((s.v ?? 1) < 2) s = v1toV2(s);
  return {
    ...base,
    ...s,
    v: SCHEMA_VERSION,
    // Quien ya tenía progreso guardado antes de existir la bienvenida no la vuelve a ver.
    onboarded: s.onboarded ?? true,
    streak: { ...base.streak, ...s.streak },
    hearts: { ...base.hearts, ...s.hearts },
    stats: { ...base.stats, ...s.stats },
    settings: { ...base.settings, ...s.settings, reminder: { ...base.settings.reminder, ...s.settings?.reminder } },
    placements: { ...s.placements },
    puzzles: { ...s.puzzles },
  };
}

export const xpToday = (s, now) => s.xpByDay[dayKey(now)] ?? 0;

/**
 * `n` días seguidos que acaban `ahead` días después de hoy, a mediodía local.
 * Cuenta días de calendario: restar 24 h repite o salta un día cuando cambia la hora.
 */
export function calendarDays(now, n, ahead = 0) {
  const d = new Date(now);
  return Array.from({ length: n }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + ahead - (n - 1 - i), 12).getTime());
}

/** ¿Se practicó ese día? Un repaso sin aciertos da 0 XP pero cuenta para la racha, así que también se mira la racha. */
export function wasActive(s, key) {
  if ((s.xpByDay[key] ?? 0) > 0) return true;
  const { lastDay, count } = s.streak;
  if (!lastDay) return false;
  const ago = daysBetween(key, lastDay);
  return ago >= 0 && ago < count;
}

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

export function heartsNow(s, now) {
  return regenHearts(s.hearts, now);
}
