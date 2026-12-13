// Mini simulación: curvas de aprendizaje y parada temprana.
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { learningCurves } from '../lib/fit.js';
import { Slider } from './Slider.jsx';

const W = 300;
const H = 170;

export function CurvesSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const N = ex.maxEpoch;
  const pts = Array.from({ length: N + 1 }, (_, e) => learningCurves(ex.curves, e));
  const maxL = Math.max(...pts.map((p) => Math.max(p.train, p.val)));
  const sx = (e) => 24 + (e / N) * (W - 34);
  const sy = (v) => H - 22 - (v / maxL) * (H - 34);
  const line = (k) => pts.map((p, e) => `${sx(e)},${sy(p[k])}`).join(' ');
  const cur = pts[st.epoch];
  const f3 = (v) => v.toLocaleString(lang, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return (
    <div class="sim">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        class="figure"
        role="img"
        aria-label={`Curvas de pérdida. En la época ${st.epoch}: entrenamiento ${f3(cur.train)}, validación ${f3(cur.val)}.`}
      >
        <line x1="24" y1={H - 22} x2={W - 10} y2={H - 22} class="si" stroke-width="1" />
        <polyline points={line('train')} class="sv" stroke-width="2.5" />
        <polyline points={line('val')} class="sa" stroke-width="2.5" />
        <line x1={sx(st.epoch)} y1="8" x2={sx(st.epoch)} y2={H - 22} stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3" />
        <circle cx={sx(st.epoch)} cy={sy(cur.val)} r="5" class="fa" />
        <circle cx={sx(st.epoch)} cy={sy(cur.train)} r="5" class="fv" />
        <text x={W - 12} y={sy(pts[N].val) - 6} text-anchor="end" font-size="11">
          validación
        </text>
        <text x={W - 12} y={sy(pts[N].train) + 14} text-anchor="end" font-size="11">
          entrenamiento
        </text>
        <text x={W / 2} y={H - 5} text-anchor="middle" font-size="10" class="m">
          épocas →
        </text>
      </svg>
      <Slider label="parar en la época" min={0} max={N} step={1} value={st.epoch} disabled={locked} onInput={(e) => onChange({ epoch: e })} />
      <Meter>
        Época {st.epoch}: entrenamiento {f3(cur.train)} · validación {f3(cur.val)}
      </Meter>
    </div>
  );
}
