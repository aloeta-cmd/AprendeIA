// Entrenamiento con puzzles: nivel por tema (tipo Elo) y selección de la serie. Funciones puras.
export const SERIES = 8;
export const START = 800;
const MIN = 600;
const MAX = 1700;
const K = 40;
export const recordOf = (puzzles, set) => puzzles?.[set] ?? { r: START, seen: [], ok: 0 };

/** Nivel tras un intento: sube más al resolver algo difícil y baja más al fallar algo fácil. Con pista no sube. */
export function rate(rec, id, rating, { correct, hinted }) {
  const expected = 1 / (1 + 10 ** ((rating - rec.r) / 400));
  const score = correct ? (hinted ? Math.min(0.5, expected) : 1) : 0;
  return {
    r: Math.round(Math.max(MIN, Math.min(MAX, rec.r + K * (score - expected)))),
    seen: rec.seen.includes(id) ? rec.seen : [...rec.seen, id],
    ok: rec.ok + (correct && !hinted ? 1 : 0),
  };
}

/** Serie de `n` puzzles no vistos cercanos al nivel, de menor a mayor dificultad. Si se acaban, vuelve a empezar. */
export function pickSeries(rows, rec, n = SERIES) {
  const seen = new Set(rec.seen);
  const fresh = rows.filter((x) => !seen.has(x[0]));
  const pool = fresh.length >= n ? fresh : rows;
  const aim = rec.r + 40; // un poco por encima: exigente, pero al alcance
  return [...pool]
    .sort((a, b) => Math.abs(a[4] - aim) - Math.abs(b[4] - aim))
    .slice(0, n)
    .sort((a, b) => a[4] - b[4]);
}
