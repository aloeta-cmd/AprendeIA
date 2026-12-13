// Red neuronal mínima 2 → H → 1 (tanh en la capa oculta, sigmoide en la salida),
// entrenada con descenso del gradiente por lotes y retropropagación. Sin dependencias.
import { rng } from './checker.js';

export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/** Inicializa pesos pequeños aleatorios (deterministas según la semilla). */
export function initNet(hidden, seed = 1, scale = 1) {
  const r = rng(seed);
  const u = () => (r() * 2 - 1) * scale;
  return {
    W1: Array.from({ length: hidden }, () => [u(), u()]),
    b1: Array.from({ length: hidden }, () => u() * 0.1),
    W2: Array.from({ length: hidden }, () => u()),
    b2: 0,
  };
}

/** Propagación hacia delante: devuelve activaciones ocultas y la probabilidad de salida. */
export function forward(p, x) {
  const h = p.W1.map((w, j) => Math.tanh(w[0] * x[0] + w[1] * x[1] + p.b1[j]));
  const z = h.reduce((acc, hj, j) => acc + p.W2[j] * hj, p.b2);
  return { h, y: sigmoid(z) };
}

const EPS = 1e-7;

/** Entropía cruzada binaria media. data: [{x:[a,b], y:0|1}] */
export function loss(p, data) {
  return (
    data.reduce((acc, d) => {
      const y = Math.min(1 - EPS, Math.max(EPS, forward(p, d.x).y));
      return acc - (d.y * Math.log(y) + (1 - d.y) * Math.log(1 - y));
    }, 0) / data.length
  );
}

/** Gradientes medios de la pérdida respecto a cada parámetro (retropropagación). */
export function gradients(p, data) {
  const H = p.W2.length;
  const g = { W1: Array.from({ length: H }, () => [0, 0]), b1: Array(H).fill(0), W2: Array(H).fill(0), b2: 0 };
  for (const d of data) {
    const { h, y } = forward(p, d.x);
    const dz = y - d.y; // derivada de la entropía cruzada + sigmoide
    g.b2 += dz;
    for (let j = 0; j < H; j++) {
      g.W2[j] += dz * h[j];
      const dzj = dz * p.W2[j] * (1 - h[j] * h[j]); // regla de la cadena a través de tanh
      g.b1[j] += dzj;
      g.W1[j][0] += dzj * d.x[0];
      g.W1[j][1] += dzj * d.x[1];
    }
  }
  const n = data.length;
  return {
    W1: g.W1.map((r) => r.map((v) => v / n)),
    b1: g.b1.map((v) => v / n),
    W2: g.W2.map((v) => v / n),
    b2: g.b2 / n,
  };
}

/** Un paso de descenso del gradiente. Devuelve parámetros nuevos (no muta). */
export function step(p, data, lr) {
  const g = gradients(p, data);
  return {
    W1: p.W1.map((r, j) => r.map((v, i) => v - lr * g.W1[j][i])),
    b1: p.b1.map((v, j) => v - lr * g.b1[j]),
    W2: p.W2.map((v, j) => v - lr * g.W2[j]),
    b2: p.b2 - lr * g.b2,
  };
}

export function accuracy(p, data) {
  return data.filter((d) => (forward(p, d.x).y >= 0.5 ? 1 : 0) === d.y).length / data.length;
}

export function countParams(sizes) {
  let n = 0;
  for (let i = 1; i < sizes.length; i++) n += sizes[i - 1] * sizes[i] + sizes[i];
  return n;
}

/** Descenso del gradiente en 1D sobre una parábola L(w) = a·(w − w*)² + c. */
export const parabola = (f, w) => f.a * (w - f.opt) ** 2 + f.c;
export const parabolaGrad = (f, w) => 2 * f.a * (w - f.opt);
export const gdStep = (f, w, lr) => w - lr * parabolaGrad(f, w);
