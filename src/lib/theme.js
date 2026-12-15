// Tema visual: «auto» (sigue al sistema), «light» o «dark». Se aplica como data-theme en <html>.
// index.html lo fija antes del primer pintado (sin destello); aquí se mantiene al día y se cambia desde Perfil.
export const THEMES = ['auto', 'light', 'dark'];
export const THEME_KEY = 'aprendeia:theme';
const BAR = { light: '#f1f5fa', dark: '#0b1431' };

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
