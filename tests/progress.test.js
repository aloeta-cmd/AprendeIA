import { describe, expect, it } from 'vitest';
import { calendarDays, wasActive, initialState, migrate } from '../src/lib/progress.js';
import { applyAnswer, finishSession } from '../src/lib/session.js';
import { dayKey, MAX_HEARTS } from '../src/lib/scoring.js';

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

describe('días con práctica', () => {
  const keys = (ts, n, ahead) => calendarDays(ts, n, ahead).map(dayKey);
  const on = (s, ts) => calendarDays(ts, 7).map((d) => wasActive(s, dayKey(d)));
  const at = (day) => new Date(2026, 5, day, 12).getTime();

  it('seis días seguidos marcan seis días, también si un repaso no dio XP', () => {
    let s = initialState(at(5));
    for (let d = 5; d <= 10; d++) {
      const r = d === 7 ? { review: true, firstTryCorrect: 0, graded: 2, mistakes: 2 } : { firstTryCorrect: 3, graded: 3, mistakes: 0 };
      s = finishSession(s, r, at(d)).state;
    }
    expect(s.xpByDay['2026-06-07']).toBe(0);
    expect(s.streak.count).toBe(6);
    expect(on(s, at(10))).toEqual([false, true, true, true, true, true, true]);
    // En pausa, hoy queda sin marcar; con la racha cortada se siguen viendo los días que sí se practicó.
    expect(on(s, at(11))).toEqual([true, true, true, true, true, true, false]);
    expect(on(s, at(13))).toEqual([true, true, true, true, false, false, false]);
  });
  it('los días son de calendario aunque cambie la hora', () => {
    const tz = process.env.TZ;
    process.env.TZ = 'Europe/Madrid';
    try {
      // 25 de octubre de 2026: día de 25 h. 29 de marzo: de 23 h.
      expect(keys(new Date(2026, 9, 25, 23, 30).getTime(), 3)).toEqual(['2026-10-23', '2026-10-24', '2026-10-25']);
      expect(keys(new Date(2026, 2, 30, 0, 30).getTime(), 3)).toEqual(['2026-03-28', '2026-03-29', '2026-03-30']);
    } finally {
      if (tz === undefined) delete process.env.TZ;
      else process.env.TZ = tz;
    }
  });
  it('puede acabar después de hoy (calendario por semanas)', () => {
    expect(keys(at(10), 4, 2)).toEqual(['2026-06-09', '2026-06-10', '2026-06-11', '2026-06-12']);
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

describe('migración del progreso v1 → v2 (cursos)', () => {
  // Estado real de la v1.0 (un solo curso), tal como estaba guardado en localStorage.
  const v1 = {
    v: 1,
    xp: 640,
    xpByDay: { '2026-12-12': 90, '2026-12-13': 50 },
    dailyGoal: 40,
    streak: { count: 2, best: 5, lastDay: '2026-12-13' },
    hearts: { hearts: 3, lastRegen: 1 },
    completed: { u1l1: { bestAccuracy: 1, times: 2 }, u1l2: { bestAccuracy: 0.8, times: 1 } },
    cards: { u1l1e1: { box: 2, due: 5, seen: 3, lapses: 0 } },
    achievements: { 'first-lesson': 10, course: 99, 'unit-u1': 50 },
    stats: { perfectLessons: 3, simsSolved: 4, reviews: 1, goalsMet: 2, lessons: 7, answered: 40, firstTryCorrect: 33 },
    settings: { sound: true },
    onboarded: true,
    placement: { unit: 'u3', at: 7 },
  };
  const m = migrate(structuredClone(v1), now);
  it('conserva todo el progreso', () => {
    expect(m.xp).toBe(640);
    expect(m.xpByDay).toEqual(v1.xpByDay);
    expect(m.dailyGoal).toBe(40);
    expect(m.streak).toEqual(v1.streak);
    expect(m.hearts).toEqual(v1.hearts);
    expect(m.completed).toEqual(v1.completed);
    expect(m.cards).toEqual(v1.cards);
    expect(m.stats).toEqual(v1.stats);
    expect(m.settings.sound).toBe(true);
    expect(m.onboarded).toBe(true);
  });
  it('lo asigna al curso de IA', () => {
    expect(m.v).toBe(2);
    expect(m.currentCourse).toBe('ia');
    expect(m.placements).toEqual({ ia: { unit: 'u3', at: 7 } });
    expect('placement' in m).toBe(false);
  });
  it('renombra el logro de curso completado sin perder la fecha', () => {
    expect(m.achievements).toEqual({ 'first-lesson': 10, 'course-ia': 99, 'unit-u1': 50 });
  });
  it('añade la configuración nueva con valores por defecto', () => {
    expect(m.settings.reminder).toEqual({ enabled: false, time: '20:00' });
  });
  it('es idempotente: migrar un estado v2 no lo cambia', () => {
    expect(migrate(structuredClone(m), now)).toEqual(m);
  });
  it('un estado v1 sin nivel asignado queda sin niveles', () => {
    const { placement: _p, ...noPlacement } = v1;
    expect(migrate(noPlacement, now).placements).toEqual({});
  });
});
