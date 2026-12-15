// Ejercicios de ajedrez. Se descargan con el tablero (src/exercises/Exercise.jsx los pide cuando hacen falta).
// Cada respuesta lleva `solution`: el texto de la solución para la hoja de corrección.
import { useEffect, useRef, useState } from 'preact/hooks';
import { MultipleChoice } from '../exercises/Choice.jsx';
import { Mark } from '../components/Mark.jsx';
import { lang } from '../i18n/index.js';
import { play } from '../lib/sound.js';
import { getState } from '../lib/store.js';
import { Board } from './Board.jsx';
import { Piece } from './Pieces.jsx';
import { HINTS, hintArrows, hintMarks } from './hints.js';
import { game, lineText, parseUci, playMove, sanEs } from './rules.js';
import { c } from './text.js';

export { AskEngine } from './engine/MoveReview.jsx';

const REPLY_MS = 480;
const moveSound = () => play('move', getState().settings.sound);
const turnOf = (fen) => fen.split(' ')[1];

/** Tablero ilustrativo de una explicación o de una pregunta normal. */
export function Diagram({ fen, orient, marks, arrows, last }) {
  return <Board fen={fen} orient={orient} marks={Object.fromEntries((marks ?? []).map((s) => [s, 'hi']))} arrows={arrows} last={last} flip={false} />;
}

function Bar({ fen, children }) {
  const turn = turnOf(fen);
  return (
    <div class="cb-bar">
      <span class={`cb-turn ${turn}`} aria-hidden="true" />
      {children ?? <span>{c(`turn.${turn}`)}</span>}
    </div>
  );
}

/** «Mueve la pieza»: marcar todas las casillas a las que puede ir. */
function Dests({ ex, value, onChange, locked }) {
  const picked = value?.squares ?? [];
  const toggle = (sq) => {
    if (locked || sq === ex.piece) return;
    const squares = picked.includes(sq) ? picked.filter((s) => s !== sq) : [...picked, sq];
    onChange({ squares, solution: ex.answer.join(', ') });
  };
  const marks = { [ex.piece]: 'hi' };
  if (locked) {
    for (const s of picked) marks[s] = ex.answer.includes(s) ? 'ok' : 'bad';
    for (const s of ex.answer) marks[s] ??= 'miss';
  }
  return (
    <>
      <Board fen={ex.fen} orient={ex.orient} onSquare={toggle} picked={locked ? [] : picked} marks={marks} />
      <Bar fen={ex.fen}>
        <span role="status">{picked.length ? c('dests.n', { n: picked.length }) : c('dests.none')}</span>
      </Bar>
    </>
  );
}

/** «Encuentra el mejor movimiento»: 1 a 3 jugadas; el rival responde solo. Se corrige al terminar la línea o al fallar. */
function Line({ ex, value, locked, onSubmit }) {
  const [st, setSt] = useState({ fen: ex.fen, ply: 0, last: ex.last, wait: false });
  const [hint, setHint] = useState(0);
  const [says, setSays] = useState('');
  const timer = useRef(null);
  const hinted = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const line = ex.line.split(' ');
  const failed = locked && value && !value.ok;

  const san = (fen, u) => {
    const s = game(fen).move(parseUci(u)).san;
    return lang === 'es' ? sanEs(s) : s;
  };
  const onMove = (uci) => {
    const r = playMove(ex, st.ply, st.fen, uci);
    if (!r.legal) return;
    moveSound();
    setHint(0);
    setSays(c('board.moved', { san: san(st.fen, uci) }));
    setSt({ ...st, fen: r.fen, last: uci, wait: true, tried: uci, before: st.fen });
    if (r.done) {
      timer.current = setTimeout(
        () => onSubmit({ ok: r.ok, hinted: hinted.current, tried: uci, before: st.fen, solution: lineText(ex.fen, ex.line, lang) }),
        320,
      );
      return;
    }
    timer.current = setTimeout(() => {
      const g = game(r.fen);
      g.move(parseUci(r.reply));
      moveSound();
      setSays(c('board.moved', { san: san(r.fen, r.reply) }));
      setSt({ fen: g.fen(), ply: st.ply + 2, last: r.reply, wait: false });
    }, REPLY_MS);
  };

  // Al fallar, la pieza vuelve y una flecha enseña la jugada buena.
  const shown = failed ? st.before : st.fen;
  const arrows = failed
    ? [
        [st.tried.slice(0, 2), st.tried.slice(2, 4), 'bad'],
        [line[st.ply].slice(0, 2), line[st.ply].slice(2, 4), 'ok'],
      ]
    : hintArrows(hint, line[st.ply]);
  return (
    <>
      <Board
        fen={shown}
        orient={ex.orient ?? turnOf(ex.fen)}
        movable={!locked && !st.wait}
        onMove={onMove}
        last={failed ? undefined : st.last}
        arrows={arrows}
        marks={hintMarks(hint, line[st.ply])}
      />
      <Bar fen={ex.fen}>
        <span>{hint ? c(`line.hint${hint}`) : st.ply > 0 ? c('line.yours') : c(`turn.${turnOf(ex.fen)}`)}</span>
        {!locked && (
          <button
            type="button"
            class="cb-hint"
            disabled={hint >= HINTS}
            onClick={() => {
              hinted.current = true;
              setHint(hint + 1);
            }}
          >
            {hint ? c('line.more') : c('line.hint')}
          </button>
        )}
      </Bar>
      <p class="sr-only" role="status">
        {says}
      </p>
    </>
  );
}

