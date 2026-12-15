// Puzzles por tema: lista de conjuntos con tu nivel en cada uno y series cortas de posiciones reales.
import { registerSteps } from '../content/index.js';
import { Async } from '../components/Async.jsx';
import { t } from '../i18n/index.js';
import { useMemo } from 'preact/hooks';
import { getState, setState } from '../lib/store.js';
import { LessonPlayer } from '../screens/LessonPlayer.jsx';
import { Piece, PieceDefs } from './Pieces.jsx';
import { getSet, loadRows, puzzleSets, toStep } from './puzzles.js';
import { c } from './text.js';
import { pickSeries, rate, recordOf, SERIES } from './training.js';
import './chess.css';

/** Guarda el nivel del tema tras el primer intento de cada puzzle. */
const onGraded = (step, result) =>
  setState((s) => ({
    ...s,
    puzzles: { ...s.puzzles, [step.set]: rate(recordOf(s.puzzles, step.set), step.id.split('-')[2], step.rating, result) },
  }));

async function series(set) {
  const steps = pickSeries(await loadRows(set), recordOf(getState().puzzles, set)).map((row) => toStep(set, row));
  registerSteps(steps);
  return steps.map((s) => s.id);
}

function Series({ set }) {
  const load = useMemo(() => () => series(set), [set]);
  return (
    <Async load={load} label={t('loading.lesson')}>
      {(ids) => (
        <LessonPlayer reviewIds={ids} title={`${c('pz.title')}: ${getSet(set).title}`} doneTitle={c('pz.done')} exitTo="/puzzles" onGraded={onGraded} />
      )}
    </Async>
  );
}

export function Puzzles({ set, state }) {
  if (set && getSet(set)) return <Series key={set} set={set} />;
  return (
    <div class="stack">
      <PieceDefs />
      <h1 class="screen-title">{c('pz.title')}</h1>
      <p class="muted">
        {c('pz.lead', { n: SERIES })} {c('pz.free')}
      </p>
      <ul class="pz-list" role="list">
        {puzzleSets.map((s) => {
          const rec = recordOf(state.puzzles, s.id);
          return (
            <li>
              <a class="pz-card" href={`#/puzzles/${s.id}`}>
                <span class="pz-ic" aria-hidden="true">
                  <Piece type={s.piece} color="w" />
                </span>
                <span class="pz-t">
                  <b>{s.title}</b>
                  <span class="muted">{rec.seen.length ? c('pz.solved', { n: rec.ok }) : c('pz.fresh')}</span>
                </span>
                <span class="lvl">
                  {rec.r}
                  <small>{c('pz.level')}</small>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <p class="muted pz-src">
        {c('pz.src')} <a href={`${import.meta.env.BASE_URL}licencias.txt`}>{c('pz.licenses')}</a>
      </p>
    </div>
  );
}
