// Niveles del pingüino. Los dos primeros eligen a propósito entre varias jugadas (Stockfish no baja tanto por sí solo);
// los demás usan UCI_Elo, que limita la fuerza del propio motor, y un tope de nodos para responder rápido en el móvil.
import { isMate } from './uci.js';

// Orden comprobado enfrentando cada nivel con el anterior (docs/verificacion-ajedrez.md); si los cambias, repítelo.
export const LEVELS = [
  { id: 1, search: { depth: 1, multipv: 20 }, loose: 250 },
  { id: 2, search: { depth: 2, multipv: 14 }, loose: 140 },
  { id: 3, search: { nodes: 25000, elo: 1350 } },
  { id: 4, search: { nodes: 60000, elo: 1650 } },
  { id: 5, search: { nodes: 200000, elo: 2300 } },
  { id: 6, search: { nodes: 500000 } },
];
export const levelOf = (id) => LEVELS.find((l) => l.id === id) ?? LEVELS[1];

/** Sortea una jugada: cuanto más pierde frente a la mejor, menos probable. `loose`: centipeones de manga ancha. */
export function pickLoose(lines, loose, random = Math.random) {
  const cap = (s) => (isMate(s) ? Math.sign(s) * 1500 : s);
  const top = cap(lines[0].score);
  const weights = lines.map((l) => Math.exp((cap(l.score) - top) / loose));
  let r = random() * weights.reduce((a, b) => a + b, 0);
  return lines.find((_, i) => (r -= weights[i]) <= 0)?.move ?? lines[0].move;
}

/** Jugada del pingüino en la partida `moves` (desde la posición inicial). */
export async function botMove(engine, moves, level, random) {
  const { search, loose } = levelOf(level);
  const { best, lines } = await engine.search({ moves, ...search });
  return loose && lines.length ? pickLoose(lines, loose, random) : best;
}
