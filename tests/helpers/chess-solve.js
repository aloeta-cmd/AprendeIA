// Verificadores independientes para el curso de ajedrez: final de rey y peón resuelto por completo
// (análisis retrógrado) y una búsqueda de material para las posiciones didácticas de táctica.
import { VALUE, game, toUci } from '../../src/chess/rules.js';

const near = Array.from({ length: 64 }, (_, a) =>
  Array.from({ length: 64 }, (_, b) => b).filter((b) => b !== a && Math.max(Math.abs((a % 8) - (b % 8)), Math.abs((a >> 3) - (b >> 3))) === 1),
);
const touch = (a, b) => a === b || near[a].includes(b);
const hits = (p, s) => (s >> 3) - (p >> 3) === 1 && Math.abs((s % 8) - (p % 8)) === 1;
let win = null;

/** win[turno][rey blanco][peón][rey negro] = 1 si las blancas (con el peón) ganan. */
function solveKpk() {
  const id = (t, w, p, b) => (((t * 64 + w) * 64 + p) * 64 + b) | 0;
  win = new Uint8Array(2 * 64 ** 3);
  const all = [];
  for (let p = 8; p < 56; p++) for (let w = 0; w < 64; w++) for (let b = 0; b < 64; b++) if (w !== p && b !== p && !touch(w, b)) all.push([w, p, b]);
  const wins = (w, p, b) => {
    for (const n of near[w]) if (n !== p && !touch(n, b) && win[id(1, n, p, b)]) return true;
    const up = p + 8;
    if (up === w || up === b) return false;
    // Coronar gana si el rey rival no puede capturar la pieza nueva.
    if (up >= 56) return !near[b].includes(up) || near[w].includes(up);
    if (win[id(1, w, up, b)]) return true;
    return p < 16 && up + 8 !== w && up + 8 !== b && !!win[id(1, w, up + 8, b)];
  };
  const loses = (w, p, b) => {
    let moves = 0;
    for (const n of near[b]) {
      if (touch(n, w) || hits(p, n)) continue;
      if (n === p) return false; // captura el peón
      moves++;
      if (!win[id(0, w, p, n)]) return false;
    }
    return moves > 0 || hits(p, b); // sin jugadas: ahogado (tablas) salvo que sea mate
  };
  for (let changed = true; changed;) {
    changed = false;
    for (const [w, p, b] of all) {
      if (!win[id(0, w, p, b)] && !hits(p, b) && wins(w, p, b)) changed = !!(win[id(0, w, p, b)] = 1);
      if (!win[id(1, w, p, b)] && loses(w, p, b)) changed = !!(win[id(1, w, p, b)] = 1);
    }
  }
  return id;
}
let key = null;

/** ¿Ganan las blancas este final de rey y peón contra rey? (FEN con un solo peón, blanco) */
export function kpkWins(fen) {
  key ??= solveKpk();
  const find = (ch) => {
    for (const [y, row] of fen.split(' ')[0].split('/').entries()) {
      let x = 0;
      for (const k of row) {
        if (/\d/.test(k)) x += Number(k);
        else if (k === ch) return (7 - y) * 8 + x;
        else x++;
      }
    }
    return -1;
  };
  if (find('P') < 0) return /[QR]/.test(fen.split(' ')[0]);
  return !!win[key(fen.split(' ')[1] === 'w' ? 0 : 1, find('K'), find('P'), find('k'))];
}

/** Jugadas (UCI) que conservan el mejor resultado posible en rey y peón contra rey. */
export function kpkBest(fen) {
  const g = game(fen);
  const white = g.turn() === 'w';
  const after = g.moves({ verbose: true }).map((m) => {
    g.move(m);
    const over = g.isStalemate() || g.isInsufficientMaterial();
    // Tras coronar: gana si la pieza nueva sobrevive.
    const eaten = m.promotion && g.moves({ verbose: true }).some((r) => r.to === m.to);
    const w = over || eaten || /[nb]/.test(m.promotion ?? '') ? false : kpkWins(g.fen());
    g.undo();
    return [toUci(m), w];
  });
  const goal = white ? after.some(([, w]) => w) : after.every(([, w]) => w);
  return { result: goal ? 'win' : 'draw', moves: after.filter(([, w]) => w === goal).map(([m]) => m) };
}

const score = (g) => {
  let s = 0;
  for (const row of g.board()) for (const p of row) if (p) s += (p.color === g.turn() ? 1 : -1) * VALUE[p.type];
  return s;
};
function search(g, depth, a, b) {
  const moves = g.moves({ verbose: true });
  if (!moves.length) return g.isCheck() ? -100 - depth : 0;
  if (depth <= 0) {
    const s = score(g);
    if (s >= b) return s;
    a = Math.max(a, s);
  }
  const list = depth > 0 ? moves : moves.filter((m) => m.captured || m.promotion);
  list.sort((x, y) => VALUE[y.captured ?? 'k'] - VALUE[x.captured ?? 'k']);
  for (const m of list) {
    g.move(m);
    const s = -search(g, depth - 1, -b, -a);
    g.undo();
    if (s >= b) return s;
    a = Math.max(a, s);
  }
  return a;
}

/** Valor en peones de cada jugada, mirando `depth` jugadas más y luego solo capturas. Mejor primero. */
export function rankMoves(fen, depth = 2) {
  const g = game(fen);
  return g
    .moves({ verbose: true })
    .map((m) => {
      g.move(m);
      const v = -search(g, depth, -Infinity, Infinity);
      g.undo();
      return [toUci(m), v];
    })
    .sort((x, y) => y[1] - x[1]);
}
