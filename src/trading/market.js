// Velas sintéticas y reproducibles: un JSON pequeño (recorrido + semilla) da siempre el mismo gráfico.
import { rng } from '../lib/random.js';
import { bollinger, ema, macd, rsi, sma } from './indicators.js';

/**
 * Velas de un gráfico: `{ o, h, l, c, v }[]`.
 * - `candles`: [[apertura, máximo, mínimo, cierre, volumen?], …], tal cual.
 * - `path`: [[vela, precio], …] con los puntos por los que pasa. En un giro, el precio es el extremo exacto de la mecha,
 *   y entre dos puntos nada se sale de ellos: así un soporte dibujado es un soporte de verdad.
 *   `noise` es el tamaño típico de una vela (fracción del precio) y `set` fija velas concretas.
 */
export function buildCandles(chart) {
  if (chart.candles) return chart.candles.map(([o, h, l, c, v = 1]) => ({ o, h, l, c, v }));
  const { path, seed = 1, noise = 0.008, dec = 2, set = {}, spikes = {} } = chart;
  const r = rng(seed);
  const round = (x) => Number(x.toFixed(dec));
  const n = path.at(-1)[0] + 1;
  const out = [];
  let prev = path[0][1];
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, path.findIndex(([x], j) => j > 0 && i <= x) - 1);
    const [x0, p0] = path[k];
    const [x1, p1] = path[k + 1];
    const at = p0 + ((p1 - p0) * (i - x0)) / (x1 - x0);
    const lo = Math.min(p0, p1);
    const hi = Math.max(p0, p1);
    const size = at * noise;
    const clamp = (x) => Math.min(hi, Math.max(lo, x));
    const knot = path.findIndex(([x]) => x === i);
    const before = path[knot - 1]?.[1];
    const after = path[knot + 1]?.[1];
    const p = path[knot]?.[1];
    const bottom = knot > 0 && after !== undefined && p < before && p < after;
    const top = knot > 0 && after !== undefined && p > before && p > after;
    let c = clamp(at + (r() - 0.5) * 2 * size);
    if (bottom) c = p + size * 0.8;
    else if (top) c = p - size * 0.8;
    const o = prev;
    let h = Math.max(o, c) + r() * size * 0.7;
    let l = Math.min(o, c) - r() * size * 0.7;
    if (bottom) l = p;
    if (top) h = p;
    h = Math.max(o, c, Math.min(h, hi));
    l = Math.min(o, c, Math.max(l, lo));
    const v = (0.55 + r() * 0.5 + (Math.abs(c - o) / size) * 0.25) * (spikes[i] ?? 1);
    const fixed = set[i];
    out.push(
      fixed
        ? { o: fixed[0], h: fixed[1], l: fixed[2], c: fixed[3], v: round(v) }
        : { o: round(o), h: round(h), l: round(l), c: round(c), v: Number(v.toFixed(2)) },
    );
    prev = out[i].c;
  }
  return out;
}

/** Todo lo que se pinta: velas visibles (sin las `skip` primeras, que solo alimentan los indicadores) y sus series. */
export function buildChart(chart) {
  const all = buildCandles(chart);
  const closes = all.map((c) => c.c);
  const skip = chart.skip ?? 0;
  const cut = (xs) => xs.slice(skip);
  const [bn, bk] = chart.bb ?? [];
  const bb = chart.bb && bollinger(closes, bn, bk);
  const m = chart.panes?.includes('macd') && macd(closes);
  return {
    candles: cut(all),
    mas: (chart.ma ?? []).map(([kind, n]) => ({ kind, n, ys: cut((kind === 'ema' ? ema : sma)(closes, n)) })),
    bb: bb && { mid: cut(bb.mid), upper: cut(bb.upper), lower: cut(bb.lower) },
    rsi: chart.panes?.includes('rsi') ? cut(rsi(closes, 14)) : null,
    macd: m ? { line: cut(m.line), signal: cut(m.signal), hist: cut(m.hist) } : null,
  };
}
