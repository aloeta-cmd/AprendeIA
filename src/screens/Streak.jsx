// Pantalla de racha: el pingüino abraza la llama si hoy ya practicaste, duerme si la racha está en pausa
// hasta la lección de hoy y se pone triste si se cortó. Se llega desde la llama de arriba o al terminar una lección.
import { useEffect, useRef } from 'preact/hooks';
import { nextLessonId } from '../content/index.js';
import { currentStreak, dayKey, regenHearts } from '../lib/scoring.js';
import { calendarDays, wasActive } from '../lib/progress.js';
import { STREAK_POSE, streakMoment } from '../lib/poses.js';
import { t } from '../i18n/index.js';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import './streak.css';

export function Streak({ state, now }) {
  const moment = streakMoment(state.streak, now);
  const n = currentStreak(state.streak, dayKey(now));
  const best = state.streak.best;
  const ref = useRef(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  const next = nextLessonId(state.completed, state.placements[state.currentCourse]?.unit ?? null, state.currentCourse);
  // Sin energía, el repaso también cuenta para la racha y no la gasta.
  const practice = next && regenHearts(state.hearts, now).hearts > 0 ? `#/leccion/${next}` : '#/repaso';

  // Últimos 7 días, con hoy al final: la racha se ve seguida también a principios de semana.
  const dow = t('profile.dow').split('|');
  const week = calendarDays(now, 7).map((ts, i) => ({ label: dow[new Date(ts).getDay()], on: wasActive(state, dayKey(ts)), today: i === 6 }));

  return (
    <main class={`streak-screen ${moment}`} id="contenido" tabIndex={-1}>
      <div class="rays" aria-hidden="true" />
      <p class="say">{t(`streak.${moment}.say`)}</p>
      <Mascot pose={STREAK_POSE[moment]} play={moment === 'new' ? 'once' : 'loop'} size={296} eager />
      <h1 tabIndex={-1} ref={ref}>
        <span class="streak-n">{n}</span> <span class="streak-l">{t('streak.days', { n })}</span>
      </h1>
      <div class="streak-week" role="group" aria-label={t('profile.week')}>
        {week.map((d) => (
          <div class={`${d.on ? 'on' : ''} ${d.today ? 'today' : ''}`}>
            <i>{d.on && <Icon name="flame" solid />}</i>
            {d.label}
            <span class="sr-only">{d.on ? t('profile.active') : t('profile.inactive')}</span>
          </div>
        ))}
      </div>
      {best > 0 && <p class="streak-best">{n > 0 && n >= best ? t('streak.record') : t('streak.best', { n: best })}</p>}
      <div class="streak-foot">
        <a class="btn white block" href={moment === 'active' ? '#/' : practice}>
          {t(`streak.${moment}.cta`)}
        </a>
        {moment !== 'active' && (
          <a class="streak-later" href="#/">
            {t('streak.later')}
          </a>
        )}
      </div>
    </main>
  );
}
