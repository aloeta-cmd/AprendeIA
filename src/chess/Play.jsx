// «Juega contra el pingüino»: nivel y color, partida (guardada al vuelo) y resumen con los errores clave.
import '../lesson.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { lang } from '../i18n/index.js';
import { play } from '../lib/sound.js';
import { getState, setState } from '../lib/store.js';
import { navigate } from '../router.js';
import { Board } from './Board.jsx';
import { EngineGate } from './engine/EngineGate.jsx';
import { countGrades, keyMistakes, reviewMove } from './engine/judge.js';
import { LEVELS, botMove } from './engine/levels.js';
import { getEngine } from './engine/load.js';
import { AskEngine, EvalBar, Grade, ReviewDialog } from './engine/MoveReview.jsx';
import { HINTS, hintArrows, hintMarks } from './hints.js';
import { outcomeOf, replay } from './match.js';
import { sanEs } from './rules.js';
import { c } from './text.js';
import './chess.css';

const saveGame = (game) => setState((s) => ({ ...s, game }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sanOf = (m) => (lang === 'es' ? sanEs(m.san) : m.san);

function Setup({ onStart, saved }) {
  const [level, setLevel] = useState(saved?.level ?? 2);
  const [color, setColor] = useState('w');
  return (
    <div class="lesson play">
      <div class="lesson-top">
        <button type="button" class="icon-btn" aria-label={c('play.exit')} onClick={() => navigate('/')}>
          <Icon name="close" />
        </button>
      </div>
      <section class="lesson-body play-setup">
        <div class="play-head">
          <Mascot pose="se_anima" play="once" size={112} />
          <h1>{c('play.title')}</h1>
        </div>
        {saved?.moves.length > 0 && !saved.over && (
          <button type="button" class="btn ghost block" onClick={() => onStart(saved)}>
            {c('play.resume', { level: c(`level.${saved.level}.name`), n: Math.ceil(saved.moves.length / 2) })}
          </button>
        )}
        <h2 id="h-level">{c('play.level')}</h2>
        <div class="play-levels" role="radiogroup" aria-labelledby="h-level">
          {LEVELS.map((l) => (
            <button type="button" role="radio" aria-checked={level === l.id} class="option" onClick={() => setLevel(l.id)}>
              <b>{c(`level.${l.id}.name`)}</b>
              <span class="muted">{c(`level.${l.id}.about`)}</span>
            </button>
          ))}
        </div>
        <h2 id="h-color">{c('play.color')}</h2>
        <div class="seg" role="radiogroup" aria-labelledby="h-color">
          {['w', 'b', 'any'].map((k) => (
            <button type="button" role="radio" aria-checked={color === k} onClick={() => setColor(k)}>
              {c(`play.as.${k}`)}
            </button>
          ))}
        </div>
      </section>
      <div class="lesson-foot">
        <button
          type="button"
          class="btn block"
          onClick={() => onStart({ level, color: color === 'any' ? (Math.random() < 0.5 ? 'w' : 'b') : color, moves: [], over: null })}
        >
          {c('play.start')}
        </button>
      </div>
    </div>
  );
}

function Match({ match, onOver }) {
  const { level, color } = match;
  const [moves, setMoves] = useState(match.moves);
  const [bar, setBar] = useState(!!getState().settings.evalBar);
  const [score, setScore] = useState(null);
  const [hint, setHint] = useState({ level: 0, uci: null });
  const [failed, setFailed] = useState(false);
  const [quit, setQuit] = useState(false);
  const g = useMemo(() => replay(moves), [moves]);
  const at = useRef(moves);
  at.current = moves;
  const history = useMemo(() => g.history({ verbose: true }), [g]);
  const mine = g.turn() === color;
  const over = outcomeOf(g, color);
  const last = history.at(-1);
  const myLast = history.findLast((m) => m.color === color);

  useEffect(() => {
    saveGame({ level, color, moves, over: null });
    setHint({ level: 0, uci: null });
    if (over) {
      const id = setTimeout(() => onOver({ level, color, moves, over }), 900);
      return () => clearTimeout(id);
    }
    if (mine) return undefined;
    // Turno del pingüino: si mientras piensa se deshace la jugada, su respuesta se descarta.
    let alive = true;
    Promise.all([botMove(getEngine(), moves, level), wait(550)]).then(
      ([uci]) => {
        if (!alive) return;
        play('move', getState().settings.sound);
        setMoves([...moves, uci]);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [moves, failed]);

  useEffect(() => {
    if (!bar || over || !mine) return;
    getEngine()
      .search({ moves, nodes: 120000 })
      .then(
        ({ lines }) => at.current === moves && lines[0] && setScore(color === 'w' ? lines[0].score : -lines[0].score),
        () => {},
      );
  }, [moves, bar]);

  const onMove = (uci) => {
    play('move', getState().settings.sound);
    setMoves([...moves, uci]);
  };
  const askHint = async () => {
    if (hint.uci) return setHint({ ...hint, level: hint.level + 1 });
    setHint({ level: 0, uci: null, busy: true });
    try {
      const { best } = await getEngine().search({ moves, nodes: 300000 });
      if (at.current === moves) setHint({ level: 1, uci: best });
    } catch {
      setFailed(true);
    }
  };
  // Deshacer devuelve el turno a la persona: quita su última jugada y la respuesta, si ya llegó.
  const undo = () => setMoves(moves.slice(0, mine ? -2 : -1));
  const toggleBar = () => {
    setState((s) => ({ ...s, settings: { ...s.settings, evalBar: !bar } }));
    setBar(!bar);
  };
  const says = failed
    ? c('eng.failed')
    : over
      ? c('play.ended')
      : !mine
        ? c('play.thinks')
        : hint.level
          ? c(`line.hint${hint.level}`)
          : g.isCheck()
            ? c('play.check')
            : last
              ? c('play.replied', { san: sanOf(last) })
              : c('play.begin');

  return (
    <div class="lesson play">
      <h1 class="sr-only">{c('play.title')}</h1>
      <div class="lesson-top">
        <button type="button" class="icon-btn" aria-label={c('play.exit')} onClick={() => navigate('/')}>
          <Icon name="close" />
        </button>
        <b class="play-lvl">{c(`level.${level}.name`)}</b>
        <button type="button" class="chip-btn" aria-pressed={bar} onClick={toggleBar}>
          <Icon name="chart" /> {c('eng.barBtn')}
        </button>
      </div>
      <section class="lesson-body">
        <div class="play-pal">
          <Mascot pose={over ? 'saluda' : hint.level || !mine ? 'piensa' : 'se_anima'} play={hint.level ? 'once' : 'idle'} size={84} />
          <p class="play-says" role="status">
            {says}
          </p>
        </div>
        {bar && <EvalBar score={score} />}
        <Board
          fen={g.fen()}
          orient={color}
          movable={mine && !over && !failed}
          onMove={onMove}
          last={last && last.from + last.to}
          marks={hintMarks(hint.level, hint.uci)}
          arrows={hintArrows(hint.level, hint.uci)}
        />
        <div class="cb-bar">
          <span class={`cb-turn ${color}`} aria-hidden="true" />
          <span>{c(`play.youAre.${color}`)}</span>
        </div>
        {quit ? (
          <div class="play-quit" role="alertdialog" aria-label={c('play.sure')}>
            <b>{c('play.sure')}</b>
            <button type="button" class="btn small bad" onClick={() => onOver({ level, color, moves, over: { result: 'lose', why: 'resign' } })}>
              {c('play.resign')}
            </button>
            <button type="button" class="btn small ghost" onClick={() => setQuit(false)}>
              {c('play.stay')}
            </button>
          </div>
        ) : failed ? (
          <button type="button" class="btn block" onClick={() => setFailed(false)}>
            {c('gate.retry')}
          </button>
        ) : (
          <>
            <div class="play-tools">
              <button type="button" class="chip-btn" disabled={!mine || !!over || hint.busy || hint.level >= HINTS} onClick={askHint}>
                <Icon name="spark" /> {hint.level ? c('line.more') : c('line.hint')}
              </button>
              <button type="button" class="chip-btn" disabled={!myLast || !!over} onClick={undo}>
                <Icon name="undo" /> {c('play.undo')}
              </button>
              <button type="button" class="chip-btn" disabled={!!over} onClick={() => setQuit(true)}>
                <Icon name="close" /> {c('play.resign')}
              </button>
            </div>
            {myLast && mine && !over && <AskEngine key={moves.length} fen={myLast.before} uci={myLast.lan} orient={color} cls="ask-engine wide" />}
          </>
        )}
      </section>
    </div>
  );
}

const POSE = { win: 'celebra', draw: 'saluda', lose: 'se_anima' };

function Summary({ match, onAgain }) {
  const { level, color, moves, over } = match;
  const mine = useMemo(
    () =>
      replay(moves)
        .history({ verbose: true })
        .map((m, i) => ({ fen: m.before, uci: m.lan, san: sanOf(m), n: Math.floor(i / 2) + 1, color: m.color }))
        .filter((m) => m.color === color),
    [moves],
  );
  const [reviews, setReviews] = useState([]);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(null);
  const head = useRef(null);
  useEffect(() => {
    saveGame(null);
    head.current?.focus();
    play(over.result === 'win' ? 'complete' : 'tap', getState().settings.sound);
    let alive = true;
    (async () => {
      const eng = getEngine();
      for (const m of mine) {
        const r = { ...(await reviewMove(eng, m.fen, m.uci, { nodes: 100000 })), san: m.san, n: m.n };
        if (!alive) return;
        setReviews((rs) => [...rs, r]);
      }
    })().catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);
  const done = reviews.length === mine.length;
  const key = keyMistakes(reviews);
  return (
    <div class="lesson play">
      <section class="lesson-body play-end">
        <Mascot pose={POSE[over.result]} play="once" times={over.result === 'win' ? 2 : 1} size={150} />
        <h1 tabIndex={-1} ref={head}>
          {c(`play.result.${over.result}`)}
        </h1>
        <p class="muted">
          {c(`play.why.${over.why}`)} · {c(`level.${level}.name`)}
        </p>
        {mine.length > 0 && (
          <div class="card play-sum">
            {!done ? (
              <p role="status">{failed ? c('eng.failed') : c('play.reviewing', { i: reviews.length + 1, n: mine.length })}</p>
            ) : (
              <>
                <h2>{key.length ? c('play.key') : c('play.clean')}</h2>
                <ul role="list" class="key-list">
                  {key.map((r) => (
                    <li>
                      <button type="button" onClick={() => setOpen(r)}>
                        <span>
                          <b>{c('play.move', { n: r.n, san: r.san })}</b>
                          <Grade grade={r.grade} />
                        </span>
                        <Icon name="play" solid />
                      </button>
                    </li>
                  ))}
                </ul>
                <dl class="grade-count">
                  {countGrades(reviews).map(([g, n]) => (
                    <div>
                      <dt>{c(`grade.${g}`)}</dt>
                      <dd>{n}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
        )}
      </section>
      <div class="lesson-foot play-foot">
        <button type="button" class="btn block" onClick={onAgain}>
          {c('play.again')}
        </button>
        <a class="btn ghost block" href="#/">
          {c('play.exit')}
        </a>
      </div>
      {open && <ReviewDialog review={open} orient={color} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function Play() {
  const [match, setMatch] = useState(null);
  return match?.over ? (
    <Summary match={match} onAgain={() => setMatch(null)} />
  ) : match ? (
    <Match match={match} onOver={setMatch} />
  ) : (
    <PlayGate>
      <Setup saved={getState().game} onStart={setMatch} />
    </PlayGate>
  );
}

function PlayGate({ children }) {
  return (
    <EngineGate
      title={c('play.title')}
      wrap={(gate) => (
        <div class="lesson play">
          <div class="lesson-top">
            <button type="button" class="icon-btn" aria-label={c('play.exit')} onClick={() => navigate('/')}>
              <Icon name="close" />
            </button>
          </div>
          <section class="lesson-body">{gate}</section>
        </div>
      )}
    >
      {children}
    </EngineGate>
  );
}
