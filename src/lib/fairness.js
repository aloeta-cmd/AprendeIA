// Métricas de equidad de un clasificador con un umbral por grupo.

/** @param {{s:number,y:0|1}[]} people  @returns métricas para el umbral t (aprobado si s ≥ t). */
export function groupMetrics(people, t) {
  let tp = 0,
    fp = 0,
    tn = 0,
    fn = 0;
  for (const p of people) {
    const yes = p.s >= t - 1e-9;
    if (yes && p.y) tp++;
    else if (yes) fp++;
    else if (p.y) fn++;
    else tn++;
  }
  const n = people.length;
  return {
    tpr: tp + fn ? tp / (tp + fn) : 0,
    fpr: fp + tn ? fp / (fp + tn) : 0,
    rate: (tp + fp) / n,
    correct: tp + tn,
    n,
  };
}

/** Métricas de los dos grupos y del total. */
export function fairnessReport(groups, thresholds) {
  const [a, b] = groups.map((g, i) => groupMetrics(g.people, thresholds[i]));
  return { a, b, gap: Math.abs(a.tpr - b.tpr), accuracy: (a.correct + b.correct) / (a.n + b.n) };
}
