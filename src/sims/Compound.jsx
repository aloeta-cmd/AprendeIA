// Mini simulación: aportes mensuales + interés compuesto. Barras por año: lo aportado y lo ganado en intereses.
import { fmtNum, fmtPct, t } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { compoundChecks, compoundYears } from '../lib/compound.js';
import { Slider } from './Slider.jsx';

const W = 300;
const H = 140;

export function CompoundSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const rate = st.rate ?? ex.rate;
  const ys = compoundYears(ex, st);
  const last = ys[ys.length - 1];
  const ok = compoundChecks(ex, st);
  const money = (v) => `${fmtNum(Math.round(v))} $`;
  const top = Math.max(ex.target, last.value) * 1.08;
  const bw = W / ys.length;
  const y = (v) => H - (v / top) * H;
  const Check = ({ pass, children }) => (
    <li class={pass ? 'ok' : 'bad'}>
      <span aria-hidden="true">{pass ? '✓' : '✗'}</span> {children}
      <span class="sr-only">{pass ? t('sim.meets') : t('sim.fails')}</span>
    </li>
  );
  return (
    <div class="sim">
      <p class="hint">{t('sim.compound.rate', { rate: fmtPct(rate, 1), start: money(ex.start ?? 0) })}</p>
      {ex.controls.includes('monthly') && (
        <Slider
          label={t('sim.compound.monthly')}
          min={ex.limits.monthly[0]}
          max={ex.limits.monthly[1]}
          step={ex.limits.monthly[2]}
          value={st.monthly}
          disabled={locked}
          format={money}
          onInput={(m) => onChange({ ...st, monthly: m })}
        />
      )}
      {ex.controls.includes('years') && (
        <Slider
          label={t('sim.compound.years')}
          min={ex.limits.years[0]}
          max={ex.limits.years[1]}
          step={1}
          value={st.years}
          disabled={locked}
          onInput={(v) => onChange({ ...st, years: v })}
        />
      )}
      <svg class="compound-chart" viewBox={`0 0 ${W} ${H + 4}`} role="img" aria-label={t('sim.compound.chart', { years: st.years, total: money(last.value) })}>
        {ys.slice(1).map((d, i) => {
          const x = (i + 1) * bw;
          return (
            <g>
              <rect class="cc-in" x={x + 1} width={Math.max(1, bw - 2)} y={y(d.contributed)} height={H - y(d.contributed)} rx="2" />
              <rect class="cc-gain" x={x + 1} width={Math.max(1, bw - 2)} y={y(d.value)} height={Math.max(0, y(d.contributed) - y(d.value))} rx="2" />
            </g>
          );
        })}
        <line class="cc-target" x1="0" x2={W} y1={y(ex.target)} y2={y(ex.target)} />
        <text class="cc-label" x="4" y={y(ex.target) < 14 ? y(ex.target) + 12 : y(ex.target) - 4}>
          {t('sim.compound.goal', { target: money(ex.target) })}
        </text>
      </svg>
      <p class="legend" aria-hidden="true">
        <span class="sw cc-in" /> {t('sim.compound.contributed')} <span class="sw cc-gain" /> {t('sim.compound.interest')}
      </p>
      <div class="api-sum three">
        <div>
          <span>{t('sim.compound.contributed')}</span>
          <b>{money(last.contributed)}</b>
        </div>
        <div>
          <span>{t('sim.compound.interest')}</span>
          <b>{money(last.value - last.contributed)}</b>
        </div>
        <div>
          <span>{t('sim.compound.total')}</span>
          <b>{money(last.value)}</b>
        </div>
      </div>
      <Meter as="ul" class="checks">
        <Check pass={ok.target}>{t('sim.compound.reach', { target: money(ex.target) })}</Check>
        {ex.maxMonthly != null && <Check pass={ok.monthly}>{t('sim.compound.maxMonthly', { max: money(ex.maxMonthly) })}</Check>}
        {ex.maxYears != null && <Check pass={ok.years}>{t('sim.compound.maxYears', { n: ex.maxYears })}</Check>}
      </Meter>
    </div>
  );
}
