// Sigue a cada pieza entre dos posiciones para poder animarla (la misma pieza conserva su id).
import { FILES, piecesOf } from './rules.js';

const dist = (a, b) => Math.hypot(FILES.indexOf(a[0]) - FILES.indexOf(b[0]), a[1] - b[1]);
let next = 0;

/**
 * @param {Array<{id:number, sq:string, color:string, type:string}>} prev piezas con id de la posición anterior
 * @param {string} fen posición nueva
 */
export function trackPieces(prev, fen) {
  const now = piecesOf(fen);
  const same = (p, q) => q && p.type === q.type && p.color === q.color;
  const out = prev.filter((p) => same(p, now[p.sq]));
  const still = new Set(out.map((p) => p.sq));
  const loose = prev.filter((p) => !still.has(p.sq));
  for (const [sq, q] of Object.entries(now)) {
    if (still.has(sq)) continue;
    const from = loose.filter((p) => same(p, q)).sort((a, b) => dist(a.sq, sq) - dist(b.sq, sq))[0];
    if (from) loose.splice(loose.indexOf(from), 1);
    out.push({ id: from?.id ?? ++next, sq, ...q });
  }
  // Orden estable: si el DOM se reordenara, la transición se cortaría.
  return out.sort((a, b) => a.id - b.id);
}
