// Curso de trading: fórmulas con valores de referencia calculados a mano, y cada ejercicio contra sus propios datos.
import { describe, expect, it } from 'vitest';
import { lessonsOf, unitFiles } from './helpers/content.js';
import { checkAnswer } from '../src/lib/checker.js';
import { afterLosses, bollinger, CALC, crossings, ema, liquidationPrice, macd, rsi, sma } from '../src/trading/indicators.js';
import { buildCandles, buildChart } from '../src/trading/market.js';
import { findAll, isUp, PATTERNS } from '../src/trading/patterns.js';
import { evaluate, solved, TRADING_SIMS } from '../src/trading/solve.js';
import { readNumber } from '../src/trading/number.js';

const close = (xs, want, d = 6) => {
  expect(xs).toHaveLength(want.length);
  xs.forEach((x, i) => (want[i] === null ? expect(x, `[${i}]`).toBeNull() : expect(x, `[${i}]`).toBeCloseTo(want[i], d)));
};

describe('indicadores: valores calculados a mano', () => {
  it('SMA de 3', () => close(sma([1, 2, 3, 7, 5], 3), [null, null, 2, 4, 5]));
  it('EMA de 3: α = 0,5 y arranca con la media de los 3 primeros', () => {
    // (2+4+6)/3 = 4 · 4+0,5·(8−4) = 6 · 6+0,5·(2−6) = 4
    close(ema([2, 4, 6, 8, 2], 3), [null, null, 4, 6, 4]);
  });
  it('EMA tras valores nulos (la señal del MACD empieza tarde)', () => close(ema([null, null, 2, 4, 6], 2), [null, null, null, 3, 5]));
  it('RSI de Wilder, periodo 2', () => {
    // Cambios: +2, −1, +3, −2.
    // i=2: subida (2+0)/2 = 1, bajada (0+1)/2 = 0,5 → RS 2 → 100 − 100/3 = 66,6667
    // i=3: subida (1+3)/2 = 2, bajada (0,5+0)/2 = 0,25 → RS 8 → 100 − 100/9 = 88,8889
    // i=4: subida (2+0)/2 = 1, bajada (0,25+2)/2 = 1,125 → 100 · 1/2,125 = 47,0588
    close(rsi([10, 12, 11, 14, 12], 2), [null, null, 66.666667, 88.888889, 47.058824]);
  });
  it('RSI en los extremos: 100 si solo sube, 0 si solo baja, 50 si no se mueve', () => {
    expect(rsi([1, 2, 3, 4], 3).at(-1)).toBe(100);
    expect(rsi([4, 3, 2, 1], 3).at(-1)).toBe(0);
    expect(rsi([5, 5, 5, 5], 3).at(-1)).toBe(50);
  });
  it('RSI de 14: el primer valor usa la media simple de 14 cambios', () => {
    // 7 subidas de 2 y 7 bajadas de 1: subida media 1, bajada media 0,5 → RS 2 → 66,6667
    const xs = [100];
    for (let i = 0; i < 14; i++) xs.push(xs.at(-1) + (i % 2 ? -1 : 2));
    expect(rsi(xs).filter((v) => v !== null)).toHaveLength(1);
    expect(rsi(xs).at(-1)).toBeCloseTo(66.666667, 5);
  });
  it('MACD (2, 3, 2)', () => {
    // EMA2 (α 2/3): 1,5 · 1,5+2/3·1,5 = 2,5 · 2,5+2/3·4,5 = 5,5 · 5,5+2/3·5,5 = 9,1667
    // EMA3 (α 1/2): (1+2+3)/3 = 2 · 2+0,5·5 = 4,5 · 4,5+0,5·6,5 = 7,75
    const m = macd([1, 2, 3, 7, 11], 2, 3, 2);
    close(m.line, [null, null, 0.5, 1, 1.416667]);
    // Señal (α 2/3): (0,5+1)/2 = 0,75 · 0,75+2/3·(1,4167−0,75) = 1,1944
    close(m.signal, [null, null, null, 0.75, 1.194444]);
    close(m.hist, [null, null, null, 0.25, 0.222222]);
  });
  it('Bollinger (4, 2): desviación típica poblacional', () => {
    // 2, 4, 4, 6: media 4, varianza (4+0+0+4)/4 = 2, desviación 1,41421
    const b = bollinger([2, 4, 4, 6], 4, 2);
    expect([b.lower.at(-1), b.mid.at(-1), b.upper.at(-1)].map((v) => Number(v.toFixed(4)))).toEqual([1.1716, 4, 6.8284]);
  });
  it('cruces', () => {
    expect(crossings([1, 3, 1, 1, 3], [2, 2, 2, 2, 2])).toBe(3);
    expect(crossings([1, 2, 3], [null, 2, 2])).toBe(0);
  });
});

