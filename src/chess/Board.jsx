// Tablero interactivo. Táctil y ratón: arrastrar o tocar-tocar. Teclado: flechas para moverse por las casillas,
// Enter o espacio para elegir pieza y destino, Escape para soltar. Cada casilla se anuncia con su pieza.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../components/Icon.jsx';
import { FILES, checkedKing, destsOf, game, piecesOf } from './rules.js';
import { Piece, PieceDefs } from './Pieces.jsx';
import { c } from './text.js';
import { trackPieces } from './track.js';
import './chess.css';

const RANKS = '87654321';
const pieceName = (p) => c(`piece.${p.type}.${p.color}`);

/**
 * @param {{
 *   fen: string, orient?: 'w'|'b', movable?: boolean, onMove?: (uci: string) => void, onSquare?: (sq: string) => void,
 *   picked?: string[], marks?: Record<string, string>, arrows?: Array<[string, string, string?]>, last?: string, label?: string, flip?: boolean
 * }} props
 * `movable`: quien tiene el turno puede mover. `onSquare`: las casillas se eligen en lugar de mover.
 */
export function Board({ fen, orient = 'w', movable, onMove, onSquare, picked = [], marks = {}, arrows = [], last, label, flip = true }) {
  const [side, setSide] = useState(orient);
  const [sel, setSel] = useState(null);
  const [drag, setDrag] = useState(null); // { x, y } en casillas, mientras se arrastra
  const [promo, setPromo] = useState(null); // { from, to }
  const [cursor, setCursor] = useState(null);
  const grid = useRef(null);
  const press = useRef(null);
  const tracked = useRef([]);
  const trackedFen = useRef(null);
  if (trackedFen.current !== fen) {
    tracked.current = trackPieces(tracked.current, fen);
    trackedFen.current = fen;
  }
  useEffect(() => setSide(orient), [orient]);
  useEffect(() => {
    setSel(null);
    setDrag(null);
    setPromo(null);
  }, [fen, movable]);

  const g = game(fen);
  const pieces = piecesOf(fen);
  const turn = g.turn();
  const dests = movable && sel ? destsOf(g, sel) : [];
  const checked = checkedKing(g);
  const files = side === 'w' ? FILES : [...FILES].reverse().join('');
  const ranks = side === 'w' ? RANKS : [...RANKS].reverse().join('');
  const col = (sq) => files.indexOf(sq[0]);
  const row = (sq) => ranks.indexOf(sq[1]);
  const mine = (sq) => movable && pieces[sq]?.color === turn;
  const focusSq = cursor ?? files[0] + ranks[7];

  const go = (from, to) => {
    if (pieces[from].type === 'p' && (to[1] === '8' || to[1] === '1')) return setPromo({ from, to });
    setSel(null);
    onMove(from + to);
  };
  const activate = (sq) => {
    if (onSquare) return onSquare(sq);
    if (!movable || promo) return;
    if (sel && dests.includes(sq)) go(sel, sq);
    else setSel(mine(sq) && sq !== sel ? sq : null);
  };

  const at = (e) => {
    const r = grid.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 8;
    const y = ((e.clientY - r.top) / r.height) * 8;
    return { x, y, sq: x >= 0 && x < 8 && y >= 0 && y < 8 ? files[Math.floor(x)] + ranks[Math.floor(y)] : null };
  };
  const down = (e) => {
    if (e.button || promo) return;
    const { x, y, sq } = at(e);
    press.current = { sq, x, y, drag: false, again: sel === sq };
    if (mine(sq)) {
      setSel(sq);
      grid.current.setPointerCapture?.(e.pointerId);
    }
  };
  const move = (e) => {
    const p = press.current;
    if (!p || !mine(p.sq)) return;
    const { x, y } = at(e);
    if (!p.drag && Math.hypot(x - p.x, y - p.y) < 0.15) return;
    p.drag = true;
    setDrag({ x, y });
  };
  const up = (e) => {
    const p = press.current;
    press.current = null;
    if (!p?.sq) return;
    const { sq } = at(e);
    setDrag(null);
    if (sq) setCursor(sq);
    if (p.drag) {
      if (sq && destsOf(g, p.sq).includes(sq)) go(p.sq, sq);
    } else if (sq === p.sq) {
      if (mine(sq)) setSel(p.again ? null : sq);
      else activate(sq);
    }
  };
  const cancel = () => {
    press.current = null;
    setDrag(null);
  };

  const onKey = (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Escape') setSel(null);
    if (!d) return;
    e.preventDefault();
    const x = Math.max(0, Math.min(7, col(focusSq) + d[0]));
    const y = Math.max(0, Math.min(7, row(focusSq) + d[1]));
    setCursor(files[x] + ranks[y]);
    grid.current.querySelector(`[data-sq="${files[x] + ranks[y]}"]`)?.focus();
  };

  const name = (sq) =>
    [sq, pieces[sq] && pieceName(pieces[sq]), sq === checked && c('board.inCheck'), dests.includes(sq) && c('board.dest'), marks[sq] && c(`mark.${marks[sq]}`)]
      .filter(Boolean)
      .join(', ');

  return (
    <div class="cb-wrap">
      <PieceDefs />
      <div
        class={`cb ${movable ? 'can-move' : ''} ${drag ? 'dragging' : ''}`}
        ref={grid}
        role="grid"
        aria-label={label ?? c('board.label')}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onKeyDown={onKey}
      >
        {[...ranks].map((r, y) => (
          <div role="row" class="cb-row">
            {[...files].map((f, x) => {
              const sq = f + r;
              const cls = [
                (x + y) % 2 ? 'dk' : 'lt',
                last && (last.startsWith(sq) || last.slice(2, 4) === sq) ? 'last' : '',
                sq === sel ? 'sel' : '',
                picked.includes(sq) ? 'picked' : '',
                sq === checked ? 'check' : '',
                marks[sq] ? `m-${marks[sq]}` : '',
                dests.includes(sq) ? (pieces[sq] ? 'cap' : 'dest') : '',
                mine(sq) ? 'mine' : '',
              ];
              return (
                <button
                  type="button"
                  role="gridcell"
                  data-sq={sq}
                  class={`sq ${cls.filter(Boolean).join(' ')}`}
                  tabIndex={sq === focusSq ? 0 : -1}
                  aria-label={name(sq)}
                  aria-selected={sq === sel || picked.includes(sq)}
                  // Los toques se resuelven en pointerup; aquí solo llegan teclado y lectores de pantalla.
                  onClick={(e) => e.detail === 0 && activate(sq)}
                  onFocus={() => setCursor(sq)}
                >
                  {x === 0 && <span class="rk">{r}</span>}
                  {y === 7 && <span class="fl">{f}</span>}
                </button>
              );
            })}
          </div>
        ))}
        <div class="cb-pieces" aria-hidden="true">
          {tracked.current.map((p) => {
            const held = drag && p.sq === sel;
            const x = held ? drag.x - 0.5 : col(p.sq);
            const y = held ? drag.y - (matchMedia('(pointer: coarse)').matches ? 1 : 0.5) : row(p.sq);
            return (
              <span key={p.id} class={held ? 'held' : ''} style={{ transform: `translate(${x * 100}%, ${y * 100}%)` }}>
                <Piece type={p.type} color={p.color} />
              </span>
            );
          })}
        </div>
        {arrows.length > 0 && (
          <svg class="cb-arrows" viewBox="0 0 8 8" aria-hidden="true">
            {arrows.map(([a, b, kind = 'plan']) => (
              <Arrow from={[col(a) + 0.5, row(a) + 0.5]} to={[col(b) + 0.5, row(b) + 0.5]} kind={kind} />
            ))}
          </svg>
        )}
        {promo && (
          <div class="cb-promo" role="dialog" aria-label={c('board.promote')} onPointerDown={(e) => e.stopPropagation()}>
            {['q', 'r', 'b', 'n'].map((type, i) => (
              <button
                type="button"
                aria-label={pieceName({ type, color: turn })}
                ref={i ? undefined : (el) => el?.focus()}
                onClick={() => onMove(promo.from + promo.to + type)}
              >
                <Piece type={type} color={turn} />
              </button>
            ))}
          </div>
        )}
      </div>
      {flip && (
        <button type="button" class="cb-flip" onClick={() => setSide(side === 'w' ? 'b' : 'w')} aria-label={c('board.flip')} title={c('board.flip')}>
          <Icon name="loop" />
        </button>
      )}
    </div>
  );
}

function Arrow({ from: [x1, y1], to: [x2, y2], kind }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
  const [sx, sy] = [x1 + ux * 0.3, y1 + uy * 0.3];
  const [bx, by] = [x2 - ux * 0.42, y2 - uy * 0.42];
  const tip = `${x2 - ux * 0.08},${y2 - uy * 0.08} ${bx - uy * 0.26},${by + ux * 0.26} ${bx + uy * 0.26},${by - ux * 0.26}`;
  return (
    <g class={`ar ar-${kind}`}>
      <line x1={sx} y1={sy} x2={bx} y2={by} />
      <polygon points={tip} />
    </g>
  );
}
