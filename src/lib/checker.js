// Corrige cualquier tipo de ejercicio. Las respuestas siempre usan los índices ORIGINALES del
// contenido (la UI puede barajar la presentación, pero traduce antes de corregir).
import { simSolved } from './sims.js';

export const GRADED_TYPES = ['mc', 'tf', 'order', 'match', 'fill', 'classify', 'sim', 'spot'];

export function normalize(s) {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ');
}

const isIdentity = (arr, n) => Array.isArray(arr) && arr.length === n && arr.every((v, i) => v === i);

/**
 * @returns {boolean}
 */
export function checkAnswer(ex, response) {
  if (response === undefined || response === null) return false;
  switch (ex.type) {
    case 'mc':
      return response === ex.answer;
    case 'tf':
      return response === ex.answer;
    case 'order':
      // response: índices originales en el orden elegido
      return isIdentity(response, ex.items.length);
    case 'match':
      // response[i] = índice de la columna derecha emparejado con la izquierda i
      return isIdentity(response, ex.pairs.length);
    case 'fill': {
      const ok = [ex.answer, ...(ex.accept ?? [])].map(normalize);
      return ok.includes(normalize(response));
    }
    case 'classify':
      return (
        Array.isArray(response) &&
        response.length === ex.items.length &&
        ex.items.every((it, i) => response[i] === it.cat)
      );
    case 'sim':
      return simSolved(ex, response);
    case 'spot': {
      // response: índices de los fragmentos marcados como falsos
      const wrong = ex.segments.map((s, i) => (s.wrong ? i : -1)).filter((i) => i >= 0);
      return Array.isArray(response) && response.length === wrong.length && wrong.every((i) => response.includes(i));
    }
    default:
      return false;
  }
}

/** Respuesta correcta en texto, para mostrarla en la retroalimentación. */
export function correctAnswerText(ex) {
  switch (ex.type) {
    case 'mc':
      return ex.options[ex.answer];
    case 'tf':
      return ex.answer ? 'Verdadero' : 'Falso';
    case 'order':
      return ex.items.join(' → ');
    case 'match':
      return ex.pairs.map(([a, b]) => `${a} = ${b}`).join(' · ');
    case 'fill':
      return ex.answer;
    case 'spot':
      return ex.segments.filter((s) => s.wrong).map((s) => `«${s.text.trim()}»${s.why ? ` (${s.why})` : ''}`).join(' · ');
    case 'classify':
      return ex.categories
        .map((c, ci) => `${c}: ${ex.items.filter((it) => it.cat === ci).map((it) => it.text).join(', ')}`)
        .join(' · ');
    default:
      return '';
  }
}

/** Baraja determinista (Mulberry32) para que la misma semilla dé el mismo orden. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Devuelve una permutación de 0..n-1 que nunca es la identidad (si n > 1). */
export function shuffledIndices(n, seed) {
  const r = rng(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let tries = 0; tries < 10; tries++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    if (n < 2 || !isIdentity(idx, n)) return idx;
  }
  [idx[0], idx[1]] = [idx[1], idx[0]];
  return idx;
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
