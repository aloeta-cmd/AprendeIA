// Definiciones de las velas que pide reconocer el curso. Las pruebas las usan para que cada ejercicio tenga
// exactamente las respuestas que dice tener.
const body = (k) => Math.abs(k.c - k.o);
const range = (k) => k.h - k.l;
const upper = (k) => k.h - Math.max(k.o, k.c);
const lower = (k) => Math.min(k.o, k.c) - k.l;
export const isUp = (k) => k.c >= k.o;

export const PATTERNS = {
  /** Cuerpo minúsculo: abre y cierra casi en el mismo sitio. */
  doji: (ks, i) => range(ks[i]) > 0 && body(ks[i]) <= range(ks[i]) * 0.1,
  /** Mecha inferior de al menos dos cuerpos, casi sin mecha superior, tras una caída. */
  hammer: (ks, i) => {
    const k = ks[i];
    return (
      i >= 3 && body(k) > range(k) * 0.1 && lower(k) >= 2 * body(k) && upper(k) <= range(k) * 0.12 && ks[i - 1].c < ks[i - 3].c && range(k) >= avgRange(ks, i)
    );
  },
  /** Vela alcista cuyo cuerpo cubre entero el de la vela bajista anterior. */
  bullEngulfing: (ks, i) =>
    i > 0 && !isUp(ks[i - 1]) && isUp(ks[i]) && ks[i].o <= ks[i - 1].c && ks[i].c >= ks[i - 1].o && body(ks[i]) > body(ks[i - 1]) * 1.15,
  bearEngulfing: (ks, i) =>
    i > 0 && isUp(ks[i - 1]) && !isUp(ks[i]) && ks[i].o >= ks[i - 1].c && ks[i].c <= ks[i - 1].o && body(ks[i]) > body(ks[i - 1]) * 1.15,
  // Las siguientes miran los indicadores del gráfico (`d`, ver buildChart).
  rsiHigh: (ks, i, d) => d.rsi[i] > 70,
  rsiLow: (ks, i, d) => d.rsi[i] < 30,
  macdCrossUp: (ks, i, d) => i > 0 && d.macd.hist[i - 1] <= 0 && d.macd.hist[i] > 0,
  bandAbove: (ks, i, d) => ks[i].c > d.bb.upper[i],
  bandBelow: (ks, i, d) => ks[i].c < d.bb.lower[i],
  maxVolume: (ks, i) => ks.every((k, j) => j === i || k.v < ks[i].v),
  highest: (ks, i) => ks.every((k, j) => j === i || k.h < ks[i].h),
  lowest: (ks, i) => ks.every((k, j) => j === i || k.l > ks[i].l),
  biggestDrop: (ks, i) => ks.every((k, j) => j === i || k.o - k.c < ks[i].o - ks[i].c),
};
function avgRange(ks, i) {
  const prev = ks.slice(Math.max(0, i - 10), i);
  return prev.reduce((s, k) => s + range(k), 0) / prev.length;
}

/** Índices de las velas que cumplen una definición. */
export const findAll = (name, data) => data.candles.map((_, i) => i).filter((i) => PATTERNS[name](data.candles, i, data));
