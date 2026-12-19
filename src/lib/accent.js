// Acento por curso: cada curso pinta su mundo polar con un color propio (su «hue» de course.json).
// El tono se ajusta solo para cumplir contraste AA (4,5:1): el texto oscuro sobre el acento (botones, letreros)
// y el texto de acento sobre las tarjetas, tanto de Día como de Noche. Se calculan las dos variantes a la vez
// y el CSS elige según data-theme, así cambiar de tema no necesita JavaScript.

/** Superficies sobre las que se escribe en color de acento (deben coincidir con --surface y --bg en styles.css). */
export const SURFACE = { light: '#fffbf4', dark: '#1d2150' };
export const BG = { light: '#fff3e6', dark: '#12143a' };
/** Fondo más exigente para el texto de acento: en Día el más oscuro (bg), en Noche el más claro (la tarjeta). */
const HARDEST = { light: BG.light, dark: SURFACE.dark };

const clamp = (x) => Math.min(1, Math.max(0, x));
/** HSL (grados, %, %) → [r, g, b] en 0..1. */
export function hsl(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => clamp(l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
const fromHex = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
export const toHex = (rgb) =>
  '#' +
  rgb
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
/** Contraste WCAG entre dos colores (hex o [r, g, b]). */
export function contrast(a, b) {
  const [x, y] = [a, b].map((c) => lum(typeof c === 'string' ? fromHex(c) : c));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const AA = 4.6; // un poco por encima de 4,5 por el redondeo a hex

/** Busca la luminosidad más cercana a `from` (moviéndose en `step`) que cumpla el contraste con `against`. */
function fit(h, s, from, step, against) {
  let l = from;
  while (contrast(hsl(h, s, l), against) < AA && l > 2 && l < 98) l += step;
  return l;
}

/** Paleta de acento de un curso para un tema: acento, su canto (más oscuro), tinta encima, fondo suave y texto. */
export function accentFor(hue, theme) {
  const day = theme !== 'dark';
  const ink = hsl(hue, 60, 11);
  const l = fit(hue, 82, day ? 55 : 63, 1, ink);
  const text = fit(hue, 85, day ? 40 : 72, day ? -1 : 1, HARDEST[theme]);
  return {
    acc: toHex(hsl(hue, 82, l)),
    'acc-lo': toHex(hsl(hue, 80, l - 20)),
    'acc-ink': toHex(ink),
    'acc-soft': toHex(day ? hsl(hue, 95, 91) : hsl(hue, 50, 24)),
    'acc-text': toHex(hsl(hue, 85, text)),
  };
}

/** Orden de los colores empaquetados: Día y luego Noche (ver packAccent / applyAccent). */
const KEYS = ['acc', 'acc-lo', 'acc-ink', 'acc-soft', 'acc-text'];
export const ACCENT_VARS = ['d', 'n'].flatMap((th) => KEYS.map((k) => `--${k.replace('acc', `acc-${th}`)}`));

/** Los diez colores de un tono en una cadena compacta («f48525a15412…»), para el índice del catálogo. */
export const packAccent = (hue) => [accentFor(hue, 'light'), accentFor(hue, 'dark')].flatMap((p) => KEYS.map((k) => p[k].slice(1))).join('');

/** Variables CSS de ambos temas: --acc-d-* (Día) y --acc-n-* (Noche). */
export function accentVars(hue) {
  const packed = packAccent(hue);
  return Object.fromEntries([['--hue', String(hue)], ...ACCENT_VARS.map((k, i) => [k, '#' + packed.slice(i * 6, i * 6 + 6)])]);
}
