// Ejercicios con gráfico de velas. Cada respuesta lleva `solution`: el texto para la hoja de corrección.
import { Slider } from '../sims/Slider.jsx';
import { Meter } from '../components/Meter.jsx';
import { Chart } from './Chart.jsx';
import { buildChart } from './market.js';
import { evaluate } from './solve.js';
import { readNumber } from './number.js';
import { g, num, short } from './text.js';
import './trading.css';

/** Gráfico ilustrativo de una explicación o de una pregunta normal. */
export const Figure = ({ chart }) => (
  <div class="tc-wrap">
    <Chart chart={chart} />
  </div>
);

const Cell = ({ k, children }) => (
  <span>
    <small>{k}</small> <b>{children}</b>
  </span>
);

/** «Vela 4 · Velas 9–12»: las respuestas válidas, agrupando las seguidas. */
function candleList(xs) {
  const groups = [];
  for (const i of xs) {
    const last = groups.at(-1);
    if (last && last[1] === i - 1) last[1] = i;
    else groups.push([i, i]);
  }
  return groups.map(([a, b]) => (a === b ? g('one', { i: a + 1 }) : g('range', { a: a + 1, b: b + 1 }))).join(' · ');
}

/** «Toca la vela»: elegir una vela del gráfico, con el dedo o con los botones. */
function Candle({ ex, value, onChange, locked }) {
  const { candles: ks } = buildChart(ex.chart);
  const dec = ex.chart.dec ?? 2;
  const i = value?.i;
  const pick = (j) => !locked && onChange({ i: j, solution: candleList(ex.answer) });
  const hits = i === undefined ? {} : { [i]: 'sel' };
  if (locked) {
    if (i !== undefined) hits[i] = 'bad';
    for (const a of ex.answer) hits[a] = 'ok';
  }
  const k = ks[i];
  return (
    <div class="tc-wrap">
      <Chart chart={ex.chart} onPick={locked ? undefined : (_, j) => pick(j)} hits={hits} />
      <div class="tc-ctl">
        <button type="button" aria-label={g('prev')} disabled={locked || i === 0} onClick={() => pick(i === undefined ? ks.length - 1 : i - 1)}>
          ‹
        </button>
        <div role="status">
          {k ? (
            <>
              <strong>{g('candle', { i: i + 1, n: ks.length })}</strong>
              <div class="tc-cells four">
                {['o', 'h', 'l', 'c'].map((f) => (
                  <Cell k={g(f)}>{num(k[f], dec)}</Cell>
                ))}
              </div>
            </>
          ) : (
            g('tapCandle')
          )}
        </div>
        <button type="button" aria-label={g('next')} disabled={locked || i === ks.length - 1} onClick={() => pick(i === undefined ? 0 : i + 1)}>
          ›
        </button>
      </div>
    </div>
  );
}

/** «Pon la línea»: soporte, resistencia, stop u objetivo. Con `trade` enseña lo que arriesgas. */
function Level({ ex, value, onChange, locked, result }) {
  const dec = ex.chart.dec ?? 2;
  const { candles: ks } = buildChart(ex.chart);
  const { trade, zone } = ex;
  const p = value?.p;
  const hi = Math.max(...ks.map((k) => k.h));
  const lo = Math.min(...ks.map((k) => k.l));
  const step = Number(((hi - lo) / 60).toPrecision(1));
  const round = (v) => Number((Math.round(v / step) * step).toFixed(dec));
  const set = (v) => !locked && onChange({ p: round(v), solution: g('between', { a: num(zone[0], dec), b: num(zone[1], dec) }) });
  const start = p ?? trade?.entry ?? (hi + lo) / 2;
  const isStop = !!trade && !trade.stop;
  const lines = [];
  if (trade) lines.push({ p: trade.entry, kind: 'entry', label: g('entry') });
  if (trade?.target) lines.push({ p: trade.target, kind: 'target', label: g('target') });
  if (trade?.stop) lines.push({ p: trade.stop, kind: 'stop', label: g('stop') });
  if (p !== undefined) lines.push({ p, kind: locked ? (result ? 'ok' : 'bad') : 'mine' });
  const risk = trade && p !== undefined ? Math.abs(trade.entry - (isStop ? p : trade.stop)) : 0;
  const reward = trade && p !== undefined ? Math.abs((isStop ? trade.target : p) - trade.entry) : 0;
  return (
    <div class="tc-wrap">
      <Chart
        chart={ex.chart}
        onPick={locked ? undefined : set}
        lines={lines}
        handle={!locked && p !== undefined ? { p, onDrag: set } : undefined}
        zone={locked ? zone : undefined}
        include={zone}
      />
      <div class="tc-ctl">
        <button type="button" aria-label={g('lower')} disabled={locked} onClick={() => set(start - step)}>
          −
        </button>
        <div role="status">
          {p === undefined ? (
            g('tapLevel')
          ) : (
            <>
              <strong>{g('line', { p: num(p, dec) })}</strong>
              {trade && (
                <div class="tc-cells">
                  <Cell k={g('riskPer')}>{num(risk, dec)}</Cell>
                  <Cell k={g('distance')}>{short((100 * Math.abs(p - trade.entry)) / trade.entry, 1)} %</Cell>
                  {(trade.target || trade.stop) && <Cell k={g('rr')}>{risk ? short(reward / risk, 1) : '–'}</Cell>}
                </div>
              )}
            </>
          )}
        </div>
        <button type="button" aria-label={g('raise')} disabled={locked} onClick={() => set(start + step)}>
          +
        </button>
      </div>
    </div>
  );
}

