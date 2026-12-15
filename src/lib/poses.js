// Poses del pingüino explorador (public/mascota/<pose>-<tamaño>.webp) y qué pose toca en cada momento.
// Los archivos se generan con scripts/make-mascot.mjs.
import { currentStreak, dayKey } from './scoring.js';
import { streakStatus } from './reminders.js';

export const POSES = ['saluda', 'piensa', 'celebra', 'se_anima', 'se_preocupa', 'abraza_llama', 'duerme', 'triste'];
export const ANIMS = ['saludo', 'celebracion'];
export const SIZES = [256, 512, 1024];

export const poseUrl = (pose, size) => `mascota/${pose}-${size}.webp`;
export const poseSrcset = (pose) => SIZES.map((s) => `${poseUrl(pose, s)} ${s}w`).join(', ');

/**
 * Momento de la racha para la pantalla de racha y el inicio:
 * - 'active': ya practicaste hoy.
 * - 'paused': la racha sigue viva, pero hoy aún no practicaste.
 * - 'lost': había racha y se cortó.
 * - 'new': nunca hubo racha.
 */
export function streakMoment(streak, now) {
  const st = streakStatus(streak, now);
  if (st === 'safe') return 'active';
  if (st === 'atRisk') return 'paused';
  return streak?.lastDay && currentStreak(streak, dayKey(now)) === 0 ? 'lost' : 'new';
}

export const STREAK_POSE = { active: 'abraza_llama', paused: 'duerme', lost: 'triste', new: 'se_anima' };

/** Pose del inicio: saluda siempre, salvo que haya meta cumplida (celebra) o una racha recién perdida (triste). */
export function homePose({ goalMet, moment }) {
  if (goalMet) return 'celebra';
  return moment === 'lost' ? 'triste' : 'saluda';
}
