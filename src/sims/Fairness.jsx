// Mini simulación de equidad: un umbral de aprobación por grupo y sus tasas de acierto.
import { fmtPct, lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { fairnessReport } from '../lib/fairness.js';
import { Slider } from './Slider.jsx';

const W = 300;

function Strip({ people, t, name }) {
  const sx = (s) => 10 + s * (W - 20);
  return (
    <svg
      viewBox={`0 0 ${W} 54`}
      class="figure"
      role="img"
      aria-label={`${name}: umbral ${t.toLocaleString(lang)}. Puntos rellenos: personas que cumplen el requisito; huecos: que no lo cumplen.`}
    >
      <rect x={sx(t)} y="4" width={sx(1) - sx(t)} height="38" rx="6" class="fvs" opacity="0.7" />
      <line x1="10" y1="23" x2={W - 10} y2="23" class="si" stroke-width="1" />
      {people.map((p) => (
        <circle
          cx={sx(p.s)}
          cy={p.y ? 15 : 31}
          r="5.5"
          class={p.y ? 'fv' : ''}
          fill={p.y ? undefined : 'var(--surface)'}
          stroke="var(--ink-soft)"
          stroke-width={p.y ? 0 : 1.6}
        />
      ))}
      <line x1={sx(t)} y1="2" x2={sx(t)} y2="44" stroke="var(--accent-ink)" stroke-width="3" />
      <text x="10" y="52" font-size="9" class="m">
        puntuación 0
      </text>
      <text x={W - 10} y="52" font-size="9" text-anchor="end" class="m">
        1
      </text>
    </svg>
  );
}

export function FairnessSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const r = fairnessReport(ex.groups, st.thresholds);
  const pct = (v) => fmtPct(v);
  const set = (i, v) => onChange({ thresholds: st.thresholds.map((t, j) => (j === i ? v : t)) });
  return (
    <div class="sim">
      {ex.groups.map((g, i) => (
        <div class="fair-group">
          <p class="fair-head">
            <b>{g.name}</b> · aprobados {pct([r.a, r.b][i].rate)} · detecta {pct([r.a, r.b][i].tpr)} de quienes cumplen
          </p>
          <Strip people={g.people} t={st.thresholds[i]} name={g.name} />
          <Slider
            label={`umbral ${g.name.split(' ').pop()}`}
            min={0.05}
            max={0.95}
            step={0.05}
            value={st.thresholds[i]}
            disabled={locked}
            onInput={(v) => set(i, Math.round(v * 100) / 100)}
          />
        </div>
      ))}
      <p class="hint">● cumple el requisito · ○ no lo cumple · zona sombreada: aprobados.</p>
      <Meter>
        Diferencia de detección {pct(r.gap)} {r.gap <= ex.maxGap + 1e-9 ? '✓' : `(objetivo ≤ ${pct(ex.maxGap)})`} · exactitud total {pct(r.accuracy)}{' '}
        {r.accuracy >= ex.minAccuracy - 1e-9 ? '✓' : `(objetivo ≥ ${pct(ex.minAccuracy)})`}
      </Meter>
    </div>
  );
}
