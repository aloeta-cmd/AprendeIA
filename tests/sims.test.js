import { describe, expect, it } from 'vitest';
import { boundaryAccuracy, boundarySide, neuronOutput, sampleIndex, softmax } from '../src/lib/sims.js';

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
    expect(boundaryAccuracy(line, [{ x: 0.9, y: 0, label: 1 }, { x: 0.1, y: 0, label: 1 }])).toBe(0.5);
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
