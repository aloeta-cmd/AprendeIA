// Ruta de aprendizaje en el mundo polar. Día: cada lección es un témpano que flota en el mar al atardecer.
// Noche: una cornisa de nieve bajo la aurora. El pingüino está de pie en la lección actual y, cuando avanzas,
// salta desde la anterior. Detrás del paisaje, la ruta es una lista ordenada de botones (lectores de pantalla y teclado).
import { useEffect, useRef, useState } from 'preact/hooks';
import { getCourse, gradedIdsOfUnit, isLessonUnlocked, nextLessonId, unitsOf } from '../content/index.js';
import { masteryLevel, masteryOf } from '../lib/srs.js';
import { regenHearts } from '../lib/scoring.js';
import { xpToday } from '../lib/progress.js';
import { hoursLeftToday } from '../lib/reminders.js';
import { homePose, streakMoment } from '../lib/poses.js';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { Flag, GoalRing } from '../components/Props.jsx';
import { Scene } from '../components/Scene.jsx';
import { navigate } from '../router.js';
import { lang, t } from '../i18n/index.js';

// Desplazamiento horizontal de cada témpano (px desde el centro): un meandro suave, sin columna de círculos.
const MEANDER = [-64, 52, -18, 70, -58, 24, -40, 60];
const xOf = (i) => MEANDER[i % MEANDER.length];
// Geometría de las filas (px): debe coincidir con .floe-row y .floe en styles.css.
const ROW = 112;
const FLOE = 56;
const LIFT = 22; // distancia del témpano al final de su fila
const ROW_CUR = 262;
const FLOE_CUR = 66;
const LIFT_CUR = 64;
const GOAL_TOP = 20;
/** Práctica suelta de un curso: rutas de `practice` en course.json. */
const PRACTICE_ICON = { puzzles: 'target', jugar: 'knight' };
/** En el inicio respira; si cumpliste la meta lo celebra una vez y si se cortó la racha sigue triste. */
const HOME_PLAY = { saluda: 'idle', celebra: 'once', triste: 'loop' };
const POS_KEY = 'aprendeia:ruta';
const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function UnitPath({ unit, state, placed, current, open, started, voice }) {
  const otherLang = unit.lang !== lang ? unit.lang : undefined;
  const left = unit.lessons.filter((l) => !state.completed[l.id]).length;
  return (
    <ol class="floes">
      {unit.lessons.map((l, i) => {
        const done = !!state.completed[l.id];
        const unlocked = isLessonUnlocked(l.id, state.completed, placed);
        const isCur = l.id === current;
        const status = done ? t('path.done') : unlocked ? t('path.available') : t('path.locked');
        const x = xOf(i);
        const next = unit.lessons[i + 1];
        const nx = next ? xOf(i + 1) : 0;
        const kind = isCur ? 'current' : done ? 'done' : unlocked ? 'open' : 'locked';
        // Huellas hasta el siguiente témpano: distancia vertical según la altura de la fila siguiente.
        const dy = (isCur ? LIFT_CUR : LIFT) + (!next ? GOAL_TOP : next.id === current ? ROW_CUR - LIFT_CUR - FLOE_CUR : ROW - LIFT - FLOE);
        return (
          <li
            class={`floe-row ${kind} ${x > 0 ? 'right' : 'left'}`}
            style={{ '--x': `${x}px`, '--len': `${Math.hypot(nx - x, dy)}px`, '--ang': `${Math.atan2(dy, nx - x)}rad`, '--i': i }}
          >
            {isCur && voice}
            <button
              type="button"
              class={`floe ${kind}`}
              data-lesson={l.id}
              disabled={!unlocked}
              aria-label={`${i + 1}. ${l.title}, ${status}`}
              aria-current={isCur ? 'step' : undefined}
              onClick={() => open(l.id)}
            >
              {done && <Flag />}
              {!unlocked && <Icon name="lock" />}
              {unlocked && !done && !isCur && <Icon name={l.icon} />}
              <span class="sign" lang={otherLang}>
                {l.title}
                {isCur && <b class="go">{started ? t('path.continue') : t('path.start')} ›</b>}
              </span>
            </button>
          </li>
        );
      })}
      <li class={`floe-row goal ${left === 0 ? 'won' : ''}`} style={{ '--x': '0px' }}>
        <span class="badge-flag" aria-hidden="true">
          <Icon name="star" solid />
        </span>
        <span class="sign wide">
          {left === 0 ? t('path.chestOpen') : t('path.chest', { n: left })}
          {unit.badge && <b> «{unit.badge}»</b>}
        </span>
      </li>
    </ol>
  );
}

