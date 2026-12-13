// Idioma activo. Se elige en Perfil y se guarda aparte del progreso; cambiarlo recarga la app.
export const LOCALES = { es: 'Español', en: 'English' };
const KEY = 'aprendeia:locale';

export function getLocale() {
  try {
    const v = globalThis.localStorage?.getItem(KEY);
    if (v && v in LOCALES) return v;
  } catch {
    /* almacenamiento no disponible */
  }
  return 'es';
}

export function setLocale(l) {
  try {
    globalThis.localStorage?.setItem(KEY, l);
  } catch {
    /* sin almacenamiento: se queda en el idioma actual */
  }
}
