// Ruta de aprendizaje: unidades con nodos que se desbloquean en orden.
import { useState } from 'preact/hooks';
import { gradedIdsOfUnit, isLessonUnlocked, nextLessonId, units } from '../content/index.js';
import { masteryLevel, masteryOf } from '../lib/srs.js';
import { regenHearts } from '../lib/scoring.js';
import { xpToday } from '../lib/progress.js';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { navigate } from '../router.js';

const ZIGZAG = [0, 54, 76, 54, 0, -54, -76, -54];

export function PathMap({ state, now }) {
  const current = nextLessonId(state.completed);
  const today = xpToday(state, now);
  const goalPct = Math.min(100, Math.round((today / state.dailyGoal) * 100));
  const { hearts, nextInMs } = regenHearts(state.hearts, now);
  const [msg, setMsg] = useState('');

  const open = (lessonId) => {
    if (hearts <= 0) {
      const min = Math.ceil((nextInMs ?? 0) / 60000);
      setMsg(`Sin energía. Se recarga 1 en ${min} min, o haz un repaso para recuperar 1.`);
      return;
    }
    navigate(`/leccion/${lessonId}`);
  };

  const started = Object.keys(state.completed).length > 0;

  return (
    <>
      <h1 class="sr-only">Ruta de aprendizaje</h1>
      <div class="hero">
        <Mascot mood={goalPct >= 100 ? 'cheer' : 'happy'} label="Nodo, la mascota de AprendeIA" />
        <div class="card">
          <strong>{started ? (goalPct >= 100 ? '¡Meta de hoy cumplida!' : '¡Sigamos!') : '¡Hola! Soy Nodo.'}</strong>
          <div class="muted" style="font-size:0.92rem">
            {started ? `Meta diaria: ${today} / ${state.dailyGoal} XP` : 'Aprende IA en 5 minutos al día. Empieza por la primera lección.'}
          </div>
          <div class="goalbar" role="progressbar" aria-label="Meta diaria" aria-valuemin="0" aria-valuemax={state.dailyGoal} aria-valuenow={Math.min(today, state.dailyGoal)} aria-valuetext={`${today} de ${state.dailyGoal} XP`}>
            <span style={{ width: `${goalPct}%` }} />
          </div>
        </div>
      </div>
      {current && (
        <button type="button" class="btn block" onClick={() => open(current)}>
          <Icon name="play" width="20" height="20" /> {started ? 'Continuar' : 'Empezar'}
        </button>
      )}
      <p role="alert" class="muted" style="text-align:center;min-height:1.5em;margin:8px 0 0">{msg}</p>

      {units.map((u) => {
        const ids = gradedIdsOfUnit(u.id);
        const m = masteryOf(state.cards, ids);
        const level = masteryLevel(m);
        return (
          <section class={`unit ${u.ready ? '' : 'locked'}`} style={{ '--hue': u.hue }} aria-labelledby={`h-${u.id}`}>
            <div class="unit-head">
              <h2 id={`h-${u.id}`}>Unidad {u.index + 1} · {u.title}</h2>
              <p>{u.subtitle}</p>
              {u.ready && (
                <div class="mastery">
                  <span>Dominio: {level.name}</span>
                  <div class="goalbar" aria-hidden="true"><span style={{ width: `${Math.round(m * 100)}%` }} /></div>
                </div>
              )}
            </div>
            {u.ready ? (
              <ol class="path">
                {u.lessons.map((l, i) => {
                  const done = !!state.completed[l.id];
                  const unlocked = isLessonUnlocked(l.id, state.completed);
                  const isCur = l.id === current;
                  const status = done ? 'completada' : unlocked ? 'disponible' : 'bloqueada';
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
                      <span class="node-label" aria-hidden="true">{l.title}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p class="soon muted">Próximamente</p>
            )}
          </section>
        );
      })}
    </>
  );
}
