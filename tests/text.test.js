import { describe, expect, it } from 'vitest';
import { tokenId, tokenize, wordCount } from '../src/lib/tokenizer.js';
import { nucleus, simSolved, softmax } from '../src/lib/sims.js';
import { checkAnswer, correctAnswerText } from '../src/lib/checker.js';

describe('tokenizador', () => {
  it('palabras comunes son un token y llevan el espacio', () => {
    const t = tokenize('el perro es azul');
    expect(t.map((x) => x.text)).toEqual(['el', 'perro', 'es', 'azul']);
    expect(t.map((x) => x.space)).toEqual([false, true, true, true]);
  });
  it('palabras raras se dividen en subpalabras y reconstruyen el texto', () => {
    const word = 'desinternacionalización';
    const t = tokenize(word);
    expect(t.length).toBeGreaterThan(3);
    expect(t.map((x) => x.text).join('')).toBe(word);
  });
  it('la puntuación es un token aparte', () => {
    expect(tokenize('hola, mundo.').map((x) => x.text)).toEqual(['hola', ',', 'mundo', '.']);
  });
  it('números largos en trozos de 3 cifras', () => {
    expect(tokenize('123456789').map((x) => x.text)).toEqual(['123', '456', '789']);
  });
  it('respeta mayúsculas y tildes al reconstruir', () => {
    const s = 'Ángela Tokeniza Rápidamente';
    expect(
      tokenize(s)
        .map((x) => (x.space ? ' ' : '') + x.text)
        .join(''),
    ).toBe(s);
  });
  it('ids estables', () => {
    expect(tokenId({ text: 'gato', space: true })).toBe(tokenId({ text: 'Gato', space: true }));
    expect(tokenId({ text: 'gato', space: true })).not.toBe(tokenId({ text: 'gato', space: false }));
  });
  it('cuenta palabras', () => {
    expect(wordCount('  hola   mundo ')).toBe(2);
    expect(wordCount('')).toBe(0);
  });
  it('objetivos del simulador', () => {
    const ex = { sim: 'tokenizer', goal: { minWords: 1, maxWords: 1, minTokens: 4 } };
    expect(simSolved(ex, { text: 'gato' })).toBe(false);
    expect(simSolved(ex, { text: 'desinternacionalización' })).toBe(true);
    expect(simSolved(ex, { text: 'des internacionalización' })).toBe(false);
  });
});

describe('top-p', () => {
  it('se queda con el núcleo mínimo que alcanza p', () => {
    expect(nucleus([0.5, 0.3, 0.15, 0.05], 0.5)).toEqual([0]);
    expect(nucleus([0.5, 0.3, 0.15, 0.05], 0.8)).toEqual([0, 1]);
    expect(nucleus([0.05, 0.5, 0.15, 0.3], 0.81)).toEqual([1, 3, 2]);
    expect(nucleus([0.5, 0.3, 0.15, 0.05], 1)).toHaveLength(4);
  });
  it('objetivo con exclusión', () => {
    const ex = { sim: 'topp', logits: [2, 1, 0, -1], goal: { min: 2, max: 3, exclude: 3 } };
    expect(simSolved(ex, { T: 1, p: 1 })).toBe(false);
    expect(simSolved(ex, { T: 1, p: 0.85 })).toBe(true);
    expect(softmax([2, 1, 0, -1], 1)[0]).toBeGreaterThan(0.6);
  });
});

describe('detecta la alucinación', () => {
  const ex = { type: 'spot', segments: [{ text: 'a' }, { text: 'b', wrong: true, why: 'x' }, { text: 'c', wrong: true, why: 'y' }] };
  it('hay que marcar exactamente las falsas', () => {
    expect(checkAnswer(ex, [1, 2])).toBe(true);
    expect(checkAnswer(ex, [2, 1])).toBe(true);
    expect(checkAnswer(ex, [1])).toBe(false);
    expect(checkAnswer(ex, [0, 1, 2])).toBe(false);
    expect(checkAnswer(ex, [])).toBe(false);
  });
  it('texto de la solución', () => {
    expect(correctAnswerText(ex)).toBe('«b» (x) · «c» (y)');
  });
});

describe('atención', () => {
  it('se resuelve eligiendo la palabra objetivo', () => {
    expect(simSolved({ sim: 'attention', goal: 3 }, { pick: 3 })).toBe(true);
    expect(simSolved({ sim: 'attention', goal: 3 }, { pick: 1 })).toBe(false);
  });
});
