// Ajuste polinómico por mínimos cuadrados (con regularización ridge opcional) y curvas de
// aprendizaje sintéticas. Para las simulaciones de sobreajuste de la unidad 5.

/** Resuelve A·x = b por eliminación gaussiana con pivoteo parcial. */
export function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / d;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-12));
}

/** Escala x de [0, 1] a [-1, 1] para que las potencias sean numéricamente estables. */
const sx = (x) => 2 * x - 1;

/**
 * Coeficientes del polinomio de grado `degree` que minimiza ECM + lambda·Σw² (sin penalizar el término independiente).
 * @param {{x:number,y:number}[]} pts
 */
export function polyfit(pts, degree, lambda = 0) {
  const n = degree + 1;
  const A = Array.from({ length: n }, () => Array(n).fill(0));
  const b = Array(n).fill(0);
  for (const p of pts) {
    const pw = Array.from({ length: n }, (_, k) => sx(p.x) ** k);
    for (let i = 0; i < n; i++) {
      b[i] += pw[i] * p.y;
      for (let j = 0; j < n; j++) A[i][j] += pw[i] * pw[j];
    }
  }
  for (let i = 1; i < n; i++) A[i][i] += lambda * pts.length;
  return solve(A, b);
}

export const polyval = (coef, x) => coef.reduce((acc, c, k) => acc + c * sx(x) ** k, 0);

export function polyMse(coef, pts) {
  return pts.reduce((a, p) => a + (polyval(coef, p.x) - p.y) ** 2, 0) / pts.length;
}

/** Errores de entrenamiento y validación para un grado y una regularización. */
export function fitErrors(train, val, degree, lambda = 0) {
  const coef = polyfit(train, degree, lambda);
  return { coef, train: polyMse(coef, train), val: polyMse(coef, val) };
}

/**
 * Curvas de aprendizaje sintéticas: el entrenamiento baja siempre; la validación baja
 * y, a partir de cierto punto, sube (sobreajuste).
 */
export function learningCurves(c, epoch) {
  const train = c.floor + c.a * Math.exp(-epoch / c.tau);
  const over = Math.max(0, epoch - c.start);
  const val = train + c.gap + c.k * over * over;
  return { train, val };
}

/** Época con la menor pérdida de validación en [0, max]. */
export function bestEpoch(c, max) {
  let best = 0;
  let bv = Infinity;
  for (let e = 0; e <= max; e++) {
    const v = learningCurves(c, e).val;
    if (v < bv) {
      bv = v;
      best = e;
    }
  }
  return best;
}
