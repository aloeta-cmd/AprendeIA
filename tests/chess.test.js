// Rigor del curso de ajedrez: cada posición y cada solución se comprueban con el motor de reglas.
import { describe, expect, it } from 'vitest';
import { validateFen } from 'chess.js';
import meta from '../src/content/courses/ajedrez/puzzles.json';
import { describeLine, forkAt, pinsFor, skewersFor } from '../src/chess/describe.js';
import { destsOf, game, lineText, matingMoves, materialOf, parseUci, piecesOf, playMove, puzzleStep, statusOf } from '../src/chess/rules.js';
import { TEXT } from '../src/chess/text.js';
import { trackPieces } from '../src/chess/track.js';
import { pickSeries, rate, recordOf, SERIES, START } from '../src/chess/training.js';
import { CHESS_TYPES } from '../src/content/types.js';
import { checkAnswer } from '../src/lib/checker.js';
import { initialState, migrate } from '../src/lib/progress.js';
import { applyAnswer } from '../src/lib/session.js';
import { PUZZLE_SETS } from '../scripts/puzzle-sets.mjs';
import { kpkBest, kpkWins, rankMoves } from './helpers/chess-solve.js';
import { courseMetas, lessonsOf } from './helpers/content.js';

const pools = Object.fromEntries(
  Object.entries(import.meta.glob('../src/content/courses/ajedrez/puzzles/*.json', { eager: true, import: 'default' })).map(([f, rows]) => [
    f.split('/').pop().replace('.json', ''),
    rows,
  ]),
);
const steps = lessonsOf('es', 'ajedrez').flatMap((l) => l.steps);
const ofType = (type) => steps.filter((s) => s.type === type).map((s) => [s.id, s]);
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Juega una línea completa; falla si alguna jugada es ilegal. */
function run(fen, line) {
  const g = game(fen);
  for (const u of line.split(' ')) g.move(parseUci(u));
  return g;
}
/** Con los dos reyes, la posición tiene que ser válida y el bando que no mueve no puede estar en jaque. */
function checkPosition(fen) {
  const kings = Object.values(piecesOf(fen)).filter((p) => p.type === 'k').length;
  if (kings < 2) return; // diagramas de una sola pieza
  expect(validateFen(fen).ok, validateFen(fen).error).toBe(true);
  const other = fen.replace(/ ([wb]) /, (_, t) => ` ${t === 'w' ? 'b' : 'w'} `).replace(/ ([KQkq-]+) (\S+) /, ' - - ');
  expect(game(other).isCheck(), 'el rival no puede estar ya en jaque').toBe(false);
}

