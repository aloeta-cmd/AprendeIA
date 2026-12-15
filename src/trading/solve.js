// Corrección de las simulaciones del curso (sin interfaz).
import { buildChart } from './market.js';
import { afterLosses, crossings, liquidationPrice } from './indicators.js';

export const TRADING_SIMS = ['losses', 'leverage', 'smooth'];

/** Qué pasa con el valor elegido `x` y si cumple las dos condiciones del enunciado. */
export function evaluate(ex, x) {
  if (ex.sim === 'losses') {
    const left = afterLosses(x / 100, ex.streak);
    return { left, safe: 1 - left <= ex.maxDrawdown + 1e-9, enough: x >= ex.min };
  }
  const { candles: ks, mas } = buildChart(ex.sim === 'smooth' ? { ...ex.chart, ma: [['sma', x]] } : ex.chart);
  if (ex.sim === 'leverage') {
    const price = liquidationPrice(ex.entry, x);
    const low = Math.min(...ks.slice(ex.from).map((k) => k.l));
    return { price, safe: low > price, enough: x >= ex.min };
  }
  const n = crossings(
    ks.map((k) => k.c),
    mas[0].ys,
  );
  return { n, safe: n <= ex.maxCrossings, enough: x <= ex.max };
}
export const solved = (ex, x) => {
  const r = evaluate(ex, x);
  return r.safe && r.enough;
};