function Unit({ unit, state, placed, current, open, started, voice, goal }) {
  const otherLang = unit.lang !== lang ? unit.lang : undefined;
  const m = masteryOf(state.cards, gradedIdsOfUnit(unit.id));
  const doneCount = unit.lessons.filter((l) => state.completed[l.id]).length;
  const total = unit.lessons.length;
  const isCurrent = unit.lessons.some((l) => l.id === current);
  const complete = unit.ready && total > 0 && doneCount === total;
  return (
    <section class={`unit ${isCurrent ? 'is-current' : ''} ${complete ? 'is-done' : ''}`} aria-labelledby={`h-${unit.id}`}>
      <div class="banner">
        <div class="banner-text">
          <span class="unit-kicker">
            {complete ? t('path.unitDone', { n: unit.index + 1 }) : t('path.unitOf', { n: unit.index + 1, done: doneCount, total })}
          </span>
          <h2 id={`h-${unit.id}`} lang={otherLang}>
            {unit.title}
          </h2>
          {!isCurrent && <p lang={otherLang}>{unit.subtitle}</p>}
          {otherLang && <p class="unit-lang">{t('path.notTranslated')}</p>}
          {unit.ready && doneCount > 0 && <p class="mastery">{t('path.mastery', { level: t(`mastery.${masteryLevel(m).key}`) })}</p>}
        </div>
        {isCurrent && goal}
        {complete && (
          <span class="unit-check" aria-hidden="true">
            <Icon name="check" stroke-width="3.4" />
          </span>
        )}
      </div>
      {unit.ready ? (
        <UnitPath unit={unit} state={state} placed={placed} current={current} open={open} started={started} voice={voice} />
      ) : (
        <p class="soon muted">{t('path.soon')}</p>
      )}
    </section>
  );
}

/**
 * Al volver a la ruta después de avanzar, el pingüino salta desde el témpano anterior al actual.
 * Se mide después del primer pintado (no retrasa la carga): el pingüino espera oculto en su sitio un instante.
 */
function useHop(current, ref) {
  useEffect(() => {
    let prev = null;
    try {
      prev = sessionStorage.getItem(POS_KEY);
      sessionStorage.setItem(POS_KEY, current ?? '');
    } catch {
      /* sin almacenamiento: sin salto */
    }
    const peng = ref.current;
    const from = prev && prev !== current && document.querySelector(`.floe[data-lesson="${prev}"]`);
    const to = document.querySelector('.floe.current');
    if (!peng || !to) return undefined;
    // Con un respiro: en la carga inicial no compite con el primer pintado.
    const timer = setTimeout(() => hop(peng, from, to), 120);
    return () => clearTimeout(timer);
  }, [current]);
}

