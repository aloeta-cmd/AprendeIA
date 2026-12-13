// Mini simulación: mover la frontera de decisión de un clasificador lineal.
import { t } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { boundaryAccuracy, boundarySide } from '../lib/sims.js';
import { Slider } from './Slider.jsx';

const S = 260; // tamaño del lienzo
const PAD = 30;

export function BoundarySim({ ex, value, onChange, locked }) {
  const line = value ?? ex.initial;
  const acc = boundaryAccuracy(line, ex.points);
  const px = (x) => PAD + x * S;
  const py = (y) => PAD + (1 - y) * S;

  // Recta: puntos p con n·(p - c) = offset. Dirección d = (-sin, cos).
  const th = (line.angle * Math.PI) / 180;
  const n = [Math.cos(th), Math.sin(th)];
  const c = [0.5 + n[0] * line.offset, 0.5 + n[1] * line.offset];
  const d = [-n[1], n[0]];
  const a = [c[0] - d[0] * 2, c[1] - d[1] * 2];
  const b = [c[0] + d[0] * 2, c[1] + d[1] * 2];
  // Polígono del semiplano de clase 1 (para sombrearlo)
  const far = [n[0] * 3, n[1] * 3];
  const half = [a, b, [b[0] + far[0], b[1] + far[1]], [a[0] + far[0], a[1] + far[1]]].map(([x, y]) => `${px(x)},${py(y)}`).join(' ');

  return (
    <div class="sim">
      <svg
        viewBox={`0 0 ${S + PAD * 2} ${S + PAD * 2}`}
        class="figure"
        role="img"
        aria-label={t('sim.boundaryLabel', { n: ex.points.length, acc: Math.round(acc * 100) })}
      >
        <defs>
          <clipPath id="plot">
            <rect x={PAD} y={PAD} width={S} height={S} />
          </clipPath>
        </defs>
        <rect x={PAD} y={PAD} width={S} height={S} class="fs" />
        <polygon points={half} class="fas" clip-path="url(#plot)" opacity="0.9" />
        <line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} class="sa" stroke-width="3" clip-path="url(#plot)" />
        {ex.points.map((p) => {
          const ok = boundarySide(line, p) === p.label;
          return p.label === 1 ? (
            <circle cx={px(p.x)} cy={py(p.y)} r="8" class="fv" stroke={ok ? 'none' : 'var(--bad)'} stroke-width="3" />
          ) : (
            <rect x={px(p.x) - 7} y={py(p.y) - 7} width="14" height="14" rx="2" fill="var(--ink-soft)" stroke={ok ? 'none' : 'var(--bad)'} stroke-width="3" />
          );
        })}
        <text x={PAD + S / 2} y={S + PAD * 2 - 8} text-anchor="middle" font-size="12" class="m">
          {ex.xLabel} →
        </text>
        <text x="14" y={PAD + S / 2} text-anchor="middle" font-size="12" class="m" transform={`rotate(-90 14 ${PAD + S / 2})`}>
          {ex.yLabel} →
        </text>
      </svg>
      <p class="hint">{t('sim.boundaryLegend', { pos: ex.classNames[1], neg: ex.classNames[0] })}</p>
      <div>
        <Slider
          label={t('sim.rotate')}
          min={0}
          max={355}
          step={5}
          value={line.angle}
          disabled={locked}
          format={(v) => `${v}°`}
          onInput={(v) => onChange({ ...line, angle: v })}
        />
        <Slider
          label={t('sim.move')}
          min={-0.5}
          max={0.5}
          step={0.02}
          value={line.offset}
          disabled={locked}
          onInput={(v) => onChange({ ...line, offset: v })}
        />
      </div>
      <Meter>{t('sim.accuracy', { acc: Math.round(acc * 100), target: Math.round((ex.target ?? 1) * 100) })}</Meter>
    </div>
  );
}
