// Estado del progreso y sus transiciones (puras). La persistencia vive en store.js.
import { dayKey, daysBetween, MAX_HEARTS, regenHearts } from './scoring.js';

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

export function heartsNow(s, now) {
  return regenHearts(s.hearts, now);
}
