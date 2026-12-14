import { describe, expect, it } from 'vitest';
import { compoundChecks, compoundYears, futureValue, ruleOf72 } from '../src/lib/compound.js';
import { baseRateSolved, ppv, testOutcome } from '../src/lib/baserate.js';

describe('interés compuesto', () => {
  it('sin interés, el valor es la suma de los aportes', () => {
    expect(futureValue({ start: 100, monthly: 50, rate: 0, months: 12 })).toBe(700);
  });
  it('un capital al 12 % anual con capitalización mensual crece un 12,68 % en un año', () => {
    expect(futureValue({ start: 1000, rate: 0.12, months: 12 })).toBeCloseTo(1126.83, 2);
  });
  it('100 al mes al 5 % durante 13 años supera 20 000; durante 12, no', () => {
    expect(futureValue({ monthly: 100, rate: 0.05, months: 156 })).toBeGreaterThan(20000);
    expect(futureValue({ monthly: 100, rate: 0.05, months: 144 })).toBeLessThan(20000);
  });
  it('la regla del 72 se aproxima al tiempo exacto de duplicación', () => {
    expect(ruleOf72(6)).toBe(12);
    expect(Math.log(2) / Math.log(1.06)).toBeCloseTo(11.9, 1);
  });
  it('el desglose anual empieza en lo aportado y crece', () => {
    const ys = compoundYears({ rate: 0.06, start: 0 }, { monthly: 100, years: 3 });
    expect(ys).toHaveLength(4);
    expect(ys[0]).toEqual({ year: 0, contributed: 0, value: 0 });
    expect(ys[3].value).toBeGreaterThan(ys[3].contributed);
  });
  it('comprueba cada requisito', () => {
    const sc = { rate: 0.05, target: 20000, maxYears: 13 };
    expect(compoundChecks(sc, { monthly: 100, years: 13 })).toEqual({ target: true, monthly: true, years: true });
    expect(compoundChecks(sc, { monthly: 100, years: 14 }).years).toBe(false);
  });
});

describe('tasa base', () => {
  const p = { prevalence: 0.01, sensitivity: 0.9, fpr: 0.05 };
  it('frecuencias naturales de 1000 personas', () => {
    const o = testOutcome(p);
    expect(o.sick).toBe(10);
    expect(o.tp).toBe(9);
    expect(o.fp).toBeCloseTo(49.5);
  });
  it('con prevalencia baja, la mayoría de positivos son falsos', () => {
    expect(ppv(p)).toBeCloseTo(9 / 58.5, 6);
    expect(ppv(p)).toBeLessThan(0.2);
  });
  it('subir la prevalencia sube el valor predictivo', () => {
    expect(ppv({ ...p, prevalence: 0.06 })).toBeGreaterThan(0.5);
    expect(ppv({ ...p, prevalence: 0.05 })).toBeLessThan(0.5);
  });
  it('comprueba el rango pedido', () => {
    expect(baseRateSolved({ ...p, ppvMin: 0.45, ppvMax: 0.55 }, { fpr: 0.009 })).toBe(true);
    expect(baseRateSolved({ ...p, ppvMin: 0.45, ppvMax: 0.55 }, { fpr: 0.05 })).toBe(false);
  });
});
