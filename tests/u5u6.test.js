import { describe, expect, it } from 'vitest';
import { bestEpoch, fitErrors, learningCurves, polyfit, polyval, solve } from '../src/lib/fit.js';
import { convolve, detectsEdges, KERNELS, parseImage } from '../src/lib/vision.js';
import { simSolved } from '../src/lib/sims.js';

describe('ajuste polinómico', () => {
  it('resuelve sistemas lineales', () => {
    expect(
      solve(
        [
          [2, 1],
          [1, 3],
        ],
        [3, 5],
      ).map((v) => +v.toFixed(6)),
    ).toEqual([0.8, 1.4]);
  });
  it('recupera un polinomio exacto', () => {
    const f = (x) => 1 + 2 * x - 3 * x * x;
    const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => ({ x, y: f(x) }));
    const c = polyfit(pts, 2);
    for (const x of [0.1, 0.5, 0.9]) expect(polyval(c, x)).toBeCloseTo(f(x), 6);
  });
  it('el grado alto memoriza el entrenamiento y la regularización lo frena', () => {
    const train = [0.1, 0.3, 0.5, 0.7, 0.9].map((x, i) => ({ x, y: [0.2, 0.8, 0.1, 0.9, 0.3][i] }));
    const val = [0.2, 0.4, 0.6, 0.8].map((x) => ({ x, y: 0.5 }));
    const free = fitErrors(train, val, 4);
    expect(free.train).toBeLessThan(1e-8);
    const reg = fitErrors(train, val, 4, 0.1);
    expect(reg.train).toBeGreaterThan(free.train);
    expect(reg.val).toBeLessThan(free.val);
  });
  it('curvas: la validación tiene un mínimo y luego sube', () => {
    const c = { floor: 0.08, a: 0.9, tau: 7, gap: 0.02, start: 15, k: 0.0002 };
    const b = bestEpoch(c, 60);
    expect(b).toBeGreaterThan(c.start);
    expect(learningCurves(c, 60).val).toBeGreaterThan(learningCurves(c, b).val);
    expect(learningCurves(c, 60).train).toBeLessThan(learningCurves(c, b).train);
  });
});

describe('visión', () => {
  it('convierte dígitos en brillo', () => {
    expect(parseImage(['09'])).toEqual([[0, 1]]);
  });
  it('la identidad no cambia la imagen y el desenfoque promedia', () => {
    const img = parseImage(['000', '090', '000']);
    expect(convolve(img, KERNELS.identity.k)).toEqual(img);
    expect(convolve(img, KERNELS.blur.k)[1][1]).toBeCloseTo(1 / 9);
  });
  it('detecta la orientación de los bordes', () => {
    expect(detectsEdges(KERNELS.vertical.k, 'vertical')).toBe(true);
    expect(detectsEdges(KERNELS.vertical.k, 'horizontal')).toBe(false);
    expect(detectsEdges(KERNELS.horizontal.k, 'horizontal')).toBe(true);
    expect(detectsEdges(KERNELS.blur.k, 'vertical')).toBe(false);
    expect(
      detectsEdges(
        [
          [0, 0, 0],
          [-1, 0, 1],
          [0, 0, 0],
        ],
        'vertical',
      ),
    ).toBe(true);
  });
  it('píxeles', () => {
    const ex = { sim: 'pixels', target: ['10', '01'] };
    expect(
      simSolved(ex, {
        grid: [
          [1, 0],
          [0, 1],
        ],
      }),
    ).toBe(true);
    expect(
      simSolved(ex, {
        grid: [
          [1, 0],
          [0, 0],
        ],
      }),
    ).toBe(false);
  });
});
