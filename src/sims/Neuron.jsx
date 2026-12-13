// Mini simulación: ajustar los pesos y el sesgo de una neurona con activación escalón.
import { lang, t } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { neuronOutput } from '../lib/sims.js';
import { Slider } from './Slider.jsx';

export function NeuronSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const { w, b, step } = ex.range;
  const set = (patch) => onChange({ ...st, ...patch });
  const rows = ex.rows.map((r) => ({ ...r, out: neuronOutput(st.weights, st.bias, r.x) }));
  const ok = rows.filter((r) => r.out.y === r.y).length;
  const fmt = (n) => n.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div class="sim">
      <svg viewBox="0 0 320 130" aria-hidden="true" class="figure">
        {[0, 1].map((i) => {
          const wv = st.weights[i];
          const width = 1 + Math.abs(wv) * 2.5;
          return (
            <g>
              <circle cx="34" cy={34 + i * 62} r="18" class="fvs" />
              <text x="34" y={39 + i * 62} text-anchor="middle" font-size="13">
                {ex.inputs[i]}
              </text>
              <line x1="52" y1={34 + i * 62} x2="146" y2="65" stroke-width={width} class={wv >= 0 ? 'sv' : 'sa'} stroke-dasharray={wv === 0 ? '3 4' : ''} />
              <text x="98" y={i ? 104 : 36} text-anchor="middle" font-size="11" class="m">
                w={fmt(wv)}
              </text>
            </g>
          );
        })}
        <circle cx="172" cy="65" r="26" class="fv" />
        <text x="172" y="71" text-anchor="middle" font-size="18" class="w">
          Σ
        </text>
        <text x="172" y="112" text-anchor="middle" font-size="11" class="m">
          b={fmt(st.bias)}
        </text>
        <line x1="198" y1="65" x2="250" y2="65" class="sa" stroke-width="2.5" />
        <text x="276" y="70" text-anchor="middle" font-size="12">
          {t('sim.output')}
        </text>
      </svg>
      <div>
        <Slider label="w₁" min={w[0]} max={w[1]} step={step} value={st.weights[0]} disabled={locked} onInput={(v) => set({ weights: [v, st.weights[1]] })} />
        <Slider label="w₂" min={w[0]} max={w[1]} step={step} value={st.weights[1]} disabled={locked} onInput={(v) => set({ weights: [st.weights[0], v] })} />
        <Slider label={t('sim.bias')} min={b[0]} max={b[1]} step={step} value={st.bias} disabled={locked} onInput={(v) => set({ bias: v })} />
      </div>
      <table class="truth">
        <caption class="sr-only">{t('sim.truthTable')}</caption>
        <thead>
          <tr>
            <th>{ex.inputs[0]}</th>
            <th>{ex.inputs[1]}</th>
            <th>{t('sim.sum')}</th>
            <th>{t('sim.output')}</th>
            <th>{t('sim.target')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr>
              <td>{r.x[0]}</td>
              <td>{r.x[1]}</td>
              <td>{fmt(r.out.z)}</td>
              <td class={r.out.y === r.y ? 'ok' : 'no'}>
                {r.out.y} {r.out.y === r.y ? '✓' : '✗'}
              </td>
              <td>{r.y}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Meter>{t('sim.rowsOk', { ok, n: rows.length })}</Meter>
    </div>
  );
}
