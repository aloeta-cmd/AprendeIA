// Lo que un curso necesita además de sus textos: figuras, simulaciones y sus estilos. Cada uno va en su propio fragmento
// y llega a la vez que la unidad (ver loadUnit en src/content/index.js). El tablero y las velas tienen el suyo (src/chess, src/trading).
export const KITS = {
  ia: () => import('./ia.js'),
  finanzas: () => import('./finanzas.js'),
  pensamiento: () => import('./pensamiento.js'),
};

const sims = {};
const figures = {};
const loading = {};

/** Descarga (una sola vez) el material de un curso. */
export function loadKit(courseId) {
  if (!KITS[courseId]) return Promise.resolve();
  loading[courseId] ??= KITS[courseId]().then(
    (m) => {
      Object.assign(sims, m.SIMS);
      Object.assign(figures, m.FIGURES);
    },
    (err) => {
      delete loading[courseId]; // se podrá reintentar
      throw err;
    },
  );
  return loading[courseId];
}

export const getSim = (name) => sims[name];

export function Figure({ name }) {
  const F = figures[name];
  return F ? (
    <div class="figure">
      <F />
    </div>
  ) : null;
}
