// Explica una solución a partir de lo que de verdad ocurre en el tablero (geometría + reglas), sin frases genéricas.
import { FILES, VALUE, game, materialOf, parseUci, piecesOf, sanEs } from './rules.js';
import { c } from './text.js';

const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; // prettier-ignore
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // prettier-ignore
const JUMP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]; // prettier-ignore
const SLIDES = { b: DIAG, r: ORTH, q: [...DIAG, ...ORTH] };
const at = (sq, [dx, dy], n = 1) => {
  const f = FILES[FILES.indexOf(sq[0]) + dx * n];
  const r = Number(sq[1]) + dy * n;
  return f && r >= 1 && r <= 8 ? f + r : null;
};

/** Piezas que hay en una dirección, de la más cercana a la más lejana. */
function ray(map, sq, dir) {
  const out = [];
  for (let n = 1, s; (s = at(sq, dir, n)); n++) if (map[s]) out.push({ sq: s, ...map[s] });
  return out;
}

/** Piezas enemigas que ataca la pieza de `sq`. */
export function targetsOf(map, sq) {
  const p = map[sq];
  if (!p) return [];
  let hit;
  if (SLIDES[p.type]) hit = SLIDES[p.type].map((d) => ray(map, sq, d)[0]);
  else {
    const steps = p.type === 'n' ? JUMP : p.type === 'k' ? SLIDES.q : [-1, 1].map((x) => [x, p.color === 'w' ? 1 : -1]);
    hit = steps.map((d) => at(sq, d)).map((s) => s && map[s] && { sq: s, ...map[s] });
  }
  return hit.filter((t) => t && t.color !== p.color);
}

/** Líneas «pieza propia de largo alcance → enemigo → enemigo». */
function lines(map, color) {
  return Object.entries(map)
    .filter(([, p]) => p.color === color && SLIDES[p.type])
    .flatMap(([sq, p]) => SLIDES[p.type].map((d) => ({ slider: { sq, ...p }, hits: ray(map, sq, d) })))
    .filter(({ hits }) => hits.length > 1 && hits[0].color !== color && hits[1].color !== color)
    .map(({ slider, hits: [front, behind] }) => ({ slider, front, behind }));
}
const worth = (p) => (p.type === 'k' ? 100 : VALUE[p.type]);

/** Horquilla: la pieza movida ataca a la vez al menos dos objetivos (el rey, algo más valioso o algo sin defensa). */
export function forkAt(g, sq) {
  const map = piecesOf(g.fen());
  const me = map[sq];
  if (!me) return null;
  const good = targetsOf(map, sq)
    .filter((t) => worth(t) > worth(me) || (t.type !== 'p' && !g.isAttacked(t.sq, t.color)))
    .sort((a, b) => worth(b) - worth(a));
  return good.length > 1 ? good.slice(0, 2) : null;
}
export const pinsFor = (map, color) => lines(map, color).filter((l) => worth(l.behind) > worth(l.front) && l.front.type !== 'p');
export const skewersFor = (map, color) => lines(map, color).filter((l) => worth(l.front) > worth(l.behind) && l.behind.type !== 'p');

/** Frase(s) que explican por qué funciona la línea `line` desde `fen`, según el tema. */
export function describeLine({ fen, line, set }, loc, tip = '') {
  const say = (k, v) => c(`why.${k}`, v, loc);
  const the = (p) => say('at', { piece: c(`piece.${p.type}.the`, {}, loc), sq: p.sq });
  const g = game(fen);
  const me = g.turn();
  const start = materialOf(fen, me);
  const moves = line.split(' ');
  const out = [];
  let theme = null;
  for (const [i, u] of moves.entries()) {
    const before = piecesOf(g.fen());
    const m = g.move(parseUci(u));
    if (i % 2) continue;
    const san = loc === 'en' ? m.san : sanEs(m.san);
    const map = piecesOf(g.fen());
    const piece = c(`piece.${map[m.to].type}.the`, {}, loc);
    if (g.isCheckmate()) {
      out.push(say('mate', { san }));
      continue;
    }
    if (moves.length > 1 && i === 0 && /mate|pasillo/.test(set)) out.push(say(g.moves().length === 1 ? 'forced' : 'forcedAny', { san }));
    if (theme) continue;
    if (set === 'horquilla') {
      const f = forkAt(g, m.to);
      if (f) theme = say('fork', { san, piece, a: the(f[0]), b: the(f[1]) });
    } else if (set === 'clavada') {
      // Mejor la clavada de una pieza que la línea llega a capturar.
      const pins = [...pinsFor(map, me), ...pinsFor(before, me)];
      const pin = pins.find((x) => moves.some((v, k) => k % 2 === 0 && v.slice(2, 4) === x.front.sq)) ?? pins[0];
      if (pin) theme = say('pin', { pinned: the(pin.front), behind: the(pin.behind) });
    } else if (set === 'pincho') {
      const s = skewersFor(map, me).find((l) => l.slider.sq === m.to);
      if (s) theme = say('skewer', { san, piece, front: the(s.front), behind: the(s.behind) });
    } else if (set === 'descubierto') {
      // Una pieza de largo alcance que no se movió ataca ahora algo que antes no veía.
      const opened = Object.entries(map)
        .filter(([sq, p]) => p.color === me && SLIDES[p.type] && sq !== m.to && before[sq])
        .flatMap(([sq, p]) => {
          const old = new Set(targetsOf(before, sq).map((x) => x.sq));
          return targetsOf(map, sq)
            .filter((x) => !old.has(x.sq) && x.type !== 'p')
            .map((target) => ({ slider: { sq, ...p }, target }));
        })
        .sort((a, b) => worth(b.target) - worth(a.target))[0];
      if (opened) theme = say('discovered', { san, slider: the(opened.slider), target: the(opened.target) });
    }
  }
  if (theme) out.push(theme);
  else if (tip) out.push(tip);
  const gain = materialOf(g.fen(), me) - start;
  if (!g.isCheckmate() && gain > 1) out.push(say('gain', { n: gain }));
  return out.join(' ').replace(/\bde el\b/g, 'del');
}
