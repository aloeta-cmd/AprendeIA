// Repaso espaciado: primero lo pendiente; si no hay, práctica con lo más débil.
import { useMemo } from 'preact/hooks';
import { loadStepsOf, stepExists } from '../content/index.js';
import { dueIds } from '../lib/srs.js';
import { getState } from '../lib/store.js';
import { t } from '../i18n/index.js';
import { LessonPlayer } from './LessonPlayer.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { Async } from '../components/Async.jsx';

export function reviewQueue(cards, now, limit = 10) {
  const valid = Object.fromEntries(Object.entries(cards).filter(([id]) => stepExists(id)));
  const due = dueIds(valid, now, limit);
  if (due.length) return { ids: due, kind: 'due' };
  const weakest = Object.entries(valid)
    .sort(([, a], [, b]) => a.box - b.box || a.due - b.due)
    .slice(0, Math.min(limit, 8))
    .map(([id]) => id);
  return { ids: weakest, kind: 'practice' };
}

export function Review({ start }) {
  const q = useMemo(() => reviewQueue(getState().cards, Date.now()), []);
  if (start && q.ids.length) {
    return (
      <Async load={() => loadStepsOf(q.ids)} label={t('loading.review')}>
        {() => <LessonPlayer reviewIds={q.ids} />}
      </Async>
    );
  }
  return (
    <div class="result" style="text-align:center">
      <Mascot pose={q.ids.length ? 'piensa' : 'duerme'} play="loop" size={220} />
      <h1>{t('review.title')}</h1>
      {q.ids.length === 0 ? (
        <p class="muted">{t('review.empty')}</p>
      ) : (
        <>
          <p class="muted">{q.kind === 'due' ? t('review.due', { n: q.ids.length }) : t('review.nothingDue')}</p>
          <p class="muted">{t('review.free')}</p>
          <a class="btn block" href="#/repaso/empezar">
            {q.kind === 'due' ? t('review.start') : t('review.practice')}
          </a>
        </>
      )}
    </div>
  );
}