describe('reglas', () => {
  it('jugadas especiales: enroque, al paso y coronación', () => {
    expect(destsOf(game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1')).toEqual(['c1', 'd1', 'd2', 'e2', 'f1', 'f2', 'g1']);
    expect(destsOf(game('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2'), 'e5')).toEqual(['d6', 'e6']);
    expect(run('7k/P7/6K1/8/8/8/8/8 w - - 0 1', 'a7a8n').isCheckmate()).toBe(false);
  });
  it('estados y material', () => {
    expect(statusOf('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).toBe('stalemate');
    expect(statusOf(START_FEN)).toBe('none');
    expect(materialOf(START_FEN)).toBe(0);
    expect(materialOf('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'b')).toBe(-9);
  });
  it('notación en español e inglés', () => {
    const [fen, line] = ['6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8'];
    expect(lineText(fen, line)).toBe('1. Td8#');
    expect(lineText(fen, line, 'en')).toBe('1. Rd8#');
    expect(lineText('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'd8h4')).toBe('2… Dh4#');
  });
  it('jugar una línea: respuesta del rival, fallo, alternativa y cualquier mate', () => {
    const two = { line: 'b5b7 f7g8 a6a8' };
    const fen = '8/5k2/R7/1R6/8/8/8/6K1 w - - 0 1';
    const first = playMove(two, 0, fen, 'b5b7');
    expect(first).toMatchObject({ legal: true, ok: true, done: false, reply: 'f7g8' });
    expect(playMove(two, 0, fen, 'g1g2')).toMatchObject({ legal: true, ok: false, done: true });
    expect(playMove(two, 0, fen, 'b5c6')).toMatchObject({ legal: false });
    const promo = { line: 'a7a8q' };
    expect(playMove(promo, 0, '7k/P7/6K1/8/8/8/8/8 w - - 0 1', 'a7a8r').ok, 'otro mate también vale').toBe(true);
    const alt = { line: 'e4c5', accept: ['e4c3'] };
    expect(playMove(alt, 0, '4k3/1p3ppp/8/8/q3N3/8/PP3PPP/4R1K1 w - - 0 1', 'e4c3').ok).toBe(true);
  });
  it('la animación conserva la identidad de cada pieza', () => {
    const a = trackPieces([], START_FEN);
    const g = game(START_FEN);
    g.move('e4');
    const b = trackPieces(a, g.fen());
    expect(b.map((p) => p.id)).toEqual(a.map((p) => p.id));
    expect(b.find((p) => p.id === a.find((x) => x.sq === 'e2').id).sq).toBe('e4');
    const c = trackPieces(trackPieces([], 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), run('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1').fen());
    expect(new Set(c.map((p) => p.sq)).size).toBe(6);
  });
});

describe('finales de rey y peón (análisis completo)', () => {
  it.each([
    ['8/8/4k3/8/4K3/4P3/8/8 b - - 0 1', true],
    ['8/8/4k3/8/4K3/4P3/8/8 w - - 0 1', false],
    ['7k/8/8/8/8/8/P7/K7 w - - 0 1', true],
    ['k7/8/1K6/P7/8/8/8/8 w - - 0 1', false],
    ['3k4/8/3K4/3P4/8/8/8/8 w - - 0 1', true],
    ['3k4/8/3K4/3P4/8/8/8/8 b - - 0 1', true],
    ['4k3/4P3/4K3/8/8/8/8/8 b - - 0 1', false],
  ])('%s → ganan las blancas: %s', (fen, wins) => expect(kpkWins(fen)).toBe(wins));
  it('las afirmaciones de la unidad de finales son ciertas', () => {
    const claims = { ajeu6l1e2: false, ajeu6l1e3: true, ajeu6l3e1: true, ajeu6l3e4: false }; // ¿ganan las blancas?
    for (const [id, wins] of Object.entries(claims)) {
      const s = steps.find((x) => x.id === id);
      expect(s.type, id).toBe('tf');
      expect(kpkWins(s.board.fen), id).toBe(wins);
    }
    const plan = steps.find((x) => x.id === 'ajeu6l3e3');
    expect(kpkBest(plan.fen)).toEqual({ result: 'win', moves: ['d4d5'] });
  });
});

describe('contenido del curso', () => {
  it('cubre seis unidades y usa todos los tipos de ejercicio con tablero', () => {
    expect(courseMetas.ajedrez.units).toHaveLength(6);
    for (const t of CHESS_TYPES) expect(ofType(t).length, t).toBeGreaterThanOrEqual(5);
  });
  it.each(steps.filter((s) => s.fen || s.board).map((s) => [s.id, s]))('%s: posición legal', (_, s) => {
    checkPosition(s.fen ?? s.board.fen);
    const map = piecesOf(s.fen ?? s.board.fen);
    if (s.type === 'plan')
      for (const [from] of s.arrows.map((a) => a[0]).filter(Boolean)) expect(map[from]?.color, `flecha desde ${from}`).toBe(s.fen.split(' ')[1]);
  });
  it.each(ofType('dests'))('%s: casillas correctas', (_, s) => {
    expect(piecesOf(s.fen)[s.piece].color).toBe(s.fen.split(' ')[1]);
    expect([...s.answer].sort()).toEqual(destsOf(game(s.fen), s.piece));
    expect(checkAnswer(s, { squares: [...s.answer].reverse() })).toBe(true);
    expect(checkAnswer(s, { squares: s.answer.slice(1) })).toBe(false);
  });
  it.each(ofType('status'))('%s: estado correcto', (_, s) => {
    expect(s.answer).toBe(statusOf(s.fen));
    expect(checkAnswer(s, { pick: s.answer })).toBe(true);
  });
  it.each(ofType('material'))('%s: cuenta correcta', (_, s) => {
    expect(s.answer).toBe(materialOf(s.fen));
    expect(checkAnswer(s, { side: s.answer > 0 ? 'w' : s.answer < 0 ? 'b' : '=', by: Math.abs(s.answer) })).toBe(true);
    expect(checkAnswer(s, { side: 'w', by: Math.abs(s.answer) + 1 })).toBe(false);
  });
  it.each(ofType('plan'))('%s: cada opción tiene sus flechas', (_, s) => {
    expect(s.arrows).toHaveLength(s.options.length);
    // La primera flecha de cada opción es una jugada legal.
    for (const [a] of s.arrows) if (a) expect(destsOf(game(s.fen), a[0]), a.join('→')).toContain(a[1]);
  });
  it.each(ofType('line'))(
    '%s: solución correcta y única (o con alternativas aceptadas)',
    (_, s) => {
      const end = run(s.fen, s.line);
      const line = s.line.split(' ');
      const n = (line.length + 1) / 2;
      const good = [line[0], ...(line.length === 1 ? (s.accept ?? []) : [])].sort();
      expect(s.goal || s.source, 'declara cómo se comprueba').toBeTruthy();
      if (s.goal === 'mate' || PUZZLE_SETS[s.set]?.mate) {
        expect(end.isCheckmate()).toBe(true);
        if (n > 1) expect(matingMoves(s.fen, n)).toEqual([line[0]]);
      } else expect(end.isCheckmate()).toBe(false);
      if (s.goal === 'kpk') expect(kpkBest(s.fen).moves.sort()).toEqual(good);
      if (s.goal === 'gain') {
        const r = rankMoves(s.fen, 2);
        const top = r.filter(([, v]) => r[0][1] - v < 1).map(([m]) => m);
        expect(top.sort(), 'ninguna otra jugada gana lo mismo').toEqual(good);
      }
    },
    30000,
  );
  it('los puzzles de las lecciones no se repiten en las series sueltas', () => {
    const inLessons = steps.filter((s) => s.source).map((s) => s.source);
    expect(new Set(inLessons).size).toBe(inLessons.length);
    const loose = new Set(Object.values(pools).flatMap((rows) => rows.map((r) => r[0])));
    expect(inLessons.filter((id) => loose.has(id))).toEqual([]);
  });
});

describe('puzzles de Lichess', () => {
  it('la fuente está citada y cada conjunto existe', () => {
    expect(meta.license).toBe('CC0-1.0');
    expect(meta.sets.map((s) => s.id).sort()).toEqual(Object.keys(pools).sort());
    for (const s of meta.sets) expect(courseMetas.ajedrez.units.map((u) => u.id)).toContain(s.unit);
    const ids = Object.values(pools).flatMap((rows) => rows.map((r) => r[0]));
    expect(new Set(ids).size, 'sin repetidos').toBe(ids.length);
  });
  it.each(Object.entries(pools))(
    '%s: posiciones legales, soluciones verificadas y nivel 600–1600',
    (set, rows) => {
      expect(rows.length).toBeGreaterThanOrEqual(100);
      const rule = PUZZLE_SETS[set];
      for (const [id, fen, last, line, rating] of rows) {
        checkPosition(fen);
        expect(rating >= 600 && rating <= 1600, id).toBe(true);
        expect(piecesOf(fen)[last.slice(2, 4)]?.color, `${id}: la última jugada es del rival`).toBe(fen.split(' ')[1] === 'w' ? 'b' : 'w');
        const end = run(fen, line);
        const n = (line.split(' ').length + 1) / 2;
        expect(Number.isInteger(n) && n <= 3, id).toBe(true);
        expect(end.isCheckmate(), id).toBe(!!rule.mate);
        if (rule.mate && n > 1) expect(matingMoves(fen, n), id).toEqual([line.split(' ')[0]]);
        const me = fen.split(' ')[1];
        if (rule.gain) expect(materialOf(end.fen(), me) - materialOf(fen, me), id).toBeGreaterThanOrEqual(rule.gain);
      }
    },
    60000,
  );
});

describe('explicaciones generadas', () => {
  it('reconocen horquilla, clavada y pincho', () => {
    expect(forkAt(game('r3k3/ppN2ppp/8/8/8/8/PP3PPP/6K1 b - - 0 1'), 'c7').map((t) => t.sq)).toEqual(['e8', 'a8']);
    expect(pinsFor(piecesOf('4k3/4n3/8/8/8/8/4R3/4K3 b - - 0 1'), 'w')[0].front.sq).toBe('e7');
    expect(skewersFor(piecesOf('4q3/8/8/4k3/8/8/8/4R1K1 b - - 0 1'), 'w')[0].behind.sq).toBe('e8');
  });
  it('ningún texto queda con variables sin sustituir ni contracciones mal hechas', () => {
    for (const [set, rows] of Object.entries(pools))
      for (const r of rows)
        for (const loc of ['es', 'en']) {
          const txt = describeLine(puzzleStep(set, r), loc, meta.sets.find((x) => x.id === set).tip?.[loc]);
          expect(txt, r[0]).not.toMatch(/[{}]|undefined|\bde el\b|\ba el\b/);
          expect(txt.length).toBeGreaterThan(15);
        }
  }, 60000);
  it('los textos en inglés y en español tienen las mismas claves', () => {
    const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${p}${k}.`) : p + k));
    expect(keys(TEXT.en)).toEqual(keys(TEXT.es));
  });
});

describe('entrenamiento y repaso', () => {
  const rows = pools.horquilla;
  it('la serie se ajusta al nivel y no repite puzzles vistos', () => {
    const rec = recordOf({}, 'horquilla');
    expect(rec.r).toBe(START);
    const a = pickSeries(rows, rec);
    expect(a).toHaveLength(SERIES);
    expect(a.map((r) => r[4])).toEqual(a.map((r) => r[4]).sort((x, y) => x - y));
    const b = pickSeries(rows, { ...rec, seen: a.map((r) => r[0]) });
    expect(b.some((r) => a.includes(r))).toBe(false);
    expect(pickSeries(rows, { ...rec, seen: rows.map((r) => r[0]) })).toHaveLength(SERIES);
    const hard = pickSeries(rows, { ...rec, r: 1500 });
    expect(hard[0][4]).toBeGreaterThan(a.at(-1)[4]);
  });
  it('el nivel sube al acertar, baja al fallar y no sube con pista', () => {
    const rec = { r: 1000, seen: [], ok: 0 };
    expect(rate(rec, 'a', 1200, { correct: true }).r).toBeGreaterThan(1020);
    expect(rate(rec, 'a', 800, { correct: false }).r).toBeLessThan(980);
    expect(rate(rec, 'a', 1000, { correct: true, hinted: true })).toEqual({ r: 1000, seen: ['a'], ok: 0 });
    expect(rate(rec, 'a', 1400, { correct: true, hinted: true }).r).toBe(1000);
    expect(rate({ ...rec, r: 600 }, 'a', 600, { correct: false }).r).toBe(600);
  });
  it('solo los puzzles fallados (o con pista) entran en el repaso espaciado', () => {
    const now = 1e12;
    const s = initialState(now);
    const id = 'pz-horquilla-abc';
    expect(applyAnswer(s, id, true, now, { review: true }).cards).toEqual({});
    const failed = applyAnswer(s, id, false, now, { review: true });
    expect(failed.cards[id]).toMatchObject({ box: 0, due: now, lapses: 1 });
    expect(failed.hearts).toEqual(s.hearts);
    expect(applyAnswer(failed, id, true, now, { review: true }).cards[id].box).toBe(1);
    expect(applyAnswer(s, id, true, now, { review: true, hinted: true }).cards[id]).toMatchObject({ box: 1, due: now + 864e5 });
    // En las lecciones, los aciertos sí cuentan (dominio de la unidad).
    expect(applyAnswer(s, 'ajeu3l2e1', true, now).cards.ajeu3l2e1.box).toBe(2);
  });
  it('un progreso guardado antes del curso sigue siendo válido', () => {
    const { puzzles, ...old } = initialState(1);
    expect(puzzles).toEqual({});
    expect(migrate(old).puzzles).toEqual({});
  });
});
