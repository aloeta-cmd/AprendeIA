// Bienvenida de la primera vez: presentación del pingüino, meta diaria y (opcional) prueba de nivel.
import { useEffect, useRef, useState } from 'preact/hooks';
import { courses, loadUnits, units, unitsOf } from '../content/index.js';
import { lang, t } from '../i18n/index.js';
import { placementTiers } from '../lib/placement.js';
import { DAILY_GOALS } from '../lib/scoring.js';
import { setState } from '../lib/store.js';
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
      <Async load={() => Promise.all([loadUnits(TIERS.flat()), import('./Placement.jsx')])} label={t('onb.loadingTest')}>
        {([full, m]) => (
          <m.PlacementTest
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
