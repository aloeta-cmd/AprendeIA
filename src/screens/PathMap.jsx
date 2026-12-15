// Ruta de aprendizaje: el pingüino te recibe, la unidad actual va en grande y sus lecciones son
// nodos con volumen unidos por un camino que termina en un cofre. Las unidades ya superadas se pliegan.
import { useState } from 'preact/hooks';
import { getCourse, gradedIdsOfUnit, isLessonUnlocked, nextLessonId, unitsOf } from '../content/index.js';
import { masteryLevel, masteryOf } from '../lib/srs.js';
import { regenHearts } from '../lib/scoring.js';
import { xpToday } from '../lib/progress.js';
import { hoursLeftToday } from '../lib/reminders.js';
import { homePose, streakMoment } from '../lib/poses.js';
import { Chest } from '../components/Chest.jsx';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { navigate } from '../router.js';
import { lang, t } from '../i18n/index.js';

// Desplazamiento horizontal de cada nodo (px desde el centro) y alto de cada tramo del camino.
const ZIGZAG = [-72, -22, 48, 76, 26, -44];
const ROW = 106;
const ROW_BEFORE_CURRENT = 142; // deja sitio a la etiqueta «Empezar»
const xOf = (i) => ZIGZAG[i % ZIGZAG.length];

/** Práctica suelta de un curso: rutas de `practice` en course.json. */
const PRACTICE_ICON = { puzzles: 'target', jugar: 'knight' };
/** En el inicio respira; si cumpliste la meta lo celebra una vez y si se cortó la racha sigue triste. */
const HOME_PLAY = { saluda: 'idle', celebra: 'once', triste: 'loop' };

/** Tramo punteado entre el centro de un nodo y el del siguiente. */
function Trail({ from, to, height }) {
  return (
    <svg class="trail" width="1" height={height} aria-hidden="true">
      <path d={`M${from} 0C${from} ${height * 0.55} ${to} ${height * 0.45} ${to} ${height}`} />
    </svg>
  );
}

function UnitPath({ unit, state, placed, current, open, started }) {
  const otherLang = unit.lang !== lang ? unit.lang : undefined;
  const left = unit.lessons.filter((l) => !state.completed[l.id]).length;
  const chestX = 0;
  return (
    <ol class="path">
      {unit.lessons.map((l, i) => {
        const done = !!state.completed[l.id];
        const unlocked = isLessonUnlocked(l.id, state.completed, placed);
        const isCur = l.id === current;
        const status = done ? t('path.done') : unlocked ? t('path.available') : t('path.locked');
        const x = xOf(i);
        const last = i === unit.lessons.length - 1;
        const height = unit.lessons[i + 1]?.id === current ? ROW_BEFORE_CURRENT : ROW;
        return (
          <li class={`${x > 0 ? 'label-left' : ''} ${isCur && i === 0 ? 'first-current' : ''}`} style={{ '--x': `${x}px`, height: `${height}px` }}>
            <Trail from={x} to={last ? chestX : xOf(i + 1)} height={height} />
            <button
              type="button"
              class={`node ${done ? 'done' : ''} ${!unlocked ? 'locked' : ''} ${isCur ? 'current' : ''}`}
              disabled={!unlocked}
              aria-label={`${l.title}, ${status}`}
              aria-current={isCur ? 'step' : undefined}
              onClick={() => open(l.id)}
            >
              <Icon name={done ? 'check' : unlocked ? l.icon : 'lock'} stroke-width={done ? 3.4 : 2.4} />
              {isCur && <span class="node-tip">{started ? t('path.continue') : t('path.start')}</span>}
            </button>
            <span class={`node-label ${unlocked ? '' : 'muted'}`} aria-hidden="true" lang={otherLang}>
              {l.title}
            </span>
          </li>
        );
      })}
      <li class="chest-row">
        <Chest open={left === 0} />
        <span class={`chest-label ${left === 0 ? '' : 'muted'}`}>{left === 0 ? t('path.chestOpen') : t('path.chest', { n: left })}</span>
      </li>
    </ol>
  );
}

