import { describe, expect, it } from 'vitest';
import { accuracy, countParams, forward, gdStep, gradients, initNet, loss, parabola, sigmoid, step } from '../src/lib/nn.js';

const xor = [
  { x: [0, 0], y: 0 },
  { x: [0, 1], y: 1 },
  { x: [1, 0], y: 1 },
  { x: [1, 1], y: 0 },
];

describe('red neuronal', () => {
  it('sigmoide', () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(10)).toBeGreaterThan(0.99);
  });
  it('inicialización determinista', () => {
    expect(initNet(3, 7)).toEqual(initNet(3, 7));
    expect(initNet(3, 7)).not.toEqual(initNet(3, 8));
  });
  it('forward da una probabilidad', () => {
    const { y, h } = forward(initNet(3, 1), [1, 0]);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(1);
    expect(h).toHaveLength(3);
  });
  it('la retropropagación coincide con el gradiente numérico', () => {
    const p = initNet(3, 5);
    const g = gradients(p, xor);
    const h = 1e-5;
    const num = (mutate) => {
      const a = structuredClone(p);
      const b = structuredClone(p);
      mutate(a, h);
      mutate(b, -h);
      return (loss(a, xor) - loss(b, xor)) / (2 * h);
    };
    expect(g.b2).toBeCloseTo(
      num((q, d) => (q.b2 += d)),
      5,
    );
    expect(g.W2[1]).toBeCloseTo(
      num((q, d) => (q.W2[1] += d)),
      5,
    );
    expect(g.W1[2][0]).toBeCloseTo(
      num((q, d) => (q.W1[2][0] += d)),
      5,
    );
    expect(g.b1[0]).toBeCloseTo(
      num((q, d) => (q.b1[0] += d)),
      5,
    );
  });
  it('un paso de gradiente reduce la pérdida', () => {
    const p = initNet(3, 2);
    expect(loss(step(p, xor, 0.5), xor)).toBeLessThan(loss(p, xor));
  });
  it('aprende XOR', () => {
    let p = initNet(3, 3);
    for (let i = 0; i < 1000; i++) p = step(p, xor, 1);
    expect(accuracy(p, xor)).toBe(1);
    expect(loss(p, xor)).toBeLessThan(0.05);
  });
  it('cuenta parámetros', () => {
    expect(countParams([2, 3, 1])).toBe(13);
    expect(countParams([4, 5])).toBe(25);
  });
});

describe('descenso del gradiente 1D', () => {
  const f = { a: 0.25, opt: 3, c: 0.5 };
  it('la tasa 2 llega al mínimo en un paso', () => {
    expect(gdStep(f, -2, 2)).toBeCloseTo(3);
  });
  it('una tasa pequeña se acerca despacio y una enorme diverge', () => {
    expect(Math.abs(gdStep(f, -2, 0.2) - 3)).toBeLessThan(5);
    expect(Math.abs(gdStep(f, -2, 0.2) - 3)).toBeGreaterThan(4);
    expect(Math.abs(gdStep(f, -2, 5) - 3)).toBeGreaterThan(5);
  });
  it('parábola', () => {
    expect(parabola(f, 3)).toBe(0.5);
  });
});
