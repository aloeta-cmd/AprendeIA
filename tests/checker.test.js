import { describe, expect, it } from 'vitest';
import { checkAnswer, correctAnswerText, normalize, shuffledIndices } from '../src/lib/checker.js';

describe('checkAnswer', () => {
  it('opción múltiple y verdadero/falso', () => {
    expect(checkAnswer({ type: 'mc', answer: 2 }, 2)).toBe(true);
    expect(checkAnswer({ type: 'mc', answer: 2 }, 1)).toBe(false);
    expect(checkAnswer({ type: 'tf', answer: false }, false)).toBe(true);
    expect(checkAnswer({ type: 'tf', answer: false }, undefined)).toBe(false);
  });
  it('ordenar y emparejar usan la identidad de índices originales', () => {
    const order = { type: 'order', items: ['a', 'b', 'c'] };
    expect(checkAnswer(order, [0, 1, 2])).toBe(true);
    expect(checkAnswer(order, [1, 0, 2])).toBe(false);
    expect(checkAnswer(order, [0, 1])).toBe(false);
    const match = {
      type: 'match',
      pairs: [
        ['a', '1'],
        ['b', '2'],
      ],
    };
    expect(checkAnswer(match, [0, 1])).toBe(true);
    expect(checkAnswer(match, [1, 0])).toBe(false);
  });
  it('completar ignora mayúsculas, tildes y espacios', () => {
    const ex = { type: 'fill', answer: 'Supervisado', accept: ['aprendizaje supervisado'] };
    expect(checkAnswer(ex, '  supervisádo ')).toBe(true);
    expect(checkAnswer(ex, 'aprendizaje  supervisado')).toBe(true);
    expect(checkAnswer(ex, 'no supervisado')).toBe(false);
  });
  it('clasificar exige todas las categorías bien', () => {
    const ex = { type: 'classify', items: [{ cat: 0 }, { cat: 1 }] };
    expect(checkAnswer(ex, [0, 1])).toBe(true);
    expect(checkAnswer(ex, [0, 0])).toBe(false);
    expect(checkAnswer(ex, [0, null])).toBe(false);
  });
  it('simulación', () => {
    const ex = {
      type: 'sim',
      sim: 'neuron',
      rows: [
        { x: [1, 1], y: 1 },
        { x: [0, 0], y: 0 },
      ],
    };
    expect(checkAnswer(ex, { weights: [1, 1], bias: -1.5 })).toBe(true);
    expect(checkAnswer(ex, { weights: [0, 0], bias: 0 })).toBe(false);
  });
  it('tipo desconocido es incorrecto', () => {
    expect(checkAnswer({ type: 'x' }, 1)).toBe(false);
  });
});

describe('utilidades', () => {
  it('normalize', () => expect(normalize(' Ácido  Ñu ')).toBe('acido nu'));
  it('shuffledIndices es una permutación, determinista y no identidad', () => {
    for (let n = 2; n < 8; n++) {
      const p = shuffledIndices(n, 42 + n);
      expect([...p].sort()).toEqual([...Array(n).keys()]);
      expect(p).not.toEqual([...Array(n).keys()]);
      expect(shuffledIndices(n, 42 + n)).toEqual(p);
    }
  });
  it('correctAnswerText', () => {
    expect(correctAnswerText({ type: 'tf', answer: true })).toBe('Verdadero');
    expect(correctAnswerText({ type: 'order', items: ['a', 'b'] })).toBe('a → b');
  });
});
