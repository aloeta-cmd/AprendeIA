// Aplica los colores de acento de un curso (ya calculados al compilar, ver lib/accent.js) como variables CSS.
// Va aparte de accent.js para que la carga inicial no lleve las cuentas de color.
export const VARS = ['d', 'n'].flatMap((th) => ['', '-lo', '-ink', '-soft', '-text'].map((k) => `--acc-${th}${k}`));
let last;
export function applyAccent(course) {
  if (!course?.accent || course.accent === last || typeof document === 'undefined') return;
  last = course.accent;
  const st = document.documentElement.style;
  st.setProperty('--hue', course.hue);
  VARS.forEach((k, i) => st.setProperty(k, '#' + last.slice(i * 6, i * 6 + 6)));
}
