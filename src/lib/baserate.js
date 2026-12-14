// Tasa base y pruebas diagnósticas (curso «Pensamiento crítico»), con frecuencias naturales.

/** Resultado esperado de aplicar una prueba a `n` personas. */
export function testOutcome({ prevalence, sensitivity, fpr }, n = 1000) {
  const sick = n * prevalence;
  const healthy = n - sick;
  const tp = sick * sensitivity;
  const fp = healthy * fpr;
  return { n, sick, healthy, tp, fn: sick - tp, fp, tn: healthy - fp, positives: tp + fp };
}

/** Valor predictivo positivo: de quienes dan positivo, ¿qué fracción está realmente enferma? */
export function ppv(params) {
  const { tp, positives } = testOutcome(params, 1);
  return positives === 0 ? 0 : tp / positives;
}

/** ¿El valor predictivo positivo cae dentro del rango que pide el ejercicio? */
export function baseRateSolved(sc, st) {
  const v = ppv({ ...sc, ...st });
  return v >= sc.ppvMin - 1e-9 && v <= (sc.ppvMax ?? 1) + 1e-9;
}