describe('riesgo: valores calculados a mano', () => {
  it.each([
    ['size', { account: 10000, risk: 0.01, entry: 50, stop: 48 }, 50],
    ['size', { account: 12000, risk: 0.01, entry: 40, stop: 43 }, 40],
    ['riskMoney', { account: 8000, risk: 0.01 }, 80],
    ['rr', { entry: 50, stop: 48, target: 54 }, 2],
    ['rr', { entry: 1.096, stop: 1.1, target: 1.084 }, 3],
    ['breakeven', { rr: 1 }, 50],
    ['breakeven', { rr: 3 }, 25],
    ['expectancy', { win: 0.4, rr: 2 }, 0.2],
    ['pnl', { entry: 100, exit: 90, units: 3 }, -30],
    ['pnl', { side: 'short', entry: 100, exit: 90, units: 3 }, 30],
    ['fees', { amount: 5000, rate: 0.001 }, 10],
    ['recover', { drawdown: 0.5 }, 100],
    ['liquidation', { leverage: 10 }, 10],
    ['ema', { prev: 100, price: 110, n: 9 }, 102],
    ['rsi', { up: 1.5, down: 0.5 }, 75],
  ])('%s %j = %d', (f, args, want) => expect(CALC[f](args)).toBeCloseTo(want, 8));
  it('pérdidas seguidas y liquidación', () => {
    expect(afterLosses(0.02, 10)).toBeCloseTo(0.817073, 6);
    expect(afterLosses(0.1, 10)).toBeCloseTo(0.348678, 6);
    expect(liquidationPrice(60000, 10)).toBe(54000);
  });
});

describe('velas sintéticas', () => {
  const chart = { title: 'x', seed: 3, path: [[0, 50], [8, 40], [15, 48], [22, 42]] }; // prettier-ignore
  it('la misma semilla da las mismas velas', () => {
    expect(buildCandles(chart)).toEqual(buildCandles(chart));
    expect(buildCandles(chart)).not.toEqual(buildCandles({ ...chart, seed: 4 }));
  });
  it('los giros tocan su precio exacto y nada se sale del recorrido', () => {
    const ks = buildCandles(chart);
    expect(ks).toHaveLength(23);
    expect([ks[8].l, ks[15].h]).toEqual([40, 48]);
    expect(Math.min(...ks.map((k) => k.l))).toBe(40);
  });
  it('número escrito a mano: coma o punto, con o sin miles', () => {
    expect(readNumber('1.250,5')).toEqual([1250.5]);
    expect(readNumber('0,04')).toEqual([0.04]);
    expect(readNumber('0.04')).toEqual([0.04]);
    expect(readNumber('1.250')).toEqual([1250, 1.25]);
    expect(readNumber(' 80 $')).toEqual([80]);
    for (const bad of ['', 'hola', '-', '1e5', ',']) expect(readNumber(bad), bad).toEqual([]);
  });
});

const steps = [...new Set(unitFiles.map((f) => f.locale))].flatMap((loc) => lessonsOf(loc).flatMap((l) => l.steps));
const of = (type) => steps.filter((s) => s.type === type).map((s) => [s.id, s]);
const turns = (path, sign) =>
  path.filter(([, p], i) => i > 0 && i < path.length - 1 && sign * p > sign * path[i - 1][1] && sign * p > sign * path[i + 1][1]).map(([, p]) => p);

