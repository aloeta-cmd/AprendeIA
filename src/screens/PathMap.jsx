// Ruta de aprendizaje: unidades con nodos que se desbloquean en orden.
import { useState } from 'preact/hooks';
import { getCourse, gradedIdsOfUnit, isLessonUnlocked, nextLessonId, unitsOf } from '../content/index.js';
import { masteryLevel, masteryOf } from '../lib/srs.js';
import { regenHearts } from '../lib/scoring.js';
import { xpToday } from '../lib/progress.js';
import { hoursLeftToday, streakStatus } from '../lib/reminders.js';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { navigate } from '../router.js';
import { lang, t } from '../i18n/index.js';

const ZIGZAG = [0, 54, 76, 54, 0, -54, -76, -54];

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

  return (
    <>
      <h1 class="sr-only">{t('path.h1', { course: course.title })}</h1>
      <a class="course-switch" href="#/cursos" style={{ '--hue': course.hue }} lang={course.lang !== lang ? course.lang : undefined}>
        <span class="course-ic" aria-hidden="true">
          <Icon name={course.icon} />
        </span>
        <span class="course-name">
          <small>{t('courses.current')}</small>
          {course.title}
        </span>
        <span class="course-change">{t('courses.change')}</span>
      </a>
      <div class="hero">
        <Mascot mood={goalPct >= 100 ? 'cheer' : 'happy'} label={t('mascot.label')} />
        <div class="card">
          <strong>{started ? (goalPct >= 100 ? t('path.goalDone') : t('path.keepGoing')) : t('path.hello')}</strong>
          <div class="muted" style="font-size:0.92rem">
            {started ? t('path.goalLine', { today, goal: state.dailyGoal }) : t('path.intro')}
          </div>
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
      {current && streakStatus(state.streak, now) === 'atRisk' && (
        <div class="at-risk" role="status">
          <span class="at-risk-ic" aria-hidden="true">
            <Icon name="flame" />
          </span>
          <div>
            <strong>{t('reminder.atRiskTitle', { n: state.streak.count })}</strong>
            <p>{t('reminder.atRiskBody', { n: hoursLeftToday(now) })}</p>
          </div>
        </div>
      )}
      {current && (
        <button type="button" class="btn block" onClick={() => open(current)}>
          <Icon name="play" width="20" height="20" /> {started ? t('path.continue') : t('path.start')}
        </button>
      )}
      <p role="alert" class="muted" style="text-align:center;min-height:1.5em;margin:8px 0 0">
        {msg}
      </p>

      {units.map((u) => {
        const ids = gradedIdsOfUnit(u.id);
        const m = masteryOf(state.cards, ids);
        const level = masteryLevel(m);
        return (
          <section class={`unit ${u.ready ? '' : 'locked'}`} style={{ '--hue': u.hue }} aria-labelledby={`h-${u.id}`}>
            <div class="unit-head">
              <h2 id={`h-${u.id}`} lang={u.lang !== lang ? u.lang : undefined}>
                {t('path.unit', { n: u.index + 1 })} · {u.title}
              </h2>
              <p lang={u.lang !== lang ? u.lang : undefined}>{u.subtitle}</p>
              {u.lang !== lang && <p class="unit-lang">{t('path.notTranslated')}</p>}
              {u.ready && (
                <div class="mastery">
                  <span>{t('path.mastery', { level: t(`mastery.${level.key}`) })}</span>
                  <div class="goalbar" aria-hidden="true">
                    <span style={{ width: `${Math.round(m * 100)}%` }} />
                  </div>
                </div>
              )}
            </div>
            {u.ready ? (
              <ol class="path">
                {u.lessons.map((l, i) => {
                  const done = !!state.completed[l.id];
                  const unlocked = isLessonUnlocked(l.id, state.completed, placed);
                  const isCur = l.id === current;
                  const status = done ? t('path.done') : unlocked ? t('path.available') : t('path.locked');
                  return (
                    <li style={{ '--x': `${ZIGZAG[i % ZIGZAG.length]}px` }}>
                      <button
                        type="button"
                        class={`node ${done ? 'done' : ''} ${!unlocked ? 'locked' : ''} ${isCur ? 'current' : ''}`}
                        disabled={!unlocked}
                        aria-label={`${l.title}, ${status}`}
                        aria-current={isCur ? 'step' : undefined}
                        onClick={() => open(l.id)}
                      >
                        <Icon name={unlocked ? l.icon : 'lock'} />
                      </button>
                      <span class="node-label" aria-hidden="true" lang={u.lang !== lang ? u.lang : undefined}>
                        {l.title}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p class="soon muted">{t('path.soon')}</p>
            )}
          </section>
        );
      })}
    </>
  );
}
