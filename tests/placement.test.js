import { describe, expect, it } from 'vitest';
import { nextTier, PASS, PER_TIER, placementTiers, placementUnit, tierQuestions } from '../src/lib/placement.js';
import { allLessons, isLessonUnlocked, nextLessonId, units } from '../src/content/index.js';
import { migrate, initialState } from '../src/lib/progress.js';
import { unitFiles } from './helpers/content.js';

const ids = units.map((u) => u.id);
const full = (id) => unitFiles.find((f) => f.locale === 'es' && f.unit.id === id).unit;

describe('prueba de nivel', () => {
  it('agrupa las unidades en tramos de dos y deja margen al final', () => {
    expect(placementTiers(ids)).toEqual([
      ['u1', 'u2'],
      ['u3', 'u4'],
      ['u5', 'u6'],
      ['u7', 'u8'],
    ]);
    expect(placementTiers(['u1', 'u2', 'u3'])).toEqual([['u1', 'u2']]);
    expect(placementTiers(['u1', 'u2'])).toEqual([]);
  });
  it.each(placementTiers(ids))('el tramo %s/%s tiene 3 preguntas rápidas distintas', (a, b) => {
    const qs = tierQuestions(full(a), full(b));
    expect(qs).toHaveLength(PER_TIER);
    expect(new Set(qs.map((q) => q.id)).size).toBe(PER_TIER);
    expect(qs.every((q) => ['mc', 'tf'].includes(q.type))).toBe(true);
    expect(qs.filter((q) => q.id.startsWith(b + 'l')).length).toBeGreaterThanOrEqual(1);
  });
  it('se detiene en el primer tramo no superado', () => {
    expect(nextTier([], 4)).toBe(0);
    expect(nextTier([PASS], 4)).toBe(1);
    expect(nextTier([3, 1], 4)).toBe(null);
    expect(nextTier([3, 3, 2, 3], 4)).toBe(null);
  });
  it('asigna la unidad tras los tramos superados', () => {
    expect(placementUnit([1], ids)).toBe(null);
    expect(placementUnit([2, 0], ids)).toBe('u3');
    expect(placementUnit([3, 2, 1], ids)).toBe('u5');
    expect(placementUnit([3, 3, 3, 3], ids)).toBe('u9');
  });
});

describe('desbloqueo con nivel asignado', () => {
  const first = (u) => allLessons.find((l) => l.unitId === u).id;
  it('abre las unidades anteriores y el inicio de la asignada, no más', () => {
    expect(isLessonUnlocked(first('u2'), {}, 'u3')).toBe(true);
    expect(isLessonUnlocked(allLessons.filter((l) => l.unitId === 'u2').at(-1).id, {}, 'u3')).toBe(true);
    expect(isLessonUnlocked(first('u3'), {}, 'u3')).toBe(true);
    expect(isLessonUnlocked(allLessons.filter((l) => l.unitId === 'u3')[1].id, {}, 'u3')).toBe(false);
    expect(isLessonUnlocked(first('u4'), {}, 'u3')).toBe(false);
    expect(isLessonUnlocked(first('u2'), {}, null)).toBe(false);
  });
  it('sugiere empezar por la unidad asignada', () => {
    expect(nextLessonId({}, 'u3')).toBe(first('u3'));
    expect(nextLessonId({}, null)).toBe(allLessons[0].id);
  });
});

describe('estado de bienvenida', () => {
  it('un usuario nuevo ve la bienvenida; uno con progreso anterior, no', () => {
    expect(migrate(null).onboarded).toBe(false);
    expect(migrate({ xp: 120, completed: { u1l1: {} } }).onboarded).toBe(true);
    expect(migrate({ ...initialState(), onboarded: false }).onboarded).toBe(false);
  });
});
