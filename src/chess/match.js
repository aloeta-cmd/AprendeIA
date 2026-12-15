// Partida completa desde la posición inicial (con historial, para detectar la repetición). Sin interfaz.
import { Chess } from 'chess.js';
import { parseUci } from './rules.js';

export function replay(moves) {
  const g = new Chess();
  for (const u of moves) g.move(parseUci(u));
  return g;
}

/** null si sigue en juego; si no, { result: 'win'|'lose'|'draw', why } para quien lleva `color`. */
export function outcomeOf(g, color) {
  if (g.isCheckmate()) return { result: g.turn() === color ? 'lose' : 'win', why: 'mate' };
  if (g.isStalemate()) return { result: 'draw', why: 'stalemate' };
  if (g.isInsufficientMaterial()) return { result: 'draw', why: 'material' };
  if (g.isThreefoldRepetition()) return { result: 'draw', why: 'repetition' };
  if (g.isDraw()) return { result: 'draw', why: 'fifty' };
  return null;
}
