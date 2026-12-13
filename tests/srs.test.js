import { describe, expect, it } from 'vitest';
import { DAY_MS, dueIds, FIRST_TRY_BOX, masteryLevel, masteryOf, MAX_BOX, recordAnswer } from '../src/lib/srs.js';

const now = 1_700_000_000_000;

describe('recordAnswer', () => {
  it('un acierto a la primera entra en la caja FIRST_TRY_BOX', () => {
    const c = recordAnswer(undefined, true, now);
    expect(c.box).toBe(FIRST_TRY_BOX);
    expect(c.due).toBe(now + 3 * DAY_MS);
    expect(c).toMatchObject({ seen: 1, lapses: 0 });
  });
  it('un fallo manda a la caja 0 y queda pendiente ya', () => {
    const c = recordAnswer({ box: 4, due: 0, seen: 3, lapses: 0 }, false, now);
    expect(c).toMatchObject({ box: 0, due: now, seen: 4, lapses: 1 });
  });
  it('aciertos sucesivos suben de caja hasta el máximo', () => {
    let c = recordAnswer(undefined, false, now);
    for (let i = 0; i < 10; i++) c = recordAnswer(c, true, now);
    expect(c.box).toBe(MAX_BOX);
  });
  it('no muta la tarjeta original', () => {
    const c = { box: 1, due: 0, seen: 1, lapses: 0 };
    recordAnswer(c, true, now);
    expect(c.box).toBe(1);
  });
});

describe('dueIds', () => {
  it('devuelve las pendientes, primero las más débiles', () => {
    const cards = {
      a: { box: 2, due: now - 10 },
      b: { box: 0, due: now - 5 },
      c: { box: 1, due: now + DAY_MS },
      d: { box: 0, due: now - 50 },
    };
    expect(dueIds(cards, now)).toEqual(['d', 'b', 'a']);
    expect(dueIds(cards, now, 1)).toEqual(['d']);
  });
});

describe('dominio', () => {
  it('promedia cajas y cuenta 0 los no vistos', () => {
    const cards = { a: { box: MAX_BOX }, b: { box: 0 } };
    expect(masteryOf(cards, ['a', 'b', 'c', 'd'])).toBeCloseTo(0.25);
    expect(masteryOf(cards, [])).toBe(0);
  });
  it('nombra los niveles', () => {
    expect(masteryLevel(0).name).toBe('Sin empezar');
    expect(masteryLevel(0.3).name).toBe('Aprendiz');
    expect(masteryLevel(1).name).toBe('Maestro');
  });
});
