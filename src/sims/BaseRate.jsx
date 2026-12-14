// Mini simulación: 1000 personas se hacen una prueba. ¿Cuántos positivos son reales? (tasa base)
import { fmtNum, fmtPct, t } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { baseRateSolved, ppv, testOutcome } from '../lib/baserate.js';
import { Slider } from './Slider.jsx';

const COLS = 40;
const N = 1000;

export function BaseRateSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const p = { prevalence: ex.prevalence, sensitivity: ex.sensitivity, fpr: ex.fpr, ...st };
  const o = testOutcome(p, N);
  // Recuentos enteros para dibujar: enfermos primero (verdaderos positivos y falsos negativos), luego sanos.
  const sick = Math.round(o.sick);
  const tp = Math.round(o.tp);
  const fp = Math.round(o.fp);
  const kind = (i) => (i < tp ? 'tp' : i < sick ? 'fn' : i < sick + fp ? 'fp' : 'tn');
  const v = ppv(p);
  const solved = baseRateSolved(ex, st);
  const pct = (x) => fmtPct(x, x < 0.1 ? 1 : 0);
  const [lo, hi, inc] = ex.limits;
  return (
    <div class="sim">
      <p class="hint">
        {/* Solo los datos fijos: el que controla el deslizador ya se ve en él. */}
        {['prevalence', 'sensitivity', 'fpr']
          .filter((k) => k !== ex.control)
          .map((k) => t(`sim.baserate.fixed.${k}`, { v: pct(p[k]) }))
          .join(' · ')
          .replace(/^\p{Ll}/u, (c) => c.toUpperCase())}
      </p>
      <Slider
        label={t(`sim.baserate.${ex.control}`)}
        min={lo}
        max={hi}
        step={inc}
        value={st[ex.control]}
        disabled={locked}
        format={pct}
        onInput={(x) => onChange({ ...st, [ex.control]: Math.round(x * 1e6) / 1e6 })}
      />
      <svg class="br-grid" viewBox={`0 0 ${COLS * 8} ${(N / COLS) * 8}`} role="img" aria-label={t('sim.baserate.grid', { tp, fp, sick, n: fmtNum(N) })}>
        {Array.from({ length: N }, (_, i) => (
          <rect class={`br-${kind(i)}`} x={(i % COLS) * 8 + 1} y={Math.floor(i / COLS) * 8 + 1} width="6" height="6" rx="1.5" />
        ))}
      </svg>
      <p class="legend" aria-hidden="true">
        <span class="sw br-tp" /> {t('sim.baserate.tp')} <span class="sw br-fp" /> {t('sim.baserate.fp')} <span class="sw br-fn" /> {t('sim.baserate.fn')}
      </p>
      <Meter class={`meter ${solved ? 'ok' : ''}`}>{t('sim.baserate.result', { pos: tp + fp, tp, ppv: pct(v) })}</Meter>
      <p class="hint">{t('sim.baserate.goal', { min: pct(ex.ppvMin), max: pct(ex.ppvMax ?? 1) })}</p>
    </div>
  );
}
