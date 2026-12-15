// Fórmulas de los indicadores y de la gestión del riesgo. Puras; valores de referencia en tests/trading.test.js.
// Las series devuelven null mientras faltan datos.

/** Media móvil simple: promedio de los últimos `n` valores. */
export function sma(xs, n) {
  let sum = 0;
  return xs.map((x, i) => {
    sum += x - (i >= n ? xs[i - n] : 0);
    return i >= n - 1 ? sum / n : null;
  });
}

/** Media móvil exponencial, α = 2/(n+1). Arranca con la media simple de los primeros `n` valores (ignora nulls iniciales). */
export function ema(xs, n) {
  const first = xs.findIndex((x) => x !== null);
  const a = 2 / (n + 1);
  let prev = null;
  return xs.map((x, i) => {
    if (first < 0 || i < first + n - 1) return null;
    prev = prev === null ? xs.slice(first, first + n).reduce((s, v) => s + v, 0) / n : a * x + (1 - a) * prev;
    return prev;
  });
}

/** RSI de Wilder: 100 − 100/(1+RS), con RS = subida media / bajada media suavizadas. */
export function rsi(xs, n = 14) {
  let up = 0;
  let down = 0;
  const value = () => (up + down === 0 ? 50 : (100 * up) / (up + down)); // equivale a 100 − 100/(1 + up/down)
  return xs.map((x, i) => {
    if (i === 0) return null;
    const d = x - xs[i - 1];
    const u = Math.max(d, 0);
    const b = Math.max(-d, 0);
    if (i <= n) {
      up += u / n;
      down += b / n;
      return i === n ? value() : null;
    }
    up = (up * (n - 1) + u) / n;
    down = (down * (n - 1) + b) / n;
    return value();
  });
}

/** MACD: EMA rápida − EMA lenta; la señal es la EMA del MACD y el histograma, su diferencia. */
export function macd(xs, fast = 12, slow = 26, signal = 9) {
  const f = ema(xs, fast);
  const s = ema(xs, slow);
  const line = xs.map((_, i) => (s[i] === null || f[i] === null ? null : f[i] - s[i]));
  const sig = ema(line, signal);
  return { line, signal: sig, hist: line.map((v, i) => (sig[i] === null ? null : v - sig[i])) };
}

/** Bandas de Bollinger: media simple ± k desviaciones típicas (poblacionales) de los últimos `n` cierres. */
export function bollinger(xs, n = 20, k = 2) {
  const mid = sma(xs, n);
  const sd = xs.map((_, i) => (mid[i] === null ? null : Math.sqrt(xs.slice(i - n + 1, i + 1).reduce((s, v) => s + (v - mid[i]) ** 2, 0) / n)));
  return { mid, upper: mid.map((m, i) => (m === null ? null : m + k * sd[i])), lower: mid.map((m, i) => (m === null ? null : m - k * sd[i])) };
}

/** Cuántas veces cambia de lado `xs` respecto a la serie `ref`. */
export function crossings(xs, ref) {
  let side = 0;
  let n = 0;
  xs.forEach((x, i) => {
    if (ref[i] === null || x === ref[i]) return;
    const s = Math.sign(x - ref[i]);
    if (side && s !== side) n++;
    side = s;
  });
  return n;
}

// --- Riesgo ---------------------------------------------------------------
/** Cálculos que pueden pedir los ejercicios «calc» (el campo `formula` de su JSON). */
export const CALC = {
  /** Unidades que puedes comprar o vender arriesgando `risk` (fracción) de `account`. */
  size: ({ account, risk, entry, stop }) => (account * risk) / Math.abs(entry - stop),
  riskMoney: ({ account, risk }) => account * risk,
  /** Ratio beneficio/riesgo. */
  rr: ({ entry, stop, target }) => Math.abs(target - entry) / Math.abs(entry - stop),
  /** % de aciertos necesario para no perder, sin costes, con un ratio beneficio/riesgo `rr`. */
  breakeven: ({ rr }) => 100 / (1 + rr),
  expectancy: ({ win, rr }) => win * rr - (1 - win),
  spread: ({ bid, ask }) => ask - bid,
  fees: ({ amount, rate }) => amount * rate * 2,
  pnl: ({ side = 'long', entry, exit, units }) => (side === 'long' ? exit - entry : entry - exit) * units,
  /** Subida (%) necesaria para recuperarse de una caída `drawdown` (fracción). */
  recover: ({ drawdown }) => (100 * drawdown) / (1 - drawdown),
  /** Caída (%) aproximada que agota el margen, sin contar el margen de mantenimiento ni las comisiones. */
  liquidation: ({ leverage }) => 100 / leverage,
  sma: ({ values }) => values.reduce((a, b) => a + b, 0) / values.length,
  ema: ({ prev, price, n }) => prev + (2 / (n + 1)) * (price - prev),
  rsi: ({ up, down }) => (100 * up) / (up + down),
  macd: ({ fast, slow }) => fast - slow,
  bollinger: ({ mid, sd, k }) => mid + k * sd,
};

/** Cuenta que queda (fracción) tras `n` pérdidas seguidas arriesgando siempre `risk` de lo que haya. */
export const afterLosses = (risk, n) => (1 - risk) ** n;
/** Precio aproximado de liquidación de una posición larga. */
export const liquidationPrice = (entry, leverage) => entry * (1 - 1 / leverage);
