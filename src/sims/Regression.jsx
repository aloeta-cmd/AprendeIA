// Mini simulación: ajustar una recta a los puntos viendo el error cuadrático medio en vivo.
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { mse } from '../lib/sims.js';
import { Slider } from './Slider.jsx';

const W = 300;
const H = 230;
const PAD = 34;

export function RegressionSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const err = mse(st.m, st.b, ex.points);
  const sx = (x) => PAD + (x / ex.xMax) * (W - PAD - 10);
  const sy = (y) => H - PAD - (y / ex.yMax) * (H - PAD - 10);
  const f = (x) => st.m * x + st.b;
  const fmt = (n, d = 2) => n.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const ok = err <= ex.target;
  // barra de error: escala logarítmica suave para que se note la mejora
  const barPct = Math.max(2, Math.min(100, (Math.log10(1 + err) / Math.log10(1 + (ex.worst ?? 10))) * 100));

  return (
    <div class="sim">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        class="figure"
        role="img"
        aria-label={`Recta y = ${fmt(st.m)}·x + ${fmt(st.b)} sobre ${ex.points.length} puntos. Error cuadrático medio ${fmt(err)}.`}
      >
        <defs>
          <clipPath id="reg-plot">
            <rect x={PAD} y="10" width={W - PAD - 10} height={H - PAD - 10} />
          </clipPath>
        </defs>
        <rect x={PAD} y="10" width={W - PAD - 10} height={H - PAD - 10} class="fs" />
        <g clip-path="url(#reg-plot)">
          {ex.points.map((p) => {
            const r = f(p.x) - p.y;
            const side = Math.abs(sy(p.y) - sy(f(p.x)));
            return (
              <g>
                <rect x={sx(p.x)} y={Math.min(sy(p.y), sy(f(p.x)))} width={Math.min(side, 60)} height={side} class="fas" opacity="0.55" />
                <line x1={sx(p.x)} y1={sy(p.y)} x2={sx(p.x)} y2={sy(f(p.x))} stroke={Math.abs(r) > 1 ? 'var(--bad)' : 'var(--amber)'} stroke-width="2" />
              </g>
            );
          })}
          <line x1={sx(0)} y1={sy(f(0))} x2={sx(ex.xMax)} y2={sy(f(ex.xMax))} class="sv" stroke-width="3" />
          {ex.points.map((p) => (
            <circle cx={sx(p.x)} cy={sy(p.y)} r="5" class="fv" />
          ))}
        </g>
        <text x={PAD + (W - PAD) / 2} y={H - 8} text-anchor="middle" font-size="11" class="m">
          {ex.xLabel} →
        </text>
        <text x="12" y={(H - PAD) / 2} text-anchor="middle" font-size="11" class="m" transform={`rotate(-90 12 ${(H - PAD) / 2})`}>
          {ex.yLabel} →
        </text>
      </svg>
      <p class="hint">Cada cuadrado ámbar es un error al cuadrado: el ECM es su área media. Hazlos lo más pequeños posible.</p>
      <div>
        <Slider
          label="pendiente"
          min={ex.range.m[0]}
          max={ex.range.m[1]}
          step={ex.range.m[2]}
          value={st.m}
          disabled={locked}
          format={(v) => fmt(v)}
          onInput={(m) => onChange({ ...st, m })}
        />
        <Slider
          label="corte"
          min={ex.range.b[0]}
          max={ex.range.b[1]}
          step={ex.range.b[2]}
          value={st.b}
          disabled={locked}
          format={(v) => fmt(v, 1)}
          onInput={(b) => onChange({ ...st, b })}
        />
      </div>
      <div class="bar goal" aria-hidden="true">
        <span>ECM</span>
        <div class="track">
          <div class="fill" style={{ width: `${barPct}%`, background: ok ? 'var(--ok)' : 'var(--amber-bright)' }} />
        </div>
        <output>{fmt(err)}</output>
      </div>
      <Meter>
        y = {fmt(st.m)}·x + {fmt(st.b, 1)} · ECM {fmt(err)} {ok ? '✓' : `(objetivo ≤ ${fmt(ex.target)})`}
      </Meter>
    </div>
  );
}
