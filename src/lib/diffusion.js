// Difusión simplificada: añadir ruido gaussiano a una imagen y quitarlo paso a paso.
// x_t = √ᾱ_t · x_0 + √(1 − ᾱ_t) · ε, con un calendario coseno de ᾱ_t.
import { rng } from './checker.js';

/** Fracción de señal que queda en el paso t (1 en t = 0; 0 en t = T). */
export function alphaBar(t, T) {
  const f = (s) => Math.cos(((s / T + 0.008) / 1.008) * (Math.PI / 2)) ** 2;
  return Math.max(0, Math.min(1, f(t) / f(0)));
}

/** Ruido gaussiano estándar reproducible (Box-Muller). */
export function gaussianNoise(seed, h, w) {
  const r = rng(seed);
  return Array.from({ length: h }, () =>
    Array.from({ length: w }, () => {
      const u = Math.max(1e-9, r());
      const v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }),
  );
}

/** Imagen en [0, 1] → valores en [−1, 1], como en los modelos de difusión. */
const center = (img) => img.map((r) => r.map((v) => 2 * v - 1));
/** De [−1, 1] a brillo [0, 1], recortando. */
export const toDisplay = (x) => x.map((r) => r.map((v) => Math.max(0, Math.min(1, (v + 1) / 2))));

/** Imagen ruidosa en el paso t, dada la imagen limpia x0 (en [0, 1]) y el ruido. */
export function noisy(x0, eps, t, T) {
  const a = alphaBar(t, T);
  const c = center(x0);
  return c.map((r, y) => r.map((v, x) => Math.sqrt(a) * v + Math.sqrt(1 - a) * eps[y][x]));
}

/** Primer paso en el que el ruido pesa más que la señal (ᾱ_t < 0,5). */
export function crossoverStep(T) {
  for (let t = 0; t <= T; t++) if (alphaBar(t, T) < 0.5) return t;
  return T;
}
