// Traducciones de la interfaz. Los textos viven en JSON por idioma (src/i18n/<idioma>.json).
// t('clave.anidada', { n: 3 }) → texto con {variables} sustituidas.
// Plurales: si existen «clave.one» y «clave.other», se elige según vars.n.
import es from './es.json';
import en from './en.json';
import { getLocale } from './locale.js';
import brand from 'virtual:brand';

export const MESSAGES = { es, en };
export const lang = getLocale() in MESSAGES ? getLocale() : 'es';

const lookup = (dict, key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), dict);

export function translate(dict, key, vars = {}) {
  let msg = lookup(dict, key);
  if (msg && typeof msg === 'object' && 'other' in msg) msg = vars.n === 1 && 'one' in msg ? msg.one : msg.other;
  if (typeof msg !== 'string') {
    // Reserva: español; y si tampoco existe, la propia clave (visible en desarrollo y en las pruebas).
    const fb = dict === es ? undefined : lookup(es, key);
    if (fb !== undefined) return translate(es, key, vars);
    return key;
  }
  // {brand} y {mascot} salen de brand.config.json: la marca se cambia sin tocar los textos.
  const all = { brand: brand.name, mascot: brand.mascot, ...vars };
  return msg.replace(/\{(\w+)\}/g, (_, k) => (k in all ? String(all[k]) : `{${k}}`));
}

export const BRAND = brand;
export const t = (key, vars) => translate(MESSAGES[lang], key, vars);
/** Número con el formato del idioma activo. */
export const fmtNum = (v, opts) => Number(v).toLocaleString(lang, opts);
/** Porcentaje con el formato del idioma activo: 0.98 → «98 %» (es) o «98%» (en). */
export const fmtPct = (p, digits = 0) => Number(p).toLocaleString(lang, { style: 'percent', maximumFractionDigits: digits });
/** Cita breve con las comillas del idioma activo. */
export const quote = (text) => t('fmt.quote', { text });
