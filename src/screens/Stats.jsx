// Estadísticas: XP de los últimos 14 días, calendario de racha y totales.
import { useState } from 'preact/hooks';
import { allLessons } from '../content/index.js';
import { currentStreak, dayKey } from '../lib/scoring.js';
import { Icon } from '../components/Icon.jsx';
import { fmtPct, lang, t } from '../i18n/index.js';

const DAY = 86400000;
const fmtDay = (ts) => new Date(ts).toLocaleDateString(lang, { weekday: 'short', day: 'numeric' });

function XpChart({ state, now }) {
  const days = Array.from({ length: 14 }, (_, i) => {
    const ts = now - (13 - i) * DAY;
    return { t: ts, xp: state.xpByDay[dayKey(ts)] ?? 0 };
  });
  const [hover, setHover] = useState(null);
  const max = Math.max(state.dailyGoal, ...days.map((d) => d.xp));
  const W = 320,
    H = 150,
    B = 22,
    L = 4,
    bw = (W - L) / 14;
  const y = (v) => H - B - (v / max) * (H - B - 18);
  const goalY = y(state.dailyGoal);
  return (
    <figure class="card chart" style="margin:0">
      <figcaption>
        <h2 style="margin:0 0 6px">{t('stats.xpPerDay')}</h2>
      </figcaption>
      <div style="position:relative">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('stats.chartLabel')}>
          <line x1={L} x2={W} y1={H - B} y2={H - B} stroke="var(--line)" stroke-width="1" />
          <line x1={L} x2={W} y1={goalY} y2={goalY} stroke="var(--ink-soft)" stroke-width="1" stroke-dasharray="3 4" />
          <text x={L + 2} y={goalY - 4} font-size="10" fill="var(--ink-soft)">
            {t('stats.goalLine', { goal: state.dailyGoal })}
          </text>
          {days.map((d, i) => {
            const x = L + i * bw + 1;
            const w = bw - 2; // 2px de separación entre barras
            const top = y(d.xp);
            const h = H - B - top;
            return (
              <g onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)}>
                <rect x={L + i * bw} y="0" width={bw} height={H - B} fill="transparent" />
                {d.xp > 0 && (
                  <path
                    d={`M${x} ${H - B} V${top + Math.min(4, h)} Q${x} ${top} ${x + Math.min(4, h)} ${top} H${x + w - Math.min(4, h)} Q${x + w} ${top} ${x + w} ${top + Math.min(4, h)} V${H - B} Z`}
                    fill="var(--violet)"
                    opacity={hover === null || hover === i ? 1 : 0.55}
                  />
                )}
                {(i % 2 === 1 || i === 13) && (
                  <text x={L + i * bw + bw / 2} y={H - 6} text-anchor="middle" font-size="9" fill="var(--ink-soft)">
                    {new Date(d.t).getDate()}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div class="tip" style={{ left: `${((L + hover * bw + bw / 2) / W) * 100}%` }} role="status">
            <b>{days[hover].xp} XP</b>
            <span>{fmtDay(days[hover].t)}</span>
          </div>
        )}
      </div>
      <table class="sr-only">
        <caption>{t('stats.xpPerDay')}</caption>
        <thead>
          <tr>
            <th>{t('stats.day')}</th>
            <th>XP</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr>
              <td>{fmtDay(d.t)}</td>
              <td>{d.xp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function StreakCalendar({ state, now }) {
  // 5 semanas que terminan en la semana actual (lunes a domingo).
  const today = new Date(now);
  const mondayOffset = (today.getDay() + 6) % 7;
  const start = now - (mondayOffset + 28) * DAY;
  const cells = Array.from({ length: 35 }, (_, i) => {
    const ts = start + i * DAY;
    return { t: ts, xp: ts > now ? null : (state.xpByDay[dayKey(ts)] ?? 0) };
  });
  const level = (xp) => (xp === null ? 'future' : xp === 0 ? 'l0' : xp < state.dailyGoal ? 'l1' : xp < state.dailyGoal * 2 ? 'l2' : 'l3');
  return (
    <section class="card" aria-labelledby="h-cal">
      <h2 id="h-cal" class="row">
        <Icon name="flame" width="22" height="22" style="color:var(--amber)" />{' '}
        {t('stats.streak', { n: currentStreak(state.streak, dayKey(now)), best: state.streak.best })}
      </h2>
      <div class="cal" role="group" aria-label={t('stats.calLabel')}>
        {t('stats.dowMon')
          .split('|')
          .map((d) => (
            <span class="cal-h" aria-hidden="true">
              {d}
            </span>
          ))}
        {cells.map((c) => (
          <span
            class={`cal-c ${level(c.xp)} ${dayKey(c.t) === dayKey(now) ? 'today' : ''}`}
            role="img"
            title={c.xp === null ? '' : `${fmtDay(c.t)}: ${c.xp} XP`}
            aria-label={c.xp === null ? t('stats.future') : `${fmtDay(c.t)}: ${c.xp} XP`}
          />
        ))}
      </div>
      <div class="cal-legend" aria-hidden="true">
        <span>{t('stats.none')}</span>
        <i class="cal-c l0" />
        <i class="cal-c l1" />
        <i class="cal-c l2" />
        <i class="cal-c l3" />
        <span>{t('stats.double')}</span>
      </div>
    </section>
  );
}

export function Stats({ state, now }) {
  const acc = state.stats.answered ? Math.round((state.stats.firstTryCorrect / state.stats.answered) * 100) : null;
  const tiles = [
    ['bolt', state.xp, t('stats.xpTotal')],
    ['map', `${Object.keys(state.completed).length}/${allLessons.length}`, t('stats.lessons')],
    ['check', state.stats.answered, t('stats.answers')],
    ['target', acc === null ? '—' : fmtPct(acc / 100), t('stats.firstTry')],
    ['flask', state.stats.simsSolved, t('stats.sims')],
    ['loop', state.stats.reviews, t('stats.reviews')],
  ];
  return (
    <div class="stack">
      <h1>{t('stats.title')}</h1>
      <div class="tiles">
        {tiles.map(([icon, v, label]) => (
          <div class="tile-stat">
            <Icon name={icon} />
            <b>{v}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <XpChart state={state} now={now} />
      <StreakCalendar state={state} now={now} />
    </div>
  );
}
