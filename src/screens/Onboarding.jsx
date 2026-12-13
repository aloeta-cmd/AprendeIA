// Bienvenida de la primera vez: presentación de Nodo, meta diaria y (opcional) prueba de nivel.
import { useEffect, useRef, useState } from 'preact/hooks';
import { loadUnits, units } from '../content/index.js';
import { lang, t } from '../i18n/index.js';
import { checkAnswer, hashString } from '../lib/checker.js';
import { nextTier, placementTiers, placementUnit, tierQuestions } from '../lib/placement.js';
import { DAILY_GOALS } from '../lib/scoring.js';
import { setState } from '../lib/store.js';
import { Exercise, isComplete } from '../exercises/Exercise.jsx';
import { Async } from '../components/Async.jsx';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { Confetti } from '../components/Confetti.jsx';

const unitIds = units.filter((u) => u.ready).map((u) => u.id);
const TIERS = placementTiers(unitIds);

/** Título que recibe el foco al cambiar de paso (lectores de pantalla y teclado). */
function Title({ children, id = 'onb-title' }) {
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <h1 id={id} tabIndex={-1} ref={ref}>
      {children}
    </h1>
  );
}

function finish(goal, placed) {
  setState((s) => ({ ...s, onboarded: true, dailyGoal: goal, placement: placed ? { unit: placed, at: Date.now() } : null }));
  location.hash = '/';
}