function hop(peng, from, to) {
  // La lección de hoy siempre a la vista (y no detrás de la barra inferior).
  const r = to.getBoundingClientRect();
  if (r.bottom > innerHeight - 130 || r.top < 0) to.scrollIntoView({ block: 'center' });
  if (!from || still() || !peng.animate) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const dx = a.left + a.width / 2 - (b.left + b.width / 2);
  const dy = a.top - b.top;
  peng.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: `translate(${dx}px, ${dy + 4}px) scale(1.12, 0.86)`, offset: 0.15 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(0.94, 1.08)`, offset: 0.55 },
      { transform: 'translate(0, 0) scale(1.14, 0.84)', offset: 0.86 },
      { transform: 'none' },
    ],
    { duration: 1100, delay: 350, easing: 'ease-in-out', fill: 'backwards' },
  );
  to.animate([{ transform: 'none' }, { transform: 'translateY(8px) scale(1.04, 0.94)' }, { transform: 'none' }], {
    duration: 600,
    delay: 1300,
    easing: 'ease-out',
  });
}

export function PathMap({ state, now }) {
  const course = getCourse(state.currentCourse) ?? getCourse('ia');
  const placed = state.placements[course.id]?.unit ?? null;
  const units = unitsOf(course.id);
  const current = nextLessonId(state.completed, placed, course.id);
  const today = xpToday(state, now);
  const goalPct = Math.min(100, Math.round((today / state.dailyGoal) * 100));
  const { hearts, nextInMs } = regenHearts(state.hearts, now);
  const [msg, setMsg] = useState('');
  const peng = useRef(null);
  useHop(current, peng);

  const open = (lessonId) => {
    if (hearts <= 0) {
      const min = Math.ceil((nextInMs ?? 0) / 60000);
      setMsg(t('path.noEnergy', { min }));
      return;
    }
    navigate(`/leccion/${lessonId}`);
  };
  useEffect(() => setMsg(''), [current]);

  const started = Object.keys(state.completed).length > 0;
  const moment = streakMoment(state.streak, now);
  const goalMet = goalPct >= 100;

  // Una sola voz: el pingüino dice lo más importante ahora mismo, desde su témpano.
  let title = t('path.keepGoing');
  let body = t('path.goalLine', { today, goal: state.dailyGoal });
  if (goalMet) title = t('path.goalDone');
  else if (!started) {
    title = t('path.hello');
    body = t('path.intro');
  } else if (moment === 'paused') {
    title = t('reminder.atRiskTitle', { n: state.streak.count });
    body = t('reminder.atRiskBody', { n: hoursLeftToday(now) });
  } else if (moment === 'lost') {
    title = t('path.lostTitle');
    body = t('path.lostBody');
  }
  const pose = homePose({ goalMet, moment });
  const voice = (
    <div class="voice">
      <div class="peng" ref={peng}>
        <Mascot pose={pose} play={HOME_PLAY[pose]} enter size={112} label={t('mascot.label')} eager />
      </div>
      <p class="bubble" role="status">
        <strong>{title}</strong> {body}
      </p>
    </div>
  );
  const goal = (
    <div
      class="goal-ring"
      role="progressbar"
      aria-label={t('path.goal')}
      aria-valuemin="0"
      aria-valuemax={state.dailyGoal}
      aria-valuenow={Math.min(today, state.dailyGoal)}
      aria-valuetext={t('path.goalValue', { today, goal: state.dailyGoal })}
    >
      <GoalRing pct={goalPct} />
      <span aria-hidden="true">
        {today}/{state.dailyGoal} XP
      </span>
    </div>
  );

  // Las unidades anteriores a la actual se pliegan para que la lección de hoy quede siempre a la vista.
  const curUnit = units.findIndex((u) => u.lessons.some((l) => l.id === current));
  const past = curUnit > 0 ? units.slice(0, curUnit) : [];
  const rest = curUnit > 0 ? units.slice(curUnit) : units;
  const props = { state, placed, current, open, started, voice, goal };

  return (
    <div class="world">
      <Scene />
      <h1 class="sr-only">{t('path.h1', { course: course.title })}</h1>
      {!current && <div class="floe-row current alone">{voice}</div>}
      <p role="alert" class={msg ? 'path-alert' : ''}>
        {msg}
      </p>
      {past.length > 0 && (
        <details class="past">
          <summary>
            <span class="unit-check" aria-hidden="true">
              <Icon name="check" stroke-width="3.4" />
            </span>
            {t('path.past', { n: past.length })}
          </summary>
          {past.map((u) => (
            <Unit key={u.id} unit={u} {...props} />
          ))}
        </details>
      )}
      {rest.map((u, i) => (
        <>
          <Unit key={u.id} unit={u} {...props} />
          {/* La práctica libre del curso va justo después de la unidad actual, no delante de la lección de hoy. */}
          {i === 0 &&
            course.practice?.map((p) => (
              <a class="practice-card" href={`#/${p}`}>
                <Icon name={PRACTICE_ICON[p]} />
                <span>
                  <b>{t(`practice.${p}.title`)}</b>
                  {t(`practice.${p}.body`)}
                </span>
                <Icon name="play" solid />
              </a>
            ))}
        </>
      ))}
      {course.notice && (
        <p class="course-notice">
          <Icon name="shield" />
          {course.notice}
        </p>
      )}
    </div>
  );
}