function Unit({ unit, state, placed, current, open, started }) {
  const otherLang = unit.lang !== lang ? unit.lang : undefined;
  const m = masteryOf(state.cards, gradedIdsOfUnit(unit.id));
  const doneCount = unit.lessons.filter((l) => state.completed[l.id]).length;
  const total = unit.lessons.length;
  const curIdx = unit.lessons.findIndex((l) => l.id === current);
  const isCurrent = curIdx >= 0;
  const complete = unit.ready && total > 0 && doneCount === total;
  const kicker = isCurrent
    ? t('path.lessonOf', { n: unit.index + 1, i: curIdx + 1, total })
    : complete
      ? t('path.unitDone', { n: unit.index + 1 })
      : t('path.unit', { n: unit.index + 1 });
  return (
    <section class={`unit ${isCurrent ? 'is-current' : ''} ${complete ? 'is-done' : ''}`} aria-labelledby={`h-${unit.id}`}>
      <div class="unit-head">
        <div class="unit-text">
          <span class="unit-kicker">{kicker}</span>
          <h2 id={`h-${unit.id}`} lang={otherLang}>
            {unit.title}
          </h2>
          {!isCurrent && <p lang={otherLang}>{unit.subtitle}</p>}
          {otherLang && <p class="unit-lang">{t('path.notTranslated')}</p>}
          {unit.ready && doneCount > 0 && <p class="mastery">{t('path.mastery', { level: t(`mastery.${masteryLevel(m).key}`) })}</p>}
        </div>
        {isCurrent && (
          <button
            type="button"
            class="unit-play"
            aria-label={t(started ? 'path.resume' : 'path.begin', { title: unit.lessons[curIdx].title })}
            onClick={() => open(current)}
          >
            <Icon name="play" solid />
          </button>
        )}
        {complete && (
          <span class="unit-check" aria-hidden="true">
            <Icon name="check" stroke-width="3.4" />
          </span>
        )}
      </div>
      {unit.ready ? (
        <UnitPath unit={unit} state={state} placed={placed} current={current} open={open} started={started} />
      ) : (
        <p class="soon muted">{t('path.soon')}</p>
      )}
    </section>
  );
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

  const open = (lessonId) => {
    if (hearts <= 0) {
      const min = Math.ceil((nextInMs ?? 0) / 60000);
      setMsg(t('path.noEnergy', { min }));
      return;
    }
    navigate(`/leccion/${lessonId}`);
  };

  const started = Object.keys(state.completed).length > 0;
  const moment = streakMoment(state.streak, now);
  const goalMet = goalPct >= 100;

  // Una sola voz: el pingüino dice lo más importante ahora mismo.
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

  // Las unidades anteriores a la actual se pliegan para que la lección de hoy quede siempre a la vista.
  const curUnit = units.findIndex((u) => u.lessons.some((l) => l.id === current));
  const past = curUnit > 0 ? units.slice(0, curUnit) : [];
  const rest = curUnit > 0 ? units.slice(curUnit) : units;
  const props = { state, placed, current, open, started };

  return (
    <>
      <h1 class="sr-only">{t('path.h1', { course: course.title })}</h1>
      <div class="hero">
        <Mascot pose={homePose({ goalMet, moment })} play={HOME_PLAY[homePose({ goalMet, moment })]} enter size={132} label={t('mascot.label')} eager />
        <div class="speech">
          <strong>{title}</strong>
          <p>{body}</p>
          <div
            class="goalbar"
            role="progressbar"
            aria-label={t('path.goal')}
            aria-valuemin="0"
            aria-valuemax={state.dailyGoal}
            aria-valuenow={Math.min(today, state.dailyGoal)}
            aria-valuetext={t('path.goalValue', { today, goal: state.dailyGoal })}
          >
            <span style={{ width: `${goalPct}%` }} />
          </div>
        </div>
      </div>
      <p role="alert" class={msg ? 'path-alert' : ''}>
        {msg}
      </p>

      {course.notice && (
        <p class="course-notice">
          <Icon name="shield" />
          {course.notice}
        </p>
      )}
      {course.practice?.map((p) => (
        <a class="practice-card" href={`#/${p}`}>
          <Icon name={PRACTICE_ICON[p]} />
          <span>
            <b>{t(`practice.${p}.title`)}</b>
            {t(`practice.${p}.body`)}
          </span>
          <Icon name="play" solid />
        </a>
      ))}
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
      {rest.map((u) => (
        <Unit key={u.id} unit={u} {...props} />
      ))}
    </>
  );
}
