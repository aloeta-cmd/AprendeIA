// Matemática de las mini simulaciones (sin UI), para poder probarla.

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
    default:
      return false;
  }
}