/** «Calcula»: una cuenta con los datos a la vista. */
function Calc({ ex, value, onChange, locked, result }) {
  const text = value?.text ?? '';
  const bad = text !== '' && !readNumber(text).length;
  return (
    <div class="tc-wrap">
      {ex.chart && <Chart chart={ex.chart} />}
      {ex.data && (
        <dl class="tc-data">
          {ex.data.map(([k, v]) => (
            <div>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <label class={`tc-input ${locked ? (result ? 'ok' : 'bad') : ''}`}>
        <span>{g('answer')}</span>
        <input
          type="text"
          inputMode="decimal"
          autocomplete="off"
          value={text}
          disabled={locked}
          aria-invalid={bad}
          onInput={(e) => {
            const raw = e.currentTarget.value;
            onChange({ text: raw, values: readNumber(raw), solution: `${short(ex.answer, 4)}${ex.unit ? ` ${ex.unit}` : ''}` });
          }}
        />
        {ex.unit && <b>{ex.unit}</b>}
      </label>
      <p class="tc-err" role="status">
        {bad ? g('bad') : ''}
      </p>
    </div>
  );
}

const Check = ({ pass, children }) => (
  <li class={pass ? 'ok' : 'bad'}>
    <span aria-hidden="true">{pass ? '✓' : '✗'}</span> {children}
    <span class="sr-only">{g(pass ? 'meets' : 'fails')}</span>
  </li>
);

/** Simulaciones de un solo control: `x` es el valor elegido y la respuesta dice si cumple (`ok`). */
function Sim({ ex, value, onChange, locked }) {
  const x = value?.x ?? ex.initial;
  const r = evaluate(ex, x);
  const [lo, hi, step] = ex.range;
  const set = (v) => {
    const e = evaluate(ex, v);
    onChange({ x: v, ok: e.safe && e.enough });
  };
  const pct = (v, d = 0) => `${short(v * 100, d)} %`;
  const format = { losses: (v) => `${short(v, 1)} %`, leverage: (v) => `${v}×`, smooth: (v) => String(v) }[ex.sim];
  let body;
  let cells;
  let checks;
  if (ex.sim === 'losses') {
    const bars = Array.from({ length: ex.streak + 1 }, (_, i) => (1 - x / 100) ** i);
    const bw = 300 / bars.length;
    body = (
      <svg class="tc-bars" viewBox="0 0 300 120" role="img" aria-label={g('losses.chart', { n: ex.streak, v: pct(r.left) })}>
        {bars.map((v, i) => (
          <rect x={i * bw + 2} width={bw - 4} y={118 - v * 110} height={v * 110} rx="3" class={i ? '' : 'first'} />
        ))}
        <line x1="0" x2="300" y1={118 - (1 - ex.maxDrawdown) * 110} y2={118 - (1 - ex.maxDrawdown) * 110} />
      </svg>
    );
    cells = [
      [g('losses.left'), pct(r.left, 1)],
      [g('losses.lost'), `−${pct(1 - r.left, 1)}`],
      [g('losses.recover'), `+${pct(1 / r.left - 1, 1)}`],
    ];
    checks = [g('losses.safe', { v: pct(ex.maxDrawdown) }), g('losses.enough', { v: `${short(ex.min, 1)} %` })];
  } else if (ex.sim === 'leverage') {
    const lines = [
      { p: ex.entry, kind: 'entry', label: g('entry') },
      { p: r.price, kind: 'stop', label: g('leverage.liq') },
    ];
    body = <Chart chart={ex.chart} lines={lines} />;
    cells = [
      [g('leverage.move'), `−${short(100 / x, 1)} %`],
      [g('leverage.price'), num(r.price, ex.chart.dec ?? 2)],
    ];
    checks = [g('leverage.alive'), g('leverage.enough', { v: ex.min })];
  } else {
    body = <Chart chart={{ ...ex.chart, ma: [['sma', x]] }} />;
    cells = [[g('smooth.crosses'), r.n]];
    checks = [g('smooth.safe', { v: ex.maxCrossings }), g('smooth.enough', { v: ex.max })];
  }
  return (
    <div class="sim tc-wrap">
      {body}
      <Slider label={g(`${ex.sim}.slider`)} min={lo} max={hi} step={step} value={x} disabled={locked} format={format} onInput={set} />
      <div class={`api-sum ${cells.length === 3 ? 'three' : ''}`}>
        {cells.map(([k, v]) => (
          <div>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <Meter as="ul" class="checks">
        <Check pass={r.safe}>{checks[0]}</Check>
        <Check pass={r.enough}>{checks[1]}</Check>
      </Meter>
      {ex.sim === 'leverage' && <p class="hint">{g('leverage.note')}</p>}
    </div>
  );
}

const KINDS = { candle: Candle, level: Level, calc: Calc, sim: Sim };
export function TradingExercise(props) {
  const K = KINDS[props.ex.type];
  return <K {...props} />;
}
