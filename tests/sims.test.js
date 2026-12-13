import { describe, expect, it } from 'vitest';
import { boundaryAccuracy, boundarySide, knnPredict, leastSquares, mse, nearest, neuronOutput, sampleIndex, simSolved, softmax } from '../src/lib/sims.js';

describe('neurona', () => {
  it('calcula suma ponderada y escalón', () => {
    expect(neuronOutput([1, 1], -1.5, [1, 1])).toEqual({ z: 0.5, y: 1 });
    expect(neuronOutput([1, 1], -1.5, [1, 0]).y).toBe(0);
  });
});

describe('frontera', () => {
  it('a 0° separa por la coordenada x', () => {
    const line = { angle: 0, offset: 0 };
    expect(boundarySide(line, { x: 0.9, y: 0.1 })).toBe(1);
    expect(boundarySide(line, { x: 0.1, y: 0.9 })).toBe(0);
    expect(
      boundaryAccuracy(line, [
        { x: 0.9, y: 0, label: 1 },
        { x: 0.1, y: 0, label: 1 },
      ]),
    ).toBe(0.5);
  });
});

describe('softmax con temperatura', () => {
  it('suma 1 y conserva el orden', () => {
    const p = softmax([2, 1, 0], 1);
    expect(p.reduce((a, b) => a + b)).toBeCloseTo(1);
    expect(p[0]).toBeGreaterThan(p[1]);
  });
  it('baja temperatura afila y alta aplana', () => {
    const cold = softmax([2, 1, 0], 0.1)[0];
    const hot = softmax([2, 1, 0], 10)[0];
    expect(cold).toBeGreaterThan(0.99);
    expect(hot).toBeLessThan(0.4);
  });
  it('sampleIndex recorre la distribución acumulada', () => {
    expect(sampleIndex([0.5, 0.3, 0.2], 0.1)).toBe(0);
    expect(sampleIndex([0.5, 0.3, 0.2], 0.6)).toBe(1);
    expect(sampleIndex([0.5, 0.3, 0.2], 0.99)).toBe(2);
  });
});

describe('regresión', () => {
  const pts = [
    { x: 0, y: 1 },
    { x: 1, y: 3 },
    { x: 2, y: 5 },
  ];
  it('ECM es 0 con la recta exacta y crece al alejarse', () => {
    expect(mse(2, 1, pts)).toBe(0);
    expect(mse(2, 2, pts)).toBe(1);
  });
  it('mínimos cuadrados recupera la recta', () => {
    const { m, b } = leastSquares(pts);
    expect(m).toBeCloseTo(2);
    expect(b).toBeCloseTo(1);
  });
  it('simSolved usa el objetivo', () => {
    const ex = { sim: 'regression', points: pts, target: 0.5 };
    expect(simSolved(ex, { m: 2, b: 1.5 })).toBe(true);
    expect(simSolved(ex, { m: 2, b: 2 })).toBe(false);
  });
});

describe('k vecinos', () => {
  const pts = [
    { x: 0.5, y: 0.5, label: 0 },
    { x: 0.6, y: 0.5, label: 1 },
    { x: 0.5, y: 0.62, label: 1 },
    { x: 0.1, y: 0.1, label: 0 },
    { x: 0.1, y: 0.2, label: 0 },
  ];
  const q = { x: 0.52, y: 0.52 };
  it('ordena por distancia', () => {
    expect(nearest(pts, q, 2).map((p) => p.label)).toEqual([0, 1]);
  });
  it('vota por mayoría', () => {
    expect(knnPredict(pts, q, 1)).toBe(0);
    expect(knnPredict(pts, q, 3)).toBe(1);
    expect(knnPredict(pts, q, 5)).toBe(0);
  });
  it('en empate decide el más cercano', () => {
    expect(knnPredict(pts, q, 2)).toBe(0);
  });
});
