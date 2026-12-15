// Explica una jugada solo con lo que dicen el motor (puntuación y línea principal) y las reglas. Si no hay un hecho
// comprobable (mate, pieza capturada sin respuesta, material al final de la línea), se limita a decir qué prefiere el motor.
import { VALUE, game, lineText, materialOf, parseUci, sanEs } from '../rules.js';
import { c } from '../text.js';
import { isMate, mateIn } from './uci.js';

const MAX = 9; // medias jugadas de la línea que se miran

/**
 * Recorre la línea del motor y mide el material en el último momento tranquilo (ni captura pendiente ni recién hecha
 * que se pueda devolver). Devuelve { net, line }: puntos ganados o perdidos por quien empieza y la línea más corta que los muestra.
 */
export function settle(fen, pv) {
  const g = game(fen);
  const me = g.turn();
  const start = materialOf(fen, me);
  let out = { net: 0, line: [] };
  for (const [i, u] of pv.slice(0, MAX).entries()) {
    const m = g.move(parseUci(u));
    const next = pv[i + 1];
    const swap = (x) => x.captured || x.promotion;
    const pending = next
      ? swap(g.moves({ verbose: true }).find((x) => x.lan === next) ?? {})
      : swap(m) && g.moves({ verbose: true }).some((x) => x.to === m.to);
    if (pending) continue;
    const net = materialOf(g.fen(), me) - start;
    // Si el balance ya no cambia, las jugadas siguientes sobran en la explicación.
    if (!out.line.length || net !== out.net) out = { net, line: pv.slice(0, i + 1) };
  }
  return out;
}

/** Pieza propia (caballo o más) que el rival captura nada más jugar y que no se puede recapturar. */
export function hangs(fen, pv) {
  if (pv.length < 2) return null;
  const g = game(fen);
  const mine = g.move(parseUci(pv[0]));
  const taken = g.move(parseUci(pv[1]));
  if (!taken.captured || VALUE[taken.captured] < 3 || mine.captured) return null;
  if (g.moves({ verbose: true }).some((m) => m.to === taken.to)) return null;
  return { type: taken.captured, sq: taken.to, san: taken.san };
}

export function explainReview({ fen, uci, best, mine, only, grade }, loc) {
  const say = (k, v) => c(`eng.${k}`, v, loc);
  const line = (moves) => lineText(fen, moves.join(' '), loc);
  const name = (s) => (loc === 'en' ? s : sanEs(s));
  const san = (u) => name(game(fen).move(parseUci(u)).san);
  const g = game(fen);
  g.move(parseUci(uci));
  if (g.isCheckmate()) return c('why.mate', { san: san(uci) }, loc);

  const out = [];
  const top = best.move === uci;
  const after = settle(fen, mine.pv);
  const could = settle(fen, best.pv);
  if (only) out.push(say('only'));
  else if (top) out.push(say('top'));

  if (isMate(mine.score) && mine.score < 0) {
    if (top) out.push(say('lost', { n: mateIn(mine.score) }));
    else out.push(say('allowsMate', { n: mateIn(mine.score), line: line(mine.pv.slice(0, MAX)) }));
  } else if (isMate(mine.score)) out.push(say('mateComing', { n: mateIn(mine.score) }));
  else if (!top) {
    const h = after.net <= -2 && hangs(fen, mine.pv);
    if (h) out.push(say('hangs', { piece: c(`piece.${h.type}.the`, {}, loc), sq: h.sq, san: name(h.san) }));
    else if (after.net <= -2) out.push(say('loses', { n: -after.net, line: line(after.line) }));
  } else if (after.net >= 2) out.push(say('wins', { n: after.net, line: line(after.line) }));

  if (!top) {
    const v = { san: san(best.move), n: could.net, line: line(could.line) };
    if (isMate(best.score) && best.score > 0) {
      if (!isMate(mine.score) || mine.score < 0) out.push(say('missedMate', { ...v, n: mateIn(best.score), line: line(best.pv.slice(0, MAX)) }));
      else out.push(say('fasterMate', { ...v, n: mateIn(best.score) }));
    } else if (could.net >= 2 && could.net > after.net) out.push(say('missedGain', v));
    else out.push(say(grade === 'excellent' ? 'nearly' : 'prefers', v));
  }
  return out.join(' ').replace(/\bde el\b/g, 'del');
}

/** Evaluación legible: «+1,3», «−0,4» o «M3» (mate en 3). */
export function evalText(score, loc) {
  if (isMate(score)) return `${score < 0 ? '−' : ''}M${mateIn(score)}`;
  const n = Math.abs(score / 100).toFixed(1);
  return (n === '0.0' ? '' : score > 0 ? '+' : '−') + (loc === 'en' ? n : n.replace('.', ','));
}

/** Lo mismo, con los mates en palabras, para usar dentro de una frase. */
export const evalWords = (score, loc) => (isMate(score) ? c(score > 0 ? 'eng.mateFor' : 'eng.mateAgainst', { n: mateIn(score) }, loc) : evalText(score, loc));
