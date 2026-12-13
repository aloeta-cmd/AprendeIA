// Reglas de puntuación, vidas, racha y meta diaria. Funciones puras y fáciles de probar.
import { DAY_MS } from './srs.js';

export const XP_PER_CORRECT = 5;
export const XP_LESSON_BONUS = 10;
export const XP_PERFECT_BONUS = 5;
export const XP_PER_REVIEW = 3;

export const MAX_HEARTS = 5;
export const HEART_REGEN_MS = 30 * 60 * 1000;

export const DAILY_GOALS = [
  { xp: 20, name: 'Tranquilo' },
  { xp: 40, name: 'Constante' },
  { xp: 70, name: 'Intenso' },
  { xp: 100, name: 'Imparable' },
];

/**
 * XP de una sesión terminada.
 * @param {{firstTryCorrect:number, mistakes:number, review?:boolean}} r
 */
export function sessionXp({ firstTryCorrect, mistakes, review = false }) {
  if (review) return firstTryCorrect * XP_PER_REVIEW + (firstTryCorrect > 0 ? XP_PERFECT_BONUS : 0);
  let xp = firstTryCorrect * XP_PER_CORRECT + XP_LESSON_BONUS;
  if (mistakes === 0) xp += XP_PERFECT_BONUS;
  return xp;
}

/** Precisión (0..1) de una sesión. */
export function accuracy(firstTryCorrect, graded) {
  return graded > 0 ? firstTryCorrect / graded : 1;
}

/** Clave de día local AAAA-MM-DD. */
export function dayKey(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Días naturales entre dos claves de día (b - a). */
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY_MS);
}

/**
 * Actualiza la racha al completar actividad en el día `today`.
 * @param {{count:number,best:number,lastDay:string|null}} streak
 */
export function bumpStreak(streak, today) {
  const { count = 0, best = 0, lastDay = null } = streak ?? {};
  if (lastDay === today) return { count, best, lastDay };
  const next = lastDay && daysBetween(lastDay, today) === 1 ? count + 1 : 1;
  return { count: next, best: Math.max(best, next), lastDay: today };
}

/** Racha visible hoy: se pierde si el último día activo fue antes de ayer. */
export function currentStreak(streak, today) {
  if (!streak?.lastDay) return 0;
  return daysBetween(streak.lastDay, today) <= 1 ? streak.count : 0;
}

/**
 * Vidas actuales aplicando la regeneración por tiempo.
 * @param {{hearts:number, lastRegen:number}} h
 * @returns {{hearts:number,lastRegen:number,nextInMs:number|null}}
 */
export function regenHearts(h, now) {
  let { hearts, lastRegen } = h;
  if (hearts >= MAX_HEARTS) return { hearts: MAX_HEARTS, lastRegen: now, nextInMs: null };
  const gained = Math.floor((now - lastRegen) / HEART_REGEN_MS);
  if (gained > 0) {
    hearts = Math.min(MAX_HEARTS, hearts + gained);
    lastRegen = hearts >= MAX_HEARTS ? now : lastRegen + gained * HEART_REGEN_MS;
  }
  const nextInMs = hearts >= MAX_HEARTS ? null : lastRegen + HEART_REGEN_MS - now;
  return { hearts, lastRegen, nextInMs };
}

export function loseHeart(h, now) {
  const r = regenHearts(h, now);
  // Si estaba lleno, el reloj de regeneración empieza ahora.
  const lastRegen = r.hearts >= MAX_HEARTS ? now : r.lastRegen;
  return { hearts: Math.max(0, r.hearts - 1), lastRegen };
}

export function gainHeart(h, now) {
  const r = regenHearts(h, now);
  return { hearts: Math.min(MAX_HEARTS, r.hearts + 1), lastRegen: r.lastRegen };
}

/** Nivel global del jugador a partir del XP total: cada nivel cuesta 50 XP más que el anterior. */
export function playerLevel(totalXp) {
  let level = 1;
  let need = 100;
  let rest = totalXp;
  while (rest >= need) {
    rest -= need;
    level += 1;
    need += 50;
  }
  return { level, into: rest, need };
}
