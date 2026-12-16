// Lectura de un plan de Terraform resumido.
/** Símbolos del plan y lo que suman en la línea «Plan: X to add, Y to change, Z to destroy». */
export const OPS = {
  '+': [1, 0, 0],
  '~': [0, 1, 0],
  '-': [0, 0, 1],
  '-/+': [1, 0, 1], // reemplazo: destruye y vuelve a crear, así que cuenta dos veces
};
export const countPlan = (resources) => resources.reduce((acc, r) => acc.map((n, i) => n + OPS[r.op][i]), [0, 0, 0]);
/** Índices de los recursos que dejan de existir, aunque después se creen otra vez. */
export const destroyed = (resources) => resources.flatMap((r, i) => (OPS[r.op][2] ? [i] : []));