describe('contenido del curso de trading', () => {
  it('hay variedad de ejercicios con gráfico', () => {
    for (const t of ['candle', 'level', 'calc']) expect(of(t).length, t).toBeGreaterThanOrEqual(10);
    for (const s of TRADING_SIMS) expect(steps.some((x) => x.sim === s), s).toBe(true); // prettier-ignore
  });
  it.each(steps.filter((s) => s.chart).map((s) => [s.id, s]))('%s: las velas son coherentes', (_, s) => {
    const { candles } = buildChart(s.chart);
    for (const k of candles) {
      expect(k.h).toBeGreaterThanOrEqual(Math.max(k.o, k.c));
      expect(k.l).toBeLessThanOrEqual(Math.min(k.o, k.c));
    }
    expect(candles.length).toBeLessThanOrEqual(60); // más no se distinguen en un móvil
    for (const [i] of s.chart.tags ?? []) expect(i).toBeLessThan(candles.length);
  });
  it.each(of('candle'))('%s: la respuesta es exactamente lo que define el patrón', (_, s) => {
    expect(PATTERNS).toHaveProperty(s.find);
    expect(findAll(s.find, buildChart(s.chart))).toEqual(s.answer);
    expect(s.answer.length).toBeGreaterThan(0);
    expect(checkAnswer(s, { i: s.answer[0] })).toBe(true);
    const wrong = buildChart(s.chart).candles.findIndex((_k, i) => !s.answer.includes(i));
    expect(checkAnswer(s, { i: wrong })).toBe(false);
  });
  it.each(of('level'))('%s: la zona está donde dice el enunciado', (_, s) => {
    const { candles } = buildChart(s.chart);
    const [lo, hi] = s.zone;
    const low = Math.min(...candles.map((k) => k.l));
    const high = Math.max(...candles.map((k) => k.h));
    expect((hi - lo) / (high - low), 'lo bastante ancha para un dedo').toBeGreaterThan(0.045);
    expect((hi - lo) / (high - low), 'lo bastante estrecha para significar algo').toBeLessThan(0.25);
    if (s.goal === 'support' || s.goal === 'resistance') {
      const all = turns(s.chart.path, s.goal === 'support' ? -1 : 1);
      const inside = all.filter((p) => p >= lo && p <= hi);
      expect(inside.length).toBeGreaterThanOrEqual(Math.min(2, all.length));
    } else {
      const { side, entry, stop, target } = s.trade;
      const long = side === 'long';
      if (s.goal === 'stop') {
        // Más allá de todos los extremos recientes, y con un ratio razonable.
        if (long) expect(hi).toBeLessThan(low);
        else expect(lo).toBeGreaterThan(high);
        expect(Math.abs(target - entry)).toBeGreaterThan(Math.abs(entry - (long ? hi : lo)));
      } else {
        for (const p of s.zone) expect(Math.abs(CALC.rr({ entry, stop, target: p }) - 2)).toBeLessThan(0.2);
      }
    }
    expect(checkAnswer(s, { p: (lo + hi) / 2 })).toBe(true);
    expect(checkAnswer(s, { p: hi + (hi - lo) })).toBe(false);
  });
  it.each(of('calc'))('%s: la cuenta está bien y la explicación llega al mismo número', (_, s) => {
    expect(CALC[s.formula](s.args)).toBeCloseTo(s.answer, 5);
    expect(checkAnswer(s, { values: [s.answer] })).toBe(true);
    expect(checkAnswer(s, { values: [s.answer * 1.1 + 0.01] })).toBe(false);
    const plain = s.explain.replace(/(\d)\.(\d{3})/g, '$1$2');
    expect(plain).toContain(String(s.answer).replace('.', ','));
  });
  it.each(steps.filter((s) => TRADING_SIMS.includes(s.sim)).map((s) => [s.id, s]))('%s: tiene solución y no empieza resuelta', (_, s) => {
    const [lo, hi, inc] = s.range;
    const xs = Array.from({ length: Math.round((hi - lo) / inc) + 1 }, (_x, i) => lo + i * inc);
    expect(solved(s, s.initial)).toBe(false);
    const good = xs.filter((x) => solved(s, x));
    expect(good.length).toBeGreaterThan(0);
    expect(good.length).toBeLessThan(xs.length / 2);
    expect(evaluate(s, good[0]).safe).toBe(true);
  });
  it('el curso y la unidad de riesgo empiezan por el aviso', () => {
    for (const id of ['trau1l1i1', 'trau5l1i1']) {
      const { body } = steps.find((s) => s.id === id);
      expect(body).toContain('No es asesoría financiera');
      expect(body).toMatch(/mayoría de los traders minoristas pierde dinero/);
      expect(body).toMatch(/simulado/);
    }
  });
  it('las velas huecas suben', () => expect(isUp({ o: 1, c: 2 })).toBe(true));
});
