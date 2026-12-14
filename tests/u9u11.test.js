import { describe, expect, it } from 'vitest';
import { alphaBar, crossoverStep, gaussianNoise, noisy } from '../src/lib/diffusion.js';
import { fairnessReport, groupMetrics } from '../src/lib/fairness.js';
import { apiChecks, callCost, inputTokens, monthlyCost } from '../src/lib/apicost.js';
import { simSolved } from '../src/lib/sims.js';
import { ACHIEVEMENTS } from '../src/lib/achievements.js';
import { units, unitsOf } from '../src/content/index.js';

describe('difusión', () => {
  it('ᾱ baja de 1 a 0 de forma monótona', () => {
    expect(alphaBar(0, 10)).toBeCloseTo(1);
    expect(alphaBar(10, 10)).toBeCloseTo(0, 6);
    for (let t = 1; t <= 10; t++) expect(alphaBar(t, 10)).toBeLessThan(alphaBar(t - 1, 10));
  });
  it('el ruido es reproducible y aproximadamente normal', () => {
    const e = gaussianNoise(3, 40, 40).flat();
    expect(gaussianNoise(3, 40, 40).flat()).toEqual(e);
    const mean = e.reduce((a, b) => a + b, 0) / e.length;
    const v = e.reduce((a, b) => a + (b - mean) ** 2, 0) / e.length;
    expect(Math.abs(mean)).toBeLessThan(0.1);
    expect(Math.abs(v - 1)).toBeLessThan(0.15);
  });
  it('en t = 0 es la imagen; en t = T, solo ruido', () => {
    const img = [
      [0, 1],
      [1, 0],
    ];
    const eps = gaussianNoise(1, 2, 2);
    expect(
      noisy(img, eps, 0, 10)
        .flat()
        .map((v) => +v.toFixed(6)),
    ).toEqual([-1, 1, 1, -1]);
    noisy(img, eps, 10, 10)
      .flat()
      .forEach((v, i) => expect(v).toBeCloseTo(eps.flat()[i], 6));
  });
  it('el cruce señal/ruido es el primer paso con ᾱ < 0,5', () => {
    const c = crossoverStep(10);
    expect(alphaBar(c, 10)).toBeLessThan(0.5);
    expect(alphaBar(c - 1, 10)).toBeGreaterThanOrEqual(0.5);
  });
  it('el proceso inverso exige texto correcto y llegar a 0', () => {
    const ex = { sim: 'diffusion', mode: 'reverse', goal: 'a', T: 10 };
    expect(simSolved(ex, { t: 0, prompt: 'a' })).toBe(true);
    expect(simSolved(ex, { t: 0, prompt: 'b' })).toBe(false);
    expect(simSolved(ex, { t: 1, prompt: 'a' })).toBe(false);
  });
});

describe('equidad', () => {
  const people = [
    { s: 0.9, y: 1 },
    { s: 0.4, y: 1 },
    { s: 0.6, y: 0 },
    { s: 0.1, y: 0 },
  ];
  it('métricas por grupo', () => {
    expect(groupMetrics(people, 0.5)).toMatchObject({ tpr: 0.5, fpr: 0.5, rate: 0.5, correct: 2 });
    expect(groupMetrics(people, 0.35)).toMatchObject({ tpr: 1, fpr: 0.5, correct: 3 });
  });
  it('informe con diferencia y exactitud total', () => {
    const r = fairnessReport([{ people }, { people }], [0.5, 0.35]);
    expect(r.gap).toBeCloseTo(0.5);
    expect(r.accuracy).toBeCloseTo(5 / 8);
  });
});

describe('costo de API', () => {
  const sc = {
    models: [{ id: 'm', priceIn: 1, priceOut: 4, quality: 2 }],
    systemTokens: 500,
    questionTokens: 100,
    chunkTokens: 400,
    callsPerDay: 2000,
    minQuality: 2,
    minChunks: 3,
    minOut: 300,
    budget: 200,
  };
  it('calcula tokens y costo', () => {
    expect(inputTokens(sc, 3)).toBe(1800);
    expect(callCost(sc.models[0], 1000, 500)).toBeCloseTo(0.003);
    expect(monthlyCost(sc, { model: 'm', chunks: 3, outTokens: 300 })).toBeCloseTo(180);
  });
  it('comprueba cada requisito', () => {
    expect(apiChecks(sc, { model: 'm', chunks: 3, outTokens: 300 })).toEqual({ quality: true, context: true, answer: true, budget: true });
    expect(apiChecks(sc, { model: 'm', chunks: 4, outTokens: 300 }).budget).toBe(false);
    expect(apiChecks(sc, { model: 'm', chunks: 2, outTokens: 300 }).context).toBe(false);
  });
});

describe('curso completo', () => {
  it('las 11 unidades del curso de IA están disponibles, y 2 en cada curso corto', () => {
    expect(unitsOf('ia').filter((u) => u.ready)).toHaveLength(11);
    expect(unitsOf('finanzas').filter((u) => u.ready)).toHaveLength(2);
    expect(unitsOf('pensamiento').filter((u) => u.ready)).toHaveLength(2);
  });
  it('hay logro por unidad y por terminar el curso', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    for (const u of units) expect(ids).toContain(`unit-${u.id}`);
    for (const c of ['ia', 'finanzas', 'pensamiento']) expect(ids).toContain(`course-${c}`);
    const course = ACHIEVEMENTS.find((a) => a.id === 'course-ia');
    const all = Object.fromEntries(units.flatMap((u) => u.lessons.map((l) => [l.id, 1])));
    expect(course.test({ completed: all })).toBe(true);
    expect(course.test({ completed: {} })).toBe(false);
  });
});
