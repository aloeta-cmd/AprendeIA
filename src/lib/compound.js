// Interés compuesto con aportes mensuales (curso «Finanzas personales»).
// Capitalización mensual: tasa mensual = tasa anual / 12. Aportes al final de cada mes.

/** Valor tras `months` meses con un capital inicial y un aporte mensual fijo. */
export function futureValue({ start = 0, monthly = 0, rate, months }) {
  const r = rate / 12;
  if (r === 0) return start + monthly * months;
  const g = (1 + r) ** months;
  return start * g + (monthly * (g - 1)) / r;
}

/** Año a año: lo aportado (incluido el capital inicial) y el valor total. */
export function compoundYears(sc, st) {
  const rate = st.rate ?? sc.rate;
  const start = sc.start ?? 0;
  return Array.from({ length: st.years + 1 }, (_, y) => ({
    year: y,
    contributed: start + st.monthly * 12 * y,
    value: futureValue({ start, monthly: st.monthly, rate, months: 12 * y }),
  }));
}

/** Requisitos del escenario: alcanzar la meta sin pasarse del aporte ni del plazo máximos. */
export function compoundChecks(sc, st) {
  const fv = futureValue({ start: sc.start ?? 0, monthly: st.monthly, rate: st.rate ?? sc.rate, months: 12 * st.years });
  return {
    target: fv >= sc.target,
    monthly: st.monthly <= (sc.maxMonthly ?? Infinity),
    years: st.years <= (sc.maxYears ?? Infinity),
  };
}

/** Regla del 72: años aproximados para duplicar el dinero a una tasa anual (en %). */
export const ruleOf72 = (ratePct) => 72 / ratePct;
