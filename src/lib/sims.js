// Matemática de las mini simulaciones (sin UI), para poder probarla.
import { loss as nnLoss } from './nn.js';
import { tokenize, wordCount } from './tokenizer.js';
import { bestEpoch, fitErrors } from './fit.js';
import { detectsEdges } from './vision.js';
import { crossoverStep } from './diffusion.js';
import { fairnessReport } from './fairness.js';
import { apiChecks } from './apicost.js';
import { compoundChecks } from './compound.js';
import { costSolved } from '../aws/prices.js';
import { baseRateSolved } from './baserate.js';

export const step = (z) => (z >= 0 ? 1 : 0);

/** Salida de una neurona con activación escalón: step(w·x + b). */
export function neuronOutput(weights, bias, inputs) {
  const z = weights.reduce((acc, w, i) => acc + w * inputs[i], bias);
  return { z, y: step(z) };
}

/** ¿La neurona reproduce todas las filas de la tabla [{x:[..], y}]? */
export function neuronSolves(weights, bias, rows) {
  return rows.every((r) => neuronOutput(weights, bias, r.x).y === r.y);
}

/**
 * Recta de decisión definida por ángulo (grados) y desplazamiento, en un plano 0..1.
 * Normal n = (cos θ, sin θ); un punto es clase 1 si n·(p - c) + offset > 0, con c=(0.5,0.5).
 */
export function boundarySide(line, p) {
  const t = (line.angle * Math.PI) / 180;
  const s = Math.cos(t) * (p.x - 0.5) + Math.sin(t) * (p.y - 0.5) - line.offset;
  return s > 0 ? 1 : 0;
}

export function boundaryAccuracy(line, points) {
  if (!points.length) return 0;
  const ok = points.filter((p) => boundarySide(line, p) === p.label).length;
  return ok / points.length;
}

/** Softmax con temperatura. T debe ser > 0. */
export function softmax(logits, T = 1) {
  const t = Math.max(T, 1e-6);
  const scaled = logits.map((l) => l / t);
  const max = Math.max(...scaled);
  const exps = scaled.map((s) => Math.exp(s - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

/** Muestra un índice de una distribución con un número aleatorio u en [0,1). */
export function sampleIndex(probs, u) {
  let acc = 0;
  for (let i = 0; i < probs.length; i++) {
    acc += probs[i];
    if (u < acc) return i;
  }
  return probs.length - 1;
}

/** Error cuadrático medio de la recta y = m·x + b sobre los puntos. */
export function mse(m, b, points) {
  if (!points.length) return 0;
  return points.reduce((acc, p) => acc + (m * p.x + b - p.y) ** 2, 0) / points.length;
}

/** Recta de mínimos cuadrados (solución exacta), útil para pruebas y pistas. */
export function leastSquares(points) {
  const n = points.length;
  const mx = points.reduce((a, p) => a + p.x, 0) / n;
  const my = points.reduce((a, p) => a + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  const m = den ? num / den : 0;
  return { m, b: my - m * mx };
}

/** Los k vecinos más cercanos a q (distancia euclídea), del más cercano al más lejano. */
export function nearest(points, q, k) {
  return points
    .map((p, i) => ({ ...p, i, d: Math.hypot(p.x - q.x, p.y - q.y) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .slice(0, k);
}

/** Predicción de k-vecinos por mayoría; en caso de empate decide el vecino más cercano. */
export function knnPredict(points, q, k) {
  const near = nearest(points, q, k);
  const votes = new Map();
  for (const p of near) votes.set(p.label, (votes.get(p.label) ?? 0) + 1);
  const best = Math.max(...votes.values());
  const tied = [...votes.entries()].filter(([, v]) => v === best).map(([l]) => l);
  return tied.length === 1 ? tied[0] : near.find((p) => tied.includes(p.label)).label;
}

/** Núcleo de top-p: índices de los tokens más probables cuya probabilidad acumulada alcanza p. */
export function nucleus(probs, p) {
  const order = probs.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  const keep = [];
  let acc = 0;
  for (const [v, i] of order) {
    keep.push(i);
    acc += v;
    if (acc >= p - 1e-9) break;
  }
  return keep;
}

/** Comprueba si el estado de una simulación cumple el objetivo del ejercicio. */
export function simSolved(ex, state) {
  if (!state) return false;
  switch (ex.sim) {
    case 'neuron':
      return neuronSolves(state.weights, state.bias, ex.rows);
    case 'boundary':
      return boundaryAccuracy(state, ex.points) >= (ex.target ?? 1);
    case 'temperature': {
      const probs = softmax(ex.logits, state.T);
      const p = probs[ex.goal.token];
      return ex.goal.op === 'min' ? p >= ex.goal.value : p <= ex.goal.value;
    }
    case 'regression':
      return mse(state.m, state.b, ex.points) <= ex.target;
    case 'knn':
      return knnPredict(ex.points, ex.query, state.k) === ex.goal;
    case 'network':
      return !!state.params && nnLoss(state.params, ex.data) <= ex.target;
    case 'tokenizer': {
      const text = state.text ?? '';
      const words = wordCount(text);
      const n = tokenize(text).length;
      const g = ex.goal;
      return words >= (g.minWords ?? 1) && words <= (g.maxWords ?? Infinity) && n >= (g.minTokens ?? 0) && n <= (g.maxTokens ?? Infinity);
    }
    case 'attention':
      return state.pick === ex.goal;
    case 'topp': {
      const n = nucleus(softmax(ex.logits, state.T), state.p);
      const g = ex.goal;
      return n.length >= g.min && n.length <= g.max && (g.exclude === undefined || !n.includes(g.exclude));
    }
    case 'overfit': {
      const { val } = fitErrors(ex.train, ex.val, state.degree ?? ex.degree, state.lambda ?? 0);
      return val <= ex.target;
    }
    case 'curves':
      return Math.abs(state.epoch - bestEpoch(ex.curves, ex.maxEpoch)) <= ex.tolerance;
    case 'pixels':
      return ex.target.every((row, y) => [...row].every((ch, x) => (state.grid?.[y]?.[x] ?? 0) === Number(ch)));
    case 'convolution':
      if (ex.goal.edges) return detectsEdges(state.kernel, ex.goal.edges);
      if (ex.goal.preset) return state.preset === ex.goal.preset;
      return false;
    case 'diffusion':
      if (ex.mode === 'forward') return state.t === (ex.goal === 'pure' ? ex.T : crossoverStep(ex.T));
      return state.t === 0 && state.prompt === ex.goal;
    case 'fairness': {
      const r = fairnessReport(ex.groups, state.thresholds);
      return r.gap <= ex.maxGap + 1e-9 && r.accuracy >= ex.minAccuracy - 1e-9;
    }
    case 'apicost':
      return Object.values(apiChecks(ex, state)).every(Boolean);
    case 'compound':
      return Object.values(compoundChecks(ex, state)).every(Boolean);
    case 'baserate':
      return baseRateSolved(ex, state);
    case 'awscost':
      return costSolved(ex, state);
    // Las simulaciones de trading se evalúan al mover el control (src/trading/solve.js).
    case 'losses':
    case 'leverage':
    case 'smooth':
      return state.ok === true;
    case 'gradient':
      return Math.abs(state.w - ex.f.opt) <= ex.tol && state.steps <= (ex.maxSteps ?? Infinity);
    default:
      return false;
  }
}
