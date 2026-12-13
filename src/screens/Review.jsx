// Repaso espaciado: primero lo pendiente; si no hay, práctica con lo más débil.
import { useMemo } from 'preact/hooks';
import { getStep } from '../content/index.js';
import { dueIds } from '../lib/srs.js';
import { getState } from '../lib/store.js';
import { LessonPlayer } from './LessonPlayer.jsx';
import { Mascot } from '../components/Mascot.jsx';

export function reviewQueue(cards, now, limit = 10) {
  const valid = Object.fromEntries(Object.entries(cards).filter(([id]) => getStep(id)));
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
  if (start && q.ids.length) return <LessonPlayer reviewIds={q.ids} />;
  return (
    <div class="result" style="text-align:center">
      <Mascot mood={q.ids.length ? 'think' : 'sleepy'} className="big" />
      <h1>Repaso</h1>
      {q.ids.length === 0 ? (
        <p class="muted">Todavía no hay nada que repasar. Completa una lección y aquí aparecerán tus ejercicios para reforzarlos en el momento justo.</p>
      ) : (
        <>
          <p class="muted">
            {q.kind === 'due'
              ? `Tienes ${q.ids.length} ${q.ids.length === 1 ? 'ejercicio pendiente' : 'ejercicios pendientes'}. Lo que fallas vuelve pronto; lo que dominas, cada vez más tarde.`
              : 'No hay nada pendiente hoy. Puedes practicar tus ejercicios más débiles.'}
          </p>
          <p class="muted">El repaso no gasta energía y al terminar recuperas 1.</p>
          <a class="btn block" href="#/repaso/empezar">{q.kind === 'due' ? 'Empezar repaso' : 'Práctica libre'}</a>
        </>
      )}
    </div>
  );
}
