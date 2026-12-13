// Mini simulación: descenso del gradiente en 1D. El tamaño de paso es la tasa de aprendizaje.
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { gdStep, parabola, parabolaGrad } from '../lib/nn.js';
import { Slider } from './Slider.jsx';

const W = 300;
const H = 200;

export function GradientSim({ ex, value, onChange, locked }) {
  const st = value ?? { ...ex.initial, steps: 0, trail: [ex.initial.w] };
  const { f, domain } = ex;
  const [w0, w1] = domain;
  const maxL = parabola(f, w0) > parabola(f, w1) ? parabola(f, w0) : parabola(f, w1);
  const sx = (w) => 20 + ((w - w0) / (w1 - w0)) * (W - 40);
  const sy = (l) => H - 24 - (Math.min(l, maxL * 1.15) / (maxL * 1.15)) * (H - 40);
  const curve = Array.from({ length: 81 }, (_, i) => {
    const w = w0 + ((w1 - w0) * i) / 80;
    return `${sx(w)},${sy(parabola(f, w))}`;
  }).join(' ');
  const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString(lang, { maximumFractionDigits: d }) : '∞');
  const out = st.w < w0 || st.w > w1 || !Number.isFinite(st.w);
  const doStep = () => {
    const w = gdStep(f, st.w, st.lr);
    onChange({ ...st, w, steps: st.steps + 1, trail: [...st.trail, w].slice(-30) });
  };
  const reset = () => onChange({ ...st, w: ex.initial.w, steps: 0, trail: [ex.initial.w] });
  const clampW = (w) => Math.max(w0, Math.min(w1, w));
  const noSteps = ex.maxSteps && st.steps >= ex.maxSteps && Math.abs(st.w - f.opt) > ex.tol;

  return (
    <div class="sim">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        class="figure"
        role="img"
        aria-label={`Curva de pérdida. Peso actual ${fmt(st.w)}, pérdida ${fmt(parabola(f, st.w))}, ${st.steps} pasos.`}
      >
        <line x1="20" y1={H - 24} x2={W - 20} y2={H - 24} class="si" stroke-width="1.5" />
        <polyline points={curve} class="sv" stroke-width="3" />
        <line x1={sx(f.opt)} y1={H - 20} x2={sx(f.opt)} y2={H - 28} class="sa" stroke-width="2" />
        {st.trail.slice(1).map((w, i) => {
          const a = clampW(st.trail[i]);
          const b = clampW(w);
          return (
            <path
              d={`M${sx(a)} ${sy(parabola(f, a))} L${sx(b)} ${sy(parabola(f, b))}`}
              class="sa"
              stroke-width="1.5"
              stroke-dasharray="4 3"
              opacity={0.3 + (0.7 * (i + 1)) / st.trail.length}
            />
          );
        })}
        {!out && <circle cx={sx(st.w)} cy={sy(parabola(f, st.w))} r="8" class="fa" stroke="var(--ink)" stroke-width="1.5" />}
        <text x={W / 2} y={H - 6} text-anchor="middle" font-size="11" class="m">
          peso w →
        </text>
        <text x="26" y="16" font-size="11" class="m">
          pérdida
        </text>
        {out && (
          <text x={W / 2} y="40" text-anchor="middle" font-size="13" fill="var(--bad)">
            ¡Se salió! El paso es demasiado grande.
          </text>
        )}
      </svg>
      <Slider
        label="tasa de aprendizaje"
        min={ex.range[0]}
        max={ex.range[1]}
        step={ex.range[2]}
        value={st.lr}
        disabled={locked}
        format={(v) => fmt(v, 1)}
        onInput={(lr) => onChange({ ...st, lr })}
      />
      <div class="row">
        <button type="button" class="btn small" disabled={locked || out || noSteps} onClick={doStep}>
          Dar un paso
        </button>
        <button type="button" class="btn ghost small" disabled={locked} onClick={reset}>
          Reiniciar
        </button>
      </div>
      <Meter>
        {noSteps && <>Sin pasos: pulsa «Reiniciar» y cambia la tasa. </>}
        Paso {st.steps}
        {ex.maxSteps ? ` de ${ex.maxSteps}` : ''} · w = {fmt(st.w)} · gradiente = {fmt(parabolaGrad(f, st.w))} · pérdida = {fmt(parabola(f, st.w))}
      </Meter>
    </div>
  );
}
