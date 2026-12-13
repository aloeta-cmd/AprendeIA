// Perfil: nivel, racha, meta diaria, dominio por unidad, logros, ajustes y versión.
import { gradedIdsOfUnit, units } from '../content/index.js';
import { ACHIEVEMENTS } from '../lib/achievements.js';
import { currentStreak, DAILY_GOALS, dayKey, playerLevel } from '../lib/scoring.js';
import { masteryLevel, masteryOf } from '../lib/srs.js';
import { resetProgress, setState } from '../lib/store.js';
import { Icon } from '../components/Icon.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { play } from '../lib/sound.js';

const V = __APP_VERSION__;
const DOW = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export function Profile({ state, now }) {
  const lvl = playerLevel(state.xp);
  const streak = currentStreak(state.streak, dayKey(now));
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = now - (6 - i) * 86400000;
    return { label: DOW[new Date(t).getDay()], on: (state.xpByDay[dayKey(t)] ?? 0) > 0 };
  });

  return (
    <div class="stack">
      <h1 class="sr-only">Perfil</h1>
      <div class="hero">
        <Mascot mood="happy" />
        <div class="card">
          <strong>Nivel {lvl.level}</strong>
          <div class="muted" style="font-size:0.9rem">{state.xp} XP en total · {lvl.need - lvl.into} XP para el nivel {lvl.level + 1}</div>
          <div class="goalbar" aria-hidden="true"><span style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></div>
        </div>
      </div>

      <section class="card" aria-labelledby="h-streak">
        <h2 id="h-streak" class="row"><Icon name="flame" width="24" height="24" style="color:var(--amber)" /> Racha: {streak} {streak === 1 ? 'día' : 'días'}</h2>
        <p class="muted" style="margin-top:0">Mejor racha: {state.streak.best}. Completa al menos una lección o repaso al día.</p>
        <div class="week" role="group" aria-label="Actividad de los últimos 7 días">
          {week.map((d) => (
            <div><i class={d.on ? 'on' : ''} />{d.label}<span class="sr-only">{d.on ? ' activo' : ' sin actividad'}</span></div>
          ))}
        </div>
      </section>

      <section class="card" aria-labelledby="h-goal">
        <h2 id="h-goal">Meta diaria</h2>
        <div class="goal-pick" role="radiogroup" aria-labelledby="h-goal">
          {DAILY_GOALS.map((g) => (
            <button type="button" role="radio" aria-checked={state.dailyGoal === g.xp} class="option" onClick={() => setState((s) => ({ ...s, dailyGoal: g.xp }))}>
              <span><b>{g.name}</b><br /><span class="muted">{g.xp} XP/día</span></span>
            </button>
          ))}
        </div>
      </section>

      <section class="card" aria-labelledby="h-mastery">
        <h2 id="h-mastery">Dominio por tema</h2>
        {units.filter((u) => u.ready).map((u) => {
          const m = masteryOf(state.cards, gradedIdsOfUnit(u.id));
          return (
            <div style="margin:8px 0">
              <div class="row" style="justify-content:space-between"><span>{u.title}</span><b>{masteryLevel(m).name}</b></div>
              <div class="goalbar" role="progressbar" aria-label={`Dominio de ${u.title}`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(m * 100)}>
                <span style={{ width: `${Math.round(m * 100)}%` }} />
              </div>
            </div>
          );
        })}
        <p class="muted" style="font-size:0.88rem">El dominio sube al acertar en repasos espaciados a lo largo de los días.</p>
      </section>

      <section aria-labelledby="h-ach">
        <h2 id="h-ach">Logros</h2>
        <div class="grid-ach">
          {ACHIEVEMENTS.map((a) => {
            const got = !!state.achievements[a.id];
            return (
              <div class={`ach ${got ? '' : 'locked'}`}>
                <Icon name={a.icon} />
                <h3>{a.title}</h3>
                <p>{a.desc}</p>
                <span class="sr-only">{got ? 'Conseguido' : 'Pendiente'}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section class="card">
        <h2>Ajustes</h2>
        <label class="switch">
          <span><Icon name={state.settings.sound ? 'sound' : 'mute'} width="20" height="20" style="vertical-align:-4px" /> Sonidos suaves</span>
          <input type="checkbox" checked={!!state.settings.sound} onChange={(e) => { const on = e.currentTarget.checked; setState((s) => ({ ...s, settings: { ...s.settings, sound: on } })); play('correct', on); }} />
        </label>
        <p class="muted">Tu progreso se guarda solo en este dispositivo.</p>
        <button
          type="button"
          class="btn ghost block"
          onClick={() => confirm('¿Borrar todo tu progreso? No se puede deshacer.') && resetProgress()}
        >
          Borrar progreso
        </button>
      </section>

      <p class="version">AprendeIA {V.version} · {V.commit} · {V.date}</p>
    </div>
  );
}
