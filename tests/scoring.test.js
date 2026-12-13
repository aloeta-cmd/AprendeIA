import { describe, expect, it } from 'vitest';
import {
  bumpStreak,
  currentStreak,
  dayKey,
  daysBetween,
  HEART_REGEN_MS,
  loseHeart,
  MAX_HEARTS,
  playerLevel,
  regenHearts,
  sessionXp,
  XP_LESSON_BONUS,
  XP_PER_CORRECT,
  XP_PERFECT_BONUS,
} from '../src/lib/scoring.js';

describe('sessionXp', () => {
  it('lección perfecta suma bonus', () => {
    expect(sessionXp({ firstTryCorrect: 6, mistakes: 0 })).toBe(6 * XP_PER_CORRECT + XP_LESSON_BONUS + XP_PERFECT_BONUS);
  });
  it('con errores no hay bonus de perfección', () => {
    expect(sessionXp({ firstTryCorrect: 4, mistakes: 2 })).toBe(4 * XP_PER_CORRECT + XP_LESSON_BONUS);
  });
  it('repaso sin aciertos no da XP', () => {
    expect(sessionXp({ firstTryCorrect: 0, mistakes: 3, review: true })).toBe(0);
  });
});

describe('días y racha', () => {
  it('dayKey usa la fecha local', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
  });
  it('daysBetween cruza meses y años', () => {
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
  });
  it('la racha crece en días consecutivos y se reinicia si se salta uno', () => {
    let s = bumpStreak(undefined, '2026-03-01');
    expect(s.count).toBe(1);
    s = bumpStreak(s, '2026-03-01');
    expect(s.count).toBe(1);
    s = bumpStreak(s, '2026-03-02');
    expect(s).toEqual({ count: 2, best: 2, lastDay: '2026-03-02' });
    s = bumpStreak(s, '2026-03-05');
    expect(s).toEqual({ count: 1, best: 2, lastDay: '2026-03-05' });
  });
  it('currentStreak muestra 0 si se perdió', () => {
    const s = { count: 4, best: 4, lastDay: '2026-03-02' };
    expect(currentStreak(s, '2026-03-03')).toBe(4);
    expect(currentStreak(s, '2026-03-04')).toBe(0);
    expect(currentStreak(null, '2026-03-04')).toBe(0);
  });
});

describe('vidas', () => {
  const t0 = 1_000_000;
  it('perder una vida con el depósito lleno arranca el reloj', () => {
    const h = loseHeart({ hearts: MAX_HEARTS, lastRegen: 0 }, t0);
    expect(h).toEqual({ hearts: MAX_HEARTS - 1, lastRegen: t0 });
  });
  it('se regeneran con el tiempo sin pasar del máximo', () => {
    const h = { hearts: 1, lastRegen: t0 };
    expect(regenHearts(h, t0 + HEART_REGEN_MS * 2 + 5).hearts).toBe(3);
    expect(regenHearts(h, t0 + HEART_REGEN_MS * 2 + 5).nextInMs).toBe(HEART_REGEN_MS - 5);
    expect(regenHearts(h, t0 + HEART_REGEN_MS * 100).hearts).toBe(MAX_HEARTS);
  });
  it('nunca baja de 0', () => {
    expect(loseHeart({ hearts: 0, lastRegen: t0 }, t0).hearts).toBe(0);
  });
});

describe('playerLevel', () => {
  it('sube de nivel con umbrales crecientes', () => {
    expect(playerLevel(0)).toEqual({ level: 1, into: 0, need: 100 });
    expect(playerLevel(100)).toEqual({ level: 2, into: 0, need: 150 });
    expect(playerLevel(260).level).toBe(3);
  });
});
