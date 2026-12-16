// Corrige cualquier tipo de ejercicio. Las respuestas siempre usan los índices ORIGINALES del
// contenido (la UI puede barajar la presentación, pero traduce antes de corregir).
import { simSolved } from './sims.js';

export { GRADED_TYPES } from '../content/types.js';
import { t } from '../i18n/index.js';

export function normalize(s) {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ');
}

const isIdentity = (arr, n) => Array.isArray(arr) && arr.length === n && arr.every((v, i) => v === i);

const sameSet = (a, b) => Array.isArray(a) && a.length === b.length && b.every((x) => a.includes(x));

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
      return Array.isArray(response) && response.length === ex.items.length && ex.items.every((it, i) => response[i] === it.cat);
    case 'sim':
      return simSolved(ex, response);
    case 'spot': {
      // response: índices de los fragmentos marcados como falsos
      const wrong = ex.segments.map((s, i) => (s.wrong ? i : -1)).filter((i) => i >= 0);
      return Array.isArray(response) && response.length === wrong.length && wrong.every((i) => response.includes(i));
    }
    case 'plan':
      return response === ex.answer;
    case 'dests':
      // response.squares: casillas marcadas, en cualquier orden
      return response.squares?.length === ex.answer.length && ex.answer.every((s) => response.squares.includes(s));
    case 'line':
      // Cada jugada ya se validó con las reglas al hacerla (src/chess/rules.js → playMove)
      return response.ok === true;
    case 'status':
      return response.pick === ex.answer;
    case 'material': {
      const diff = { w: 1, b: -1, '=': 0 }[response.side] * response.by;
      return diff === ex.answer || (diff === 0 && ex.answer === 0);
    }
    case 'candle':
      return ex.answer.includes(response.i);
    case 'level':
      return response.p >= ex.zone[0] && response.p <= ex.zone[1];
    case 'calc':
    case 'cost':
      return response.values.some((v) => Math.abs(v - ex.answer) <= (ex.tol ?? 0) + 1e-9);
    case 'policy': {
      const { actions, resource, condition = null } = ex.answer;
      return sameSet(response.actions, actions) && response.resource === resource && (response.condition ?? null) === condition;
    }
    case 'vpc':
      return ex.items.every((it, i) => response.at[i] === it.zone);
    case 'tfplan':
      return ex.ask === 'count' ? ex.answer.every((n, i) => response.counts?.[i] === n) : sameSet(response.picks, ex.answer);
    default:
      return false;
  }
}

/** Respuesta correcta en texto, para mostrarla en la retroalimentación. Los ejercicios con tablero la traen en la respuesta. */
export function correctAnswerText(ex, response) {
  switch (ex.type) {
    case 'mc':
      return ex.options[ex.answer];
    case 'tf':
      return ex.answer ? t('ex.true') : t('ex.false');
    case 'order':
      return ex.items.join(' → ');
    case 'match':
      return ex.pairs.map(([a, b]) => `${a} = ${b}`).join(' · ');
    case 'fill':
      return ex.answer;
    case 'spot':
      return ex.segments
        .filter((s) => s.wrong)
        .map((s) => `«${s.text.trim()}»${s.why ? ` (${s.why})` : ''}`)
        .join(' · ');
    case 'classify':
      return ex.categories
        .map(
          (c, ci) =>
            `${c}: ${ex.items
              .filter((it) => it.cat === ci)
              .map((it) => it.text)
              .join(', ')}`,
        )
        .join(' · ');
    case 'plan':
      return ex.options[ex.answer];
    default:
      return response?.solution ?? '';
  }
}

import { rng } from './random.js';
export { rng };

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
