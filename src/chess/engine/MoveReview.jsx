// Análisis de una jugada: tablero con la tuya y la mejor, categoría, valoración y explicación.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../../components/Icon.jsx';
import { lang } from '../../i18n/index.js';
import { Board } from '../Board.jsx';
import { c } from '../text.js';
import { EngineGate } from './EngineGate.jsx';
import { evalText, evalWords, explainReview } from './explain.js';
import { isError, reviewMove, winPct } from './judge.js';
import { getEngine } from './load.js';

const ICON = { excellent: 'star', good: 'check', inaccuracy: 'dots', mistake: 'x', blunder: 'x' };

export function Grade({ grade }) {
  return (
    <span class={`grade g-${grade}`}>
      <Icon name={ICON[grade]} stroke-width="3.4" /> {c(`grade.${grade}`)}
    </span>
  );
}

/** Barra de evaluación: cuánto prefiere el motor a cada bando. `score` va desde el punto de vista de las blancas. */
export function EvalBar({ score }) {
  const pct = score === null ? 50 : winPct(score);
  const text = score === null ? '…' : evalText(score, lang);
  return (
    <div class="evalbar" role="img" aria-label={c('eng.bar', { v: text })}>
      <span style={{ width: `${Math.max(4, Math.min(96, pct))}%` }} />
      <b class={pct >= 50 ? 'on-w' : 'on-b'}>{text}</b>
    </div>
  );
}

export function ReviewCard({ review, orient }) {
  const { fen, uci, best, mine, grade } = review;
  const arrow = (u, kind) => [u.slice(0, 2), u.slice(2, 4), kind];
  const same = best.move === uci;
  const arrows = same ? [arrow(uci, 'ok')] : [arrow(uci, isError(grade) ? 'bad' : 'plan'), arrow(best.move, 'ok')];
  const white = fen.split(' ')[1] === 'w';
  return (
    <div class="review">
      <EvalBar score={white ? mine.score : -mine.score} />
      <Board fen={fen} orient={orient ?? (white ? 'w' : 'b')} arrows={arrows} flip={false} />
      <p class="review-key">
        <span class={`dot ${same ? 'ok' : isError(grade) ? 'bad' : 'plan'}`} /> {c('eng.yours')}
        {!same && (
          <>
            <span class="dot ok" /> {c('eng.best')}
          </>
        )}
      </p>
      <Grade grade={grade} />
      <p class="review-why">{explainReview(review, lang)}</p>
      {!same && <p class="muted review-ev">{c('eng.evals', { mine: evalWords(mine.score, lang), best: evalWords(best.score, lang) })}</p>}
    </div>
  );
}

function Analysis({ fen, uci, review, orient }) {
  const [r, setR] = useState(review ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (review) return undefined;
    let alive = true;
    reviewMove(getEngine(), fen, uci).then(
      (x) => alive && setR(x),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);
  if (failed) return <p role="alert">{c('eng.failed')}</p>;
  if (!r) {
    return (
      <p class="review-wait" role="status">
        {c('eng.thinking')}
      </p>
    );
  }
  return <ReviewCard review={r} orient={orient} />;
}

/** Ventana de análisis. Con `review` enseña un análisis hecho; si no, lo calcula. */
export function ReviewDialog({ onClose, ...props }) {
  const ref = useRef(null);
  useEffect(() => ref.current.showModal(), []);
  return (
    <dialog class="review-dlg" ref={ref} aria-label={c('eng.title')} onClose={onClose}>
      <button type="button" class="icon-btn review-x" aria-label={c('eng.close')} onClick={() => ref.current.close()}>
        <Icon name="close" />
      </button>
      <EngineGate>
        <Analysis {...props} />
      </EngineGate>
      <button type="button" class="btn block" onClick={() => ref.current.close()}>
        {c('eng.back')}
      </button>
    </dialog>
  );
}

/** Botón «¿Fue buena mi jugada?» para ejercicios, puzzles y partidas. */
export function AskEngine({ fen, uci, orient, cls = 'ask-engine' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" class={cls} onClick={() => setOpen(true)}>
        <Icon name="target" /> {c('eng.ask')}
      </button>
      {open && <ReviewDialog fen={fen} uci={uci} orient={orient} onClose={() => setOpen(false)} />}
    </>
  );
}
