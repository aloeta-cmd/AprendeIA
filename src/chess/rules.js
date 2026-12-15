// Lógica de ajedrez sin interfaz, sobre chess.js (reglas). Probada en tests/chess.test.js.
import { Chess } from 'chess.js';

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const FILES = 'abcdefgh';

/** «e7e8q» → { from, to, promotion } */
export const parseUci = (m) => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
export const toUci = (m) => m.from + m.to + (m.promotion ?? '');
/** Partida desde un FEN; tolera posiciones didácticas sin los dos reyes. */
export const game = (fen) => new Chess(fen, { skipValidation: true });

/** Piezas de un FEN: { e4: { color, type } } */
export function piecesOf(fen) {
  const out = {};
  fen
    .split(' ')[0]
    .split('/')
    .forEach((row, r) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) f += Number(ch);
        else out[FILES[f++] + (8 - r)] = { color: ch === ch.toLowerCase() ? 'b' : 'w', type: ch.toLowerCase() };
      }
    });
  return out;
}

/** Material (en peones) de `color` menos el del rival. */
export function materialOf(fen, color = 'w') {
  return Object.values(piecesOf(fen)).reduce((a, p) => a + (p.color === color ? 1 : -1) * VALUE[p.type], 0);
}

/** Casillas a las que puede ir legalmente la pieza de `square`. */
export const destsOf = (g, square) => [...new Set(g.moves({ square, verbose: true }).map((m) => m.to))].sort();

/** Estado para quien mueve: 'mate' | 'stalemate' | 'check' | 'none' */
export function statusOf(fen) {
  const g = game(fen);
  if (g.isCheckmate()) return 'mate';
  if (g.isStalemate()) return 'stalemate';
  return g.isCheck() ? 'check' : 'none';
}

/** Casilla del rey de quien mueve si está en jaque (para resaltarla). */
export function checkedKing(g) {
  if (!g.isCheck()) return null;
  const turn = g.turn();
  return Object.entries(piecesOf(g.fen())).find(([, p]) => p.type === 'k' && p.color === turn)?.[0] ?? null;
}

const ES = { N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' };
/** SAN → notación en español: Nf3 → Cf3, e8=Q# → e8=D# */
export const sanEs = (san) => san.replace(/[NBRQK]/g, (c) => ES[c]);

/** Línea UCI en notación legible: «23. Dxf7+ Rh8 24. Df8#» */
export function lineText(fen, line, locale = 'es') {
  const g = game(fen);
  let n = Number(fen.split(' ')[5] ?? 1);
  return line
    .split(' ')
    .map((u, i) => {
      const white = g.turn() === 'w';
      const { san } = g.move(parseUci(u));
      const txt = locale === 'es' ? sanEs(san) : san;
      const num = white ? `${n}. ` : i === 0 ? `${n}… ` : '';
      if (!white) n++;
      return num + txt;
    })
    .join(' ');
}

/**
 * Juega la jugada `uci` del alumno en el paso `ply` (0, 2, 4…) de la solución.
 * Se acepta la jugada de la línea, una alternativa equivalente declarada (`accept`, solo en la última jugada)
 * o cualquier mate. Devuelve { legal, ok, done, reply, fen }.
 */
export function playMove(ex, ply, fen, uci) {
  const g = game(fen);
  try {
    g.move(parseUci(uci));
  } catch {
    return { legal: false, ok: false, done: false };
  }
  const line = ex.line.split(' ');
  const last = ply >= line.length - 1;
  if (g.isCheckmate()) return { legal: true, ok: true, done: true, fen: g.fen() };
  const ok = uci === line[ply] || (last && (ex.accept ?? []).includes(uci));
  if (!ok || last) return { legal: true, ok, done: true, fen: g.fen() };
  return { legal: true, ok: true, done: false, fen: g.fen(), reply: line[ply + 1] };
}

/** ¿Puede quien mueve dar mate en `n` jugadas o menos, haga lo que haga el rival? (búsqueda exhaustiva) */
export function forcesMate(g, n) {
  return g.moves().some((m) => {
    g.move(m);
    const yes = g.isCheckmate() || (n > 1 && !g.isGameOver() && allRepliesLose(g, n - 1));
    g.undo();
    return yes;
  });
}
function allRepliesLose(g, n) {
  return g.moves().every((r) => {
    g.move(r);
    const yes = forcesMate(g, n);
    g.undo();
    return yes;
  });
}

/** Primeras jugadas (UCI) que fuerzan mate en `n` o menos. Con una sola, el problema tiene solución única. */
export function matingMoves(fen, n) {
  const g = game(fen);
  return g
    .moves({ verbose: true })
    .filter((m) => {
      g.move(m);
      const yes = g.isCheckmate() || (n > 1 && !g.isGameOver() && allRepliesLose(g, n - 1));
      g.undo();
      return yes;
    })
    .map(toUci);
}

/** Fila compacta de puzzle [id, fen, última jugada del rival, solución, puntuación] → paso de tipo «line». */
export const puzzleStep = (set, [id, fen, last, line, rating]) => ({ id: `pz-${set}-${id}`, type: 'line', fen, last, line, rating, set });
