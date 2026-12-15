// «¿Fue buena mi jugada?»: compara la jugada con la mejor del motor y la clasifica por lo que pierde.
import { game, parseUci } from '../rules.js';
import { isMate } from './uci.js';

/** Probabilidad de ganar (0–100) según la evaluación: la misma curva que publica Lichess. */
export const winPct = (score) => (isMate(score) ? (score > 0 ? 100 : 0) : 100 / (1 + Math.exp(-0.00368208 * score)));

/** Puntos de probabilidad de ganar que se pueden perder como mucho en cada categoría. */
export const GRADES = [
  ['excellent', 2],
  ['good', 5],
  ['inaccuracy', 10],
  ['mistake', 15],
  ['blunder', Infinity],
];
export const gradeOf = (loss) => GRADES.find(([, max]) => loss < max)[0];
export const isError = (grade) => grade === 'mistake' || grade === 'blunder';

/**
 * @returns {Promise<{ fen, uci, grade, loss, best: {move, score, pv}, mine: {move, score, pv}, only: boolean }>}
 * Puntuaciones desde el punto de vista de quien hizo la jugada.
 */
export async function reviewMove(engine, fen, uci, { nodes = 250000 } = {}) {
  const g = game(fen);
  const legal = g.moves().length;
  g.move(parseUci(uci));
  const { lines } = await engine.search({ fen, nodes, multipv: 2 });
  let best = lines[0];
  const mine = lines.find((l) => l.move === uci) ?? (await engine.search({ fen, nodes: Math.round(nodes / 2), only: [uci] })).lines[0];
  // Al mirarla aparte puede puntuar un pelo más que la «mejor»: entonces lo es.
  if (mine.score >= best.score || g.isCheckmate()) best = mine;
  const loss = Math.max(0, winPct(best.score) - winPct(mine.score));
  let grade = gradeOf(loss);
  // Dejar pasar un mate no es «excelente» aunque sigas ganando.
  if (grade === 'excellent' && isMate(best.score) && best.score > 0 && !isMate(mine.score)) grade = 'good';
  return { fen, uci, best, mine, loss, grade, only: legal === 1 };
}

/** Los errores que más costaron, de mayor a menor. */
export const keyMistakes = (reviews, n = 3) =>
  reviews
    .filter((r) => isError(r.grade))
    .sort((a, b) => b.loss - a.loss)
    .slice(0, n);
export const countGrades = (reviews) => GRADES.map(([g]) => [g, reviews.filter((r) => r.grade === g).length]);
