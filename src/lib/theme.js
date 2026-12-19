// Tema visual del mundo polar: «light» = Día (témpanos al atardecer) y «dark» = Noche (expedición bajo la aurora).
// La preferencia es «auto», «light» o «dark» y se aplica como data-theme en <html>.
// «auto» (por defecto) sigue al modo claro u oscuro del dispositivo (prefers-color-scheme): es lo más sensato porque
// respeta lo que la persona ya eligió para todo su teléfono (y la mayoría lo cambia sola al anochecer), funciona igual
// sin conexión y no depende de la hora del reloj ni de la zona horaria. Si el navegador no sabe decirlo, se usa Día.
// index.html lo fija antes del primer pintado (sin destello); aquí se mantiene al día y se cambia desde Perfil.
export const THEMES = ['auto', 'light', 'dark'];
export const THEME_KEY = 'aprendeia:theme';
/** Color de la barra del navegador: el del cielo en lo alto de cada tema (ver --sky-top en styles.css). */
export const BAR = { light: '#ffc9a3', dark: '#0b0d2a' };

export function getThemePref() {
  try {
    const v = globalThis.localStorage?.getItem(THEME_KEY);
    if (THEMES.includes(v)) return v;
  } catch {
    /* almacenamiento no disponible */
  }
  return 'auto';
}

/** Tema efectivo para una preferencia, dado si el sistema prefiere oscuro. */
export const resolveTheme = (pref, systemDark) => (pref === 'auto' ? (systemDark ? 'dark' : 'light') : pref);

const systemDark = () => globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

export function applyTheme(pref = getThemePref()) {
  if (typeof document === 'undefined') return;
  const theme = resolveTheme(pref, systemDark());
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme]);
}

export function setThemePref(pref) {
  try {
    globalThis.localStorage?.setItem(THEME_KEY, pref);
  } catch {
    /* sin almacenamiento: se aplica solo en esta sesión */
  }
  applyTheme(pref);
}

/** Sigue los cambios del sistema mientras la preferencia sea «auto». */
export function watchSystemTheme() {
  globalThis.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => getThemePref() === 'auto' && applyTheme());
}

/**
 * Modo «lite» del paisaje: sin animaciones continuas (aurora, agua, témpanos que flotan). Se activa con «reducir
 * movimiento», con ahorro de datos o en equipos modestos (≤ 2 núcleos o ≤ 2 GB). Solo cambia el CSS (html.lite);
 * en el resto, html.live enciende esas animaciones justo después del primer pintado.
 */
export const isLite = ({ reducedMotion = false, saveData = false, cores = 8, memory = 8 } = {}) => reducedMotion || saveData || cores <= 2 || memory <= 2;

export function applyLite() {
  if (typeof document === 'undefined') return;
  const lite = isLite({
    reducedMotion: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    saveData: !!navigator.connection?.saveData,
    cores: navigator.hardwareConcurrency ?? 8,
    memory: navigator.deviceMemory ?? 8,
  });
  document.documentElement.classList.toggle('lite', lite);
  // Las animaciones continuas (témpanos que flotan, ondas, llama, aurora) arrancan después del primer pintado.
  if (!lite) requestAnimationFrame(() => setTimeout(() => document.documentElement.classList.add('live'), 200));
}