/** «¿Jaque, mate o ahogado?» */
function Status({ ex, value, onChange, locked, result }) {
  const all = ['check', 'mate', 'stalemate', 'none'];
  return (
    <>
      <Board fen={ex.fen} orient={ex.orient} last={ex.last} />
      <Bar fen={ex.fen} />
      <div class="options cb-opts" role="radiogroup" aria-label={c('board.label')}>
        {all.map((k, i) => {
          const on = value?.pick === k;
          const cls = locked && on ? (result ? 'correct' : 'wrong') : '';
          return (
            <button
              type="button"
              role="radio"
              aria-checked={on}
              class={`option ${cls}`}
              disabled={locked}
              data-key={i + 1}
              onClick={() => onChange({ pick: k, solution: c(`status.${ex.answer}`) })}
            >
              {c(`status.${k}`)}
              {cls && <Mark ok={cls === 'correct'} />}
            </button>
          );
        })}
      </div>
    </>
  );
}

const diffText = (d) => (d === 0 ? c('material.even') : `${c(`material.${d > 0 ? 'w' : 'b'}`)} +${Math.abs(d)}`);

/** «Cuenta el material»: quién tiene más y por cuánto. */
function Material({ ex, value, onChange, locked }) {
  const by = value?.by ?? 0;
  const set = (side, n) => onChange({ side, by: side === '=' ? 0 : n, solution: diffText(ex.answer) });
  const active = value?.side && value.side !== '=' && !locked;
  const step = (d) => set(value.side, Math.max(0, Math.min(39, by + d)));
  return (
    <>
      <Board fen={ex.fen} orient={ex.orient} />
      <Bar fen={ex.fen}>
        <span class="cb-values">
          {['p', 'n', 'b', 'r', 'q'].map((t, i) => (
            <span aria-label={`${c(`piece.${t}.the`)}: ${[1, 3, 3, 5, 9][i]}`}>
              <Piece type={t} color="w" />
              {[1, 3, 3, 5, 9][i]}
            </span>
          ))}
        </span>
      </Bar>
      <div class="cb-mat">
        <div class="options" role="radiogroup" aria-label={c('material.ahead')}>
          {[
            ['w', 'w'],
            ['=', 'even'],
            ['b', 'b'],
          ].map(([side, k], i) => (
            <button
              type="button"
              role="radio"
              aria-checked={value?.side === side}
              class="option"
              disabled={locked}
              data-key={i + 1}
              onClick={() => set(side, by)}
            >
              {c(`material.${k}`)}
            </button>
          ))}
        </div>
        <div class="cb-step" role="group" aria-label={c('material.by')} inert={!active}>
          <button type="button" aria-label={c('material.less')} onClick={() => step(-1)}>
            −
          </button>
          <output aria-live="polite">
            +{by} <small>{c('material.pts')}</small>
          </output>
          <button type="button" aria-label={c('material.more')} onClick={() => step(1)}>
            +
          </button>
        </div>
      </div>
    </>
  );
}

/** «Elige el plan»: al marcar un plan, sus flechas aparecen en el tablero. */
function Plan(props) {
  const { ex, value, locked, result } = props;
  const pick = typeof value === 'number' ? ex.arrows?.[value] : null;
  const kind = locked ? (result ? 'ok' : 'bad') : 'plan';
  return (
    <>
      <Board fen={ex.fen} orient={ex.orient} arrows={(pick ?? []).map(([a, b]) => [a, b, kind])} />
      <Bar fen={ex.fen} />
      <MultipleChoice {...props} />
    </>
  );
}

const KINDS = { dests: Dests, line: Line, status: Status, material: Material, plan: Plan };
export function ChessExercise(props) {
  const K = KINDS[props.ex.type];
  return <K {...props} />;
}
