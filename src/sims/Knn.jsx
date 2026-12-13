// Mini simulación: clasificar un punto nuevo con k vecinos más cercanos.
import { Meter } from '../components/Meter.jsx';
import { knnPredict, nearest } from '../lib/sims.js';

const S = 260;
const PAD = 20;

export function KnnSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const near = nearest(ex.points, ex.query, st.k);
  const pred = knnPredict(ex.points, ex.query, st.k);
  const px = (x) => PAD + x * S;
  const py = (y) => PAD + (1 - y) * S;
  const radius = near.length ? near[near.length - 1].d * S : 0;
  const count = (l) => near.filter((p) => p.label === l).length;
  const shape = (p, cls) =>
    p.label === 1 ? (
      <circle cx={px(p.x)} cy={py(p.y)} r="7" class={cls ?? 'fv'} />
    ) : (
      <rect x={px(p.x) - 6} y={py(p.y) - 6} width="12" height="12" rx="2" fill="var(--ink-soft)" />
    );

  return (
    <div class="sim">
      <svg
        viewBox={`0 0 ${S + PAD * 2} ${S + PAD * 2}`}
        class="figure"
        role="img"
        aria-label={`Punto nuevo y sus ${st.k} vecinos más cercanos: ${count(1)} de clase ${ex.classNames[1]} y ${count(0)} de clase ${ex.classNames[0]}. Predicción: ${ex.classNames[pred]}.`}
      >
        <rect x={PAD} y={PAD} width={S} height={S} class="fs" />
        <circle cx={px(ex.query.x)} cy={py(ex.query.y)} r={radius + 9} class="fas" opacity="0.6" />
        {near.map((p) => (
          <line x1={px(ex.query.x)} y1={py(ex.query.y)} x2={px(p.x)} y2={py(p.y)} class="sa" stroke-width="2" />
        ))}
        {ex.points.map((p) => shape(p))}
        <path
          d={`M${px(ex.query.x)} ${py(ex.query.y) - 12} l3.5 7.5 8 1 -6 5.5 1.5 8 -7-4 -7 4 1.5-8 -6-5.5 8-1z`}
          fill={pred === 1 ? 'var(--violet)' : 'var(--ink-soft)'}
          stroke="var(--amber-bright)"
          stroke-width="2.5"
        />
      </svg>
      <p class="hint">
        ★ = dato nuevo. ● {ex.classNames[1]} · ■ {ex.classNames[0]}. La estrella toma el color de la clase que predice.
      </p>
      <div class="seg" role="radiogroup" aria-label="Número de vecinos k">
        {ex.ks.map((k) => (
          <button type="button" role="radio" aria-checked={st.k === k} disabled={locked} onClick={() => onChange({ k })}>
            k = {k}
          </button>
        ))}
      </div>
      <Meter>
        Vecinos: {count(1)} {ex.classNames[1]} · {count(0)} {ex.classNames[0]} → predicción: <b>{ex.classNames[pred]}</b>
      </Meter>
    </div>
  );
}
