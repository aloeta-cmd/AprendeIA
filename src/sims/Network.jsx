// Mini simulación: una red pequeña entrenando en vivo. Muestra pesos, gradientes
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
// (retropropagación), el mapa de decisión y la curva de pérdida.
import { useEffect, useRef, useState } from 'preact/hooks';
import { forward, gradients, initNet, loss, step } from '../lib/nn.js';
import { Slider } from './Slider.jsx';

const GRID = 16;

function freshState(ex, seed) {
  const params = initNet(ex.hidden, seed);
  return { params, epoch: 0, lr: ex.lr ?? 1, seed, history: [loss(params, ex.data)] };
}

export function NetworkSim({ ex, value, onChange, locked }) {
  const st = value ?? freshState(ex, ex.seed ?? 1);
  const [running, setRunning] = useState(false);
  const [showGrad, setShowGrad] = useState(true);
  const stRef = useRef(st);
  stRef.current = st;

  const train = (epochs) => {
    let { params, epoch, history } = stRef.current;
    for (let i = 0; i < epochs; i++) {
      params = step(params, ex.data, stRef.current.lr);
      epoch++;
      if (epoch % 2 === 0) history = [...history, loss(params, ex.data)].slice(-200);
    }
    const next = { ...stRef.current, params, epoch, history };
    stRef.current = next;
    onChange(next);
    return loss(params, ex.data);
  };

  useEffect(() => {
    if (!running || locked) return;
    let raf;
    const tick = () => {
      const l = train(ex.epochsPerFrame ?? 3);
      if (l <= ex.target * 0.5 || stRef.current.epoch >= (ex.maxEpochs ?? 3000)) setRunning(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, locked]);

  useEffect(() => () => setRunning(false), []);

  const p = st.params;
  const L = loss(p, ex.data);
  const g = gradients(p, ex.data);
  const H = ex.hidden;
  const fmt = (n, d = 3) => n.toLocaleString(lang, { maximumFractionDigits: d, minimumFractionDigits: d });

  // Geometría del diagrama de red
  const inY = [55, 125];
  const hidY = Array.from({ length: H }, (_, j) => 20 + ((j + 0.5) * 140) / H);
  const outY = 90;
  const X = [30, 115, 200];
  const edge = (x1, y1, x2, y2, w, gr, key) => {
    const width = Math.min(7, 0.8 + Math.abs(w) * 1.3);
    const glow = Math.min(1, Math.abs(gr) * 6);
    return (
      <g key={key}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={w >= 0 ? 'var(--violet)' : 'var(--amber-bright)'} stroke-width={width} opacity="0.85" />
        {showGrad && glow > 0.02 && (
          <line
            x1={x2}
            y1={y2}
            x2={x1}
            y2={y1}
            stroke="var(--bad)"
            stroke-width={width + 3}
            opacity={0.15 + glow * 0.6}
            stroke-dasharray="6 8"
            class={running ? 'flow' : ''}
          />
        )}
      </g>
    );
  };

  // Mapa de decisión
  const cells = [];
  for (let i = 0; i < GRID; i++)
    for (let j = 0; j < GRID; j++) {
      const x = (i + 0.5) / GRID;
      const y = (j + 0.5) / GRID;
      const pr = forward(p, [x * (ex.span ?? 1), y * (ex.span ?? 1)]).y;
      cells.push(
        <rect
          x={i * 10}
          y={(GRID - 1 - j) * 10}
          width="10.5"
          height="10.5"
          fill={pr >= 0.5 ? 'var(--violet)' : 'var(--amber-bright)'}
          opacity={0.15 + Math.abs(pr - 0.5) * 1.2}
        />,
      );
    }
  const span = ex.span ?? 1;

  const hist = st.history;
  const maxH = Math.max(0.8, ...hist);
  const lossPts = hist.map((v, i) => `${(i / Math.max(1, hist.length - 1)) * 300},${60 - (v / maxH) * 56}`).join(' ');

  return (
    <div class="sim">
      <div class="net-grid">
        <svg viewBox="0 0 230 180" class="figure" role="img" aria-label={`Red ${2}-${H}-1. Pérdida ${fmt(L)} tras ${st.epoch} épocas.`}>
          {inY.map((y1, i) => hidY.map((y2, j) => edge(X[0], y1, X[1], y2, p.W1[j][i], g.W1[j][i], `a${i}${j}`)))}
          {hidY.map((y1, j) => edge(X[1], y1, X[2], outY, p.W2[j], g.W2[j], `b${j}`))}
          {inY.map((y, i) => (
            <g>
              <circle cx={X[0]} cy={y} r="14" class="fvs" />
              <text x={X[0]} y={y + 4} text-anchor="middle" font-size="11">
                x{i ? '₂' : '₁'}
              </text>
            </g>
          ))}
          {hidY.map((y) => (
            <circle cx={X[1]} cy={y} r="11" class="fv" />
          ))}
          <circle cx={X[2]} cy={outY} r="14" class="fa" />
          <text x={X[2] + 20} y={outY + 4} font-size="11">
            ŷ
          </text>
        </svg>
        <svg viewBox={`0 0 ${GRID * 10} ${GRID * 10}`} class="figure" role="img" aria-label="Mapa de decisión de la red: violeta clase 1, ámbar clase 0">
          {cells}
          {ex.data.map((d) =>
            d.y === 1 ? (
              <circle cx={(d.x[0] / span) * GRID * 10} cy={(1 - d.x[1] / span) * GRID * 10} r="6" class="fv" stroke="#fff" stroke-width="2" />
            ) : (
              <rect
                x={(d.x[0] / span) * GRID * 10 - 5}
                y={(1 - d.x[1] / span) * GRID * 10 - 5}
                width="10"
                height="10"
                fill="var(--ink-soft)"
                stroke="#fff"
                stroke-width="2"
              />
            ),
          )}
        </svg>
      </div>
      <svg viewBox="0 0 300 64" class="figure lossplot" aria-hidden="true">
        <line x1="0" y1={60 - (ex.target / maxH) * 56} x2="300" y2={60 - (ex.target / maxH) * 56} class="sa" stroke-dasharray="4 4" stroke-width="1.5" />
        <polyline points={lossPts} class="sv" stroke-width="2.5" />
      </svg>
      <p class="hint">
        Grosor = tamaño del peso (violeta positivo, ámbar negativo). {showGrad ? 'Rojo discontinuo = gradiente que la retropropagación envía hacia atrás.' : ''}
      </p>
      <Slider
        label="tasa de aprendizaje"
        min={0.05}
        max={4}
        step={0.05}
        value={st.lr}
        disabled={locked}
        format={(v) => fmt(v, 2)}
        onInput={(lr) => onChange({ ...st, lr })}
      />
      <div class="row" style="flex-wrap:wrap">
        <button type="button" class="btn small" disabled={locked} onClick={() => setRunning(!running)} aria-pressed={running}>
          {running ? 'Pausa' : 'Entrenar'}
        </button>
        <button type="button" class="btn ghost small" disabled={locked || running} onClick={() => train(1)}>
          +1 época
        </button>
        <button
          type="button"
          class="btn ghost small"
          disabled={locked}
          onClick={() => {
            setRunning(false);
            onChange(freshState(ex, (st.seed ?? 1) + 1));
          }}
        >
          Reiniciar
        </button>
        <label class="hint" style="display:flex;gap:6px;align-items:center">
          <input
            type="checkbox"
            style="width:24px;height:24px;accent-color:var(--violet)"
            checked={showGrad}
            onChange={(e) => setShowGrad(e.currentTarget.checked)}
          />{' '}
          gradientes
        </label>
      </div>
      <Meter live={!running}>
        Época {st.epoch} · pérdida {fmt(L)} {L <= ex.target ? '✓' : `(objetivo ≤ ${fmt(ex.target, 2)})`}
      </Meter>
    </div>
  );
}