export function Onboarding() {
  const [stage, setStage] = useState('welcome');
  const [goal, setGoal] = useState(20);
  const [placed, setPlaced] = useState(null);

  if (stage === 'welcome') {
    return (
      <div class="onb">
        <div class="onb-hero">
          <Mascot mood="cheer" anim="wave" className="huge" />
        </div>
        <Title>{t('onb.welcomeTitle')}</Title>
        <p class="onb-lead">{t('onb.welcomeLead')}</p>
        <ul class="onb-points">
          {['spark', 'flask', 'loop'].map((icon, i) => (
            <li>
              <span class="onb-ico">
                <Icon name={icon} />
              </span>
              {t(`onb.point${i + 1}`)}
            </li>
          ))}
        </ul>
        <div class="onb-foot">
          <button type="button" class="btn block onb-next" onClick={() => setStage('goal')}>
            {t('onb.start')}
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'goal') {
    return (
      <div class="onb">
        <Steps n={1} />
        <Title>{t('onb.goalTitle')}</Title>
        <p class="onb-lead">{t('onb.goalLead')}</p>
        <div class="goal-pick" role="radiogroup" aria-labelledby="onb-title">
          {DAILY_GOALS.map((g) => (
            <button type="button" role="radio" aria-checked={goal === g.xp} class="option" onClick={() => setGoal(g.xp)}>
              <span>
                <b>{t(`goals.${g.xp}`)}</b>
                <br />
                <span class="muted">{t('onb.minutes', { n: Math.max(5, Math.round(g.xp / 25) * 5) })}</span>
              </span>
            </button>
          ))}
        </div>
        <div class="onb-foot">
          <button type="button" class="btn block onb-next" onClick={() => setStage('level')}>
            {t('onb.continue')}
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'level') {
    return (
      <div class="onb">
        <Steps n={2} />
        <Title>{t('onb.levelTitle')}</Title>
        <div class="stack">
          <button type="button" class="choice-card onb-scratch" onClick={() => finish(goal, null)}>
            <Mascot mood="happy" className="mini" />
            <span>
              <b>{t('onb.scratch')}</b>
              <br />
              <span class="muted">{t('onb.scratchSub')}</span>
            </span>
          </button>
          <button type="button" class="choice-card onb-test" onClick={() => setStage('test')}>
            <Mascot mood="think" className="mini" />
            <span>
              <b>{t('onb.test')}</b>
              <br />
              <span class="muted">{t('onb.testSub')}</span>
            </span>
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'test') {
    return (
      <Async load={() => loadUnits(TIERS.flat())} label={t('onb.loadingTest')}>
        {(full) => (
          <PlacementTest
            units={full}
            onDone={(unit) => {
              setPlaced(unit);
              setStage('result');
            }}
            onSkip={() => finish(goal, null)}
          />
        )}
      </Async>
    );
  }

  // Resultado
  const unit = units.find((u) => u.id === placed);
  return (
    <div class="onb">
      {unit && <Confetti count={40} />}
      <div class="onb-hero">
        <Mascot mood={unit ? 'cheer' : 'happy'} anim="hop" className="huge" />
      </div>
      <Title>{unit ? t('onb.placedTitle') : t('onb.notPlacedTitle')}</Title>
      <p class="onb-lead" lang={unit && unit.lang !== lang ? unit.lang : undefined}>
        {unit ? t('onb.placedLead', { n: unit.index + 1, title: unit.title }) : t('onb.notPlacedLead')}
      </p>
      <div class="onb-foot">
        <button type="button" class="btn block onb-next" onClick={() => finish(goal, placed)}>
          {t('onb.go')}
        </button>
      </div>
    </div>
  );
}

function Steps({ n }) {
  return (
    <p class="onb-steps" aria-label={t('onb.stepOf', { n, total: 2 })}>
      {[1, 2].map((i) => (
        <span class={i <= n ? 'on' : ''} aria-hidden="true" />
      ))}
    </p>
  );
}

/** Prueba adaptativa: tramos de 3 preguntas; se detiene al primer tramo no superado. */
function PlacementTest({ units: full, onDone, onSkip }) {
  const byId = Object.fromEntries(full.map((u) => [u.id, u]));
  const [scores, setScores] = useState([]);
  const [tier, setTier] = useState(0);
  const [qi, setQi] = useState(0);
  const [hits, setHits] = useState(0);
  const [response, setResponse] = useState(null);
  const [result, setResult] = useState(null); // true/false tras comprobar
  const headRef = useRef(null);
  const btnRef = useRef(null);

  const questions = tierQuestions(byId[TIERS[tier][0]], byId[TIERS[tier][1]]);
  const q = questions[qi];
  const total = TIERS.length * questions.length;
  const doneCount = scores.length * questions.length + qi + (result === null ? 0 : 1);

  useEffect(() => headRef.current?.focus(), [tier, qi]);
  useEffect(() => {
    if (result !== null) btnRef.current?.focus();
  }, [result]);

  const check = () => setResult(checkAnswer(q, response));
  const next = () => {
    const h = hits + (result ? 1 : 0);
    setResponse(null);
    setResult(null);
    if (qi + 1 < questions.length) {
      setHits(h);
      setQi(qi + 1);
      return;
    }
    const sc = [...scores, h];
    const nt = nextTier(sc, TIERS.length);
    if (nt === null) return onDone(placementUnit(sc, unitIds));
    setScores(sc);
    setTier(nt);
    setQi(0);
    setHits(0);
  };

  return (
    <div class="lesson placement">
      <h1 class="sr-only">{t('onb.testTitle')}</h1>
      <div class="lesson-top">
        <button type="button" class="icon-btn" onClick={onSkip} aria-label={t('onb.skipTest')}>
          <Icon name="close" />
        </button>
        <div
          class="progress"
          role="progressbar"
          aria-label={t('lesson.progress')}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={Math.round((doneCount / total) * 100)}
        >
          <span style={{ width: `${(doneCount / total) * 100}%` }} />
        </div>
      </div>
      <section class="lesson-body" aria-labelledby="pl-q">
        <p class="kind">{t('onb.testKind', { n: tier + 1, total: TIERS.length })}</p>
        <h2 id="pl-q" class="prompt" tabIndex={-1} ref={headRef}>
          {q.type === 'tf' ? t('lesson.tfPrompt') : q.prompt}
        </h2>
        <Exercise ex={q} value={response} onChange={setResponse} locked={result !== null} seed={hashString(q.id)} result={result ?? undefined} />
        <p class="muted onb-note">{t('onb.testNote')}</p>
      </section>
      <div class="lesson-foot">
        {result === null ? (
          <button type="button" class="btn block" disabled={!isComplete(q, response)} onClick={check}>
            {t('lesson.check')}
          </button>
        ) : (
          <button type="button" ref={btnRef} class={`btn block ${result ? 'ok' : 'bad'}`} onClick={next}>
            <Icon name={result ? 'check' : 'x'} /> {result ? t('onb.right') : t('onb.wrong')} · {t('lesson.continue')}
          </button>
        )}
      </div>
    </div>
  );
}
