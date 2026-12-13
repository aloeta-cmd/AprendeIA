import { describe, expect, it } from 'vitest';
import { applyAnswer, finishSession, initialState, migrate } from '../src/lib/progress.js';
import { MAX_HEARTS } from '../src/lib/scoring.js';

const now = new Date(2026, 5, 10, 12).getTime();

describe('progreso', () => {
  it('fallar quita una vida y programa repaso', () => {
    const s = applyAnswer(initialState(now), 'x', false, now);
    expect(s.hearts.hearts).toBe(MAX_HEARTS - 1);
    expect(s.cards.x.box).toBe(0);
  });
  it('terminar una lección da XP, racha, completado y logros', () => {
    const r = finishSession(initialState(now), { lessonId: 'u1l1', firstTryCorrect: 6, graded: 6, mistakes: 0, simsSolved: 0 }, now);
    expect(r.gained).toBeGreaterThan(0);
    expect(r.state.streak.count).toBe(1);
    expect(r.state.completed.u1l1.bestAccuracy).toBe(1);
    expect(r.newAchievements).toEqual(expect.arrayContaining(['first-lesson', 'perfect', 'goal-1']));
    expect(r.goalJustMet).toBe(true);
    const again = finishSession(r.state, { lessonId: 'u1l1', firstTryCorrect: 3, graded: 6, mistakes: 3 }, now);
    expect(again.goalJustMet).toBe(false);
    expect(again.newAchievements).toEqual([]);
    expect(again.state.completed.u1l1).toEqual({ bestAccuracy: 1, times: 2 });
  });
  it('un repaso recupera una vida', () => {
    let s = applyAnswer(initialState(now), 'x', false, now);
    s = finishSession(s, { review: true, firstTryCorrect: 1, graded: 1, mistakes: 0 }, now).state;
    expect(s.hearts.hearts).toBe(MAX_HEARTS);
    expect(s.stats.reviews).toBe(1);
  });
  it('migrate completa estados antiguos o corruptos', () => {
    expect(migrate(null).xp).toBe(0);
    expect(migrate({ xp: 50, stats: { reviews: 2 } }).stats).toMatchObject({ reviews: 2, simsSolved: 0 });
  });
});

describe('estadísticas y repaso', () => {
  it('cuenta respuestas y en repaso no gasta energía', () => {
    let s = applyAnswer(initialState(now), 'a', true, now);
    s = applyAnswer(s, 'b', false, now, { review: true });
    expect(s.stats).toMatchObject({ answered: 2, firstTryCorrect: 1 });
    expect(s.hearts.hearts).toBe(MAX_HEARTS);
    expect(s.cards.b.box).toBe(0);
  });
});
