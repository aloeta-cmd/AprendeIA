// Bienvenida de la primera vez: presentación del pingüino, meta diaria y (opcional) prueba de nivel.
import { useEffect, useRef, useState } from 'preact/hooks';
import { courses, loadUnits, units, unitsOf } from '../content/index.js';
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

/** Unidades y tramos de la prueba de nivel de un curso (un curso corto puede no tener prueba). */
const unitIdsOf = (courseId) =>
  unitsOf(courseId)
    .filter((u) => u.ready)
    .map((u) => u.id);
const tiersOf = (courseId) => placementTiers(unitIdsOf(courseId));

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

function finish(goal, placed, courseId) {
  setState((s) => ({
    ...s,
    onboarded: true,
    dailyGoal: goal,
    currentCourse: courseId,
    placements: placed ? { ...s.placements, [courseId]: { unit: placed, at: Date.now() } } : s.placements,
  }));
  location.hash = '/';
}

export function Onboarding() {
  const [stage, setStage] = useState('welcome');
  const [courseId, setCourseId] = useState(courses[0].id);
  const TIERS = tiersOf(courseId);
  // Pasos visibles: curso (si hay varios), meta y nivel (si el curso tiene prueba).
  const multi = courses.length > 1;
  const TOTAL = (multi ? 1 : 0) + 1 + (TIERS.length ? 1 : 0);
  const [goal, setGoal] = useState(20);
  const [placed, setPlaced] = useState(null);

  if (stage === 'welcome') {
    return (
      <div class="onb">
        <div class="onb-hero">
          <Mascot pose="saluda" play="once" times={2} enter size={248} label={t('mascot.label')} eager />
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
          <button type="button" class="btn block onb-next" onClick={() => setStage(courses.length > 1 ? 'course' : 'goal')}>
            {t('onb.start')}
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'course') {
    return (
      <div class="onb">
        <Steps n={1} total={TOTAL} />
        <Title>{t('courses.pick')}</Title>
        <p class="onb-lead">{t('courses.pickLead')}</p>
        <div class="course-list" role="radiogroup" aria-labelledby="onb-title">
          {courses.map((c) => (
            <button
              type="button"
              role="radio"
              aria-checked={courseId === c.id}
              class={`course-card ${courseId === c.id ? 'active' : ''}`}
              style={{ '--hue': c.hue }}
              onClick={() => setCourseId(c.id)}
              lang={c.lang !== lang ? c.lang : undefined}
            >
              <span class="course-ic big" aria-hidden="true">
                <Icon name={c.icon} />
              </span>
              <span class="course-body">
                <b>{c.title}</b>
                <span class="muted">{c.tagline}</span>
              </span>
            </button>
          ))}
        </div>
        <div class="onb-foot">
          <button type="button" class="btn block onb-next" onClick={() => setStage('goal')}>
            {t('onb.continue')}
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'goal') {
    return (
      <div class="onb">
        <Steps n={multi ? 2 : 1} total={TOTAL} />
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
          <button type="button" class="btn block onb-next" onClick={() => (TIERS.length ? setStage('level') : finish(goal, null, courseId))}>
            {t('onb.continue')}
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'level') {
    return (
      <div class="onb">
        <Steps n={TOTAL} total={TOTAL} />
        <Title>{t('onb.levelTitle', { course: courses.find((c) => c.id === courseId)?.title })}</Title>
        <div class="stack">
          <button type="button" class="choice-card onb-scratch" onClick={() => finish(goal, null, courseId)}>
            <Mascot pose="se_anima" size={76} />
            <span>
              <b>{t('onb.scratch')}</b>
              <br />
              <span class="muted">{t('onb.scratchSub')}</span>
            </span>
          </button>
          <button type="button" class="choice-card onb-test" onClick={() => setStage('test')}>
            <Mascot pose="piensa" size={76} />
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
            tiers={TIERS}
            unitIds={unitIdsOf(courseId)}
            onDone={(unit) => {
              setPlaced(unit);
              setStage('result');
            }}
            onSkip={() => finish(goal, null, courseId)}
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
        <Mascot pose={unit ? 'celebra' : 'se_anima'} play="once" times={unit ? 2 : 1} size={240} />
      </div>
      <Title>{unit ? t('onb.placedTitle') : t('onb.notPlacedTitle')}</Title>
      <p class="onb-lead" lang={unit && unit.lang !== lang ? unit.lang : undefined}>
        {unit ? t('onb.placedLead', { n: unit.index + 1, title: unit.title }) : t('onb.notPlacedLead')}
      </p>
      <div class="onb-foot">
        <button type="button" class="btn block onb-next" onClick={() => finish(goal, placed, courseId)}>
          {t('onb.go')}
        </button>
      </div>
    </div>
  );
}

function Steps({ n, total }) {
  return (
    <p class="onb-steps" aria-label={t('onb.stepOf', { n, total })}>
      {Array.from({ length: total }, (_, k) => k + 1).map((i) => (
        <span class={i <= n ? 'on' : ''} aria-hidden="true" />
      ))}
    </p>
  );
}

/** Prueba adaptativa: tramos de 3 preguntas; se detiene al primer tramo no superado. */
function PlacementTest({ units: full, tiers: TIERS, unitIds, onDone, onSkip }) {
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
