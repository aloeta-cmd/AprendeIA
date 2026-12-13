// Repaso espaciado tipo Leitner: cada ejercicio es una "tarjeta" con una caja (0..MAX_BOX).
// Acertar sube de caja (intervalos más largos); fallar la devuelve a la caja 0 (repaso inmediato).

export const DAY_MS = 24 * 60 * 60 * 1000;
export const INTERVAL_DAYS = [0, 1, 3, 7, 16, 35];
export const MAX_BOX = INTERVAL_DAYS.length - 1;
/** Caja en la que entra un ejercicio acertado a la primera. */
export const FIRST_TRY_BOX = 2;

/**
 * Registra una respuesta y devuelve la tarjeta actualizada (no muta la original).
 * @param {{box:number,due:number,seen:number,lapses:number}|undefined} card
 * @param {boolean} correct
 * @param {number} now marca de tiempo en ms
 */
export function recordAnswer(card, correct, now) {
  const prev = card ?? null;
  let box;
  if (!correct) box = 0;
  else if (!prev) box = FIRST_TRY_BOX;
  else box = Math.min(prev.box + 1, MAX_BOX);
  return {
    box,
    due: now + INTERVAL_DAYS[box] * DAY_MS,
    seen: (prev?.seen ?? 0) + 1,
    lapses: (prev?.lapses ?? 0) + (correct ? 0 : 1),
  };
}

export function isDue(card, now) {
  return !!card && card.due <= now;
}

/**
 * Ids de tarjetas pendientes, primero las de caja más baja (más débiles) y más antiguas.
 * @param {Record<string, {box:number,due:number}>} cards
 */
export function dueIds(cards, now, limit = Infinity) {
  return Object.entries(cards)
    .filter(([, c]) => isDue(c, now))
    .sort(([, a], [, b]) => a.box - b.box || a.due - b.due)
    .slice(0, limit)
    .map(([id]) => id);
}

/** Dominio (0..1) de un conjunto de ejercicios: promedio de caja / MAX_BOX; los no vistos cuentan 0. */
export function masteryOf(cards, ids) {
  if (!ids.length) return 0;
  const sum = ids.reduce((acc, id) => acc + (cards[id]?.box ?? 0), 0);
  return sum / (ids.length * MAX_BOX);
}

export const MASTERY_LEVELS = [
  { min: 0, name: 'Sin empezar', key: 'none' },
  { min: 0.01, name: 'Novato', key: 'novice' },
  { min: 0.25, name: 'Aprendiz', key: 'apprentice' },
  { min: 0.5, name: 'Competente', key: 'competent' },
  { min: 0.75, name: 'Experto', key: 'expert' },
  { min: 1, name: 'Maestro', key: 'master' },
];

export function masteryLevel(m) {
  let level = MASTERY_LEVELS[0];
  for (const l of MASTERY_LEVELS) if (m >= l.min - 1e-9) level = l;
  return level;
}
