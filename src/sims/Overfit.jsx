// Mini simulación: complejidad del modelo (grado del polinomio) y regularización frente al sobreajuste.
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { fitErrors, polyval } from '../lib/fit.js';
import { Slider } from './Slider.jsx';

const SUP = { '-': '⁻', ',': '˙', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (v) => [...v.toLocaleString(lang)].map((c) => SUP[c] ?? c).join('');

const W = 300;
const H = 200;
const P = 14;

export function OverfitSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const degree = st.degree ?? ex.degree;
  const lambda = st.lambda ?? 0;
  const { coef, train, val } = fitErrors(ex.train, ex.val, degree, lambda);
  const sx = (x) => P + x * (W - 2 * P);
  const sy = (y) => H - P - Math.max(-0.3, Math.min(1.3, y)) * (H - 2 * P) * 0.75 - 20;
  const curve = Array.from({ length: 121 }, (_, i) => `${sx(i / 120)},${sy(polyval(coef, i / 120))}`).join(' ');
  const f4 = (v) => v.toLocaleString(lang, { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const ok = val <= ex.target;
  const maxE = Math.max(0.03, train, val);
  const bar = (v) => `${Math.max(2, Math.min(100, (v / maxE) * 100))}%`;
  return (
    <div class="sim">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        class="figure"
        role="img"
        aria-label={`Polinomio de grado ${degree}. Error de entrenamiento ${f4(train)}, error de validación ${f4(val)}.`}
      >
        <defs>
          <clipPath id={`ov-${ex.id}`}>
            <rect x="0" y="0" width={W} height={H} />
          </clipPath>
        </defs>
        <rect x="0" y="0" width={W} height={H} class="fs" rx="12" />
        <polyline points={curve} class="sv" stroke-width="3" clip-path={`url(#ov-${ex.id})`} />
        {ex.train.map((p) => (
          <circle cx={sx(p.x)} cy={sy(p.y)} r="5.5" class="fv" stroke="var(--surface)" stroke-width="2" />
        ))}
        {ex.val.map((p) => (
          <rect x={sx(p.x) - 5} y={sy(p.y) - 5} width="10" height="10" rx="2" class="fa" stroke="var(--surface)" stroke-width="2" />
        ))}
      </svg>
      <p class="hint">● datos de entrenamiento (los ve el modelo) · ■ datos de validación (no los ve).</p>
      {ex.controls.includes('degree') && (
        <Slider label="grado" min={1} max={ex.maxDegree} step={1} value={degree} disabled={locked} onInput={(d) => onChange({ ...st, degree: d })} />
      )}
      {ex.controls.includes('lambda') && (
        <Slider
          label="regularización"
          min={-6}
          max={0}
          step={0.5}
          value={st.logLambda ?? -6}
          disabled={locked}
          format={(v) => (v <= -6 ? '≈ 0' : `10${sup(v)}`)}
          onInput={(l) => onChange({ ...st, logLambda: l, lambda: l <= -6 ? 0 : 10 ** l })}
        />
      )}
      <div class="bars">
        <div class="bar">
          <span>entrenam.</span>
          <div class="track">
            <div class="fill" style={{ width: bar(train) }} />
          </div>
          <output>{f4(train)}</output>
        </div>
        <div class="bar goal">
          <span>validación</span>
          <div class="track">
            <div class="fill" style={{ width: bar(val), background: ok ? 'var(--ok)' : undefined }} />
          </div>
          <output>{f4(val)}</output>
        </div>
      </div>
      <Meter>
        Error de validación {f4(val)} {ok ? '✓' : `(objetivo ≤ ${f4(ex.target)})`}
      </Meter>
    </div>
  );
}
