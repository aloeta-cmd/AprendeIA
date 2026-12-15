// Motor de ajedrez con un worker simulado: protocolo, niveles, valoración, explicaciones y partida.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ENGINE } from '../src/chess/engine/build.js';
import { evalText, explainReview, hangs, settle } from '../src/chess/engine/explain.js';
import { countGrades, gradeOf, keyMistakes, reviewMove, winPct } from '../src/chess/engine/judge.js';
import { LEVELS, botMove, pickLoose } from '../src/chess/engine/levels.js';
import { Engine, MATE, isMate, mateIn, parseInfo } from '../src/chess/engine/uci.js';
import { hintArrows, hintMarks } from '../src/chess/hints.js';
import { outcomeOf, replay } from '../src/chess/match.js';

/** Worker simulado: `answers` recibe la orden «go…» y la posición, y devuelve las líneas del motor. */
function mock(answers) {
  const w = {
    sent: [],
    closed: false,
    terminate: () => (w.closed = true),
    postMessage(cmd) {
      w.sent.push(cmd);
      if (cmd.startsWith('position')) w.position = cmd;
      const out = cmd === 'uci' ? ['id name Falso', 'uciok'] : cmd.startsWith('go') ? answers(cmd, w.position) : [];
      setTimeout(() => out.forEach((data) => w.onmessage({ data })), 0);
    },
  };
  return w;
}
const info = (i, score, pv) => `info depth 10 seldepth 12 multipv ${i} score ${score} nodes 10 nps 1 time 1 pv ${pv}`;

describe('archivos del motor', () => {
  it.each(['js', 'wasm'])('%s es exactamente la versión fijada', (k) => {
    const hash = createHash('sha256')
      .update(readFileSync(new URL(`../public/${ENGINE[k].path}`, import.meta.url)))
      .digest('base64');
    expect(`sha256-${hash}`).toBe(ENGINE[k].integrity);
  });
  it('lleva al lado su licencia', () => {
    expect(readFileSync(new URL('../public/motor/19.0.2/COPYING.txt', import.meta.url), 'utf8')).toContain('GNU GENERAL PUBLIC LICENSE');
  });
});

describe('protocolo UCI', () => {
  it('lee puntuaciones y mates, e ignora cotas', () => {
    expect(parseInfo(info(2, 'cp -35', 'e7e5 g1f3'))).toEqual({ pv: 2, depth: 10, score: -35, moves: ['e7e5', 'g1f3'] });
    expect(parseInfo(info(1, 'mate 3', 'a1a8')).score).toBe(MATE - 3);
    expect(parseInfo(info(1, 'mate -2', 'a1a8')).score).toBe(-MATE + 2);
    expect(parseInfo(info(1, 'cp -119 upperbound', 'a1a8'))).toBeNull();
    expect(parseInfo('info string hola')).toBeNull();
    expect([isMate(MATE - 3), mateIn(-MATE + 2), isMate(900)]).toEqual([true, 2, false]);
  });
  it('atiende las búsquedas de una en una y en orden', async () => {
    let busy = false;
    const w = mock((cmd) => {
      expect(busy).toBe(false);
      busy = true;
      setTimeout(() => (busy = false), 0);
      const move = cmd.includes('nodes 1') ? 'e2e4' : 'd2d4';
      return [info(1, 'cp 20', move), `bestmove ${move}`];
    });
    const e = new Engine(w);
    const [a, b] = await Promise.all([e.search({ nodes: 1 }), e.search({ nodes: 2 })]);
    expect([a.best, b.best]).toEqual(['e2e4', 'd2d4']);
  });
  it('si el worker falla, rechaza en vez de quedarse esperando', async () => {
    const w = mock(() => []);
    const e = new Engine(w);
    const p = e.search({ nodes: 1 });
    setTimeout(() => w.onerror({ message: 'roto' }), 20);
    await expect(p).rejects.toThrow('roto');
    await expect(e.search({ nodes: 1 })).rejects.toThrow('roto');
    expect(w.closed).toBe(true);
  });
});

describe('niveles', () => {
  it('van de 1 a 6, y solo los bajos eligen jugadas peores a propósito', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(LEVELS.filter((l) => l.loose).map((l) => l.id)).toEqual([1, 2]);
  });
  it('el sorteo prefiere las buenas, pero no siempre', () => {
    const lines = [
      { move: 'a', score: 100 },
      { move: 'b', score: 0 },
      { move: 'c', score: -900 },
    ];
    expect(pickLoose(lines, 100, () => 0)).toBe('a');
    expect(pickLoose(lines, 100, () => 0.9)).toBe('b');
    const n = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 1000; i++) n[pickLoose(lines, 100, () => (i + 0.5) / 1000)]++;
    expect(n.a).toBeGreaterThan(n.b);
    expect(n.c).toBeLessThan(5);
  });
  it('manda al motor el límite de fuerza de cada nivel', async () => {
    const w = mock(() => [info(1, 'cp 20', 'e2e4'), 'bestmove e2e4']);
    const e = new Engine(w);
    await botMove(e, [], 3);
    expect(w.sent).toContain('setoption name UCI_Elo value 1350');
    await botMove(e, ['e2e4', 'e7e5'], 6);
    expect(w.sent.at(-2)).toBe('position startpos moves e2e4 e7e5');
    expect(w.sent.filter((s) => s.includes('LimitStrength')).at(-1)).toContain('false');
  });
});

describe('¿fue buena mi jugada?', () => {
  it('clasifica por lo que baja la probabilidad de ganar', () => {
    expect(winPct(0)).toBe(50);
    expect([0, 3, 7, 12, 40].map(gradeOf)).toEqual(['excellent', 'good', 'inaccuracy', 'mistake', 'blunder']);
  });
  // Blancas: dama en d1 y peón en a2. Dd5 la deja a tiro de la torre negra.
  const FEN = '3r2k1/5ppp/8/8/8/8/P4PPP/3Q2K1 w - - 0 1';
  const eng = () =>
    new Engine(
      mock((cmd) =>
        cmd.includes('searchmoves')
          ? [info(1, 'cp -700', 'd1d5 d8d5'), 'bestmove d1d5']
          : [info(1, 'cp 900', 'd1d8'), info(2, 'cp 100', 'd1e2'), 'bestmove d1d8'],
      ),
    );
  it('mide la jugada contra la mejor', async () => {
    const r = await reviewMove(eng(), FEN, 'd1d5');
    expect(r.grade).toBe('blunder');
    expect(r.best.move).toBe('d1d8');
    const best = await reviewMove(eng(), FEN, 'd1d8');
    expect([best.grade, best.loss]).toEqual(['excellent', 0]);
  });
  it('dejar pasar un mate no es excelente', async () => {
    const e = new Engine(mock(() => [info(1, 'mate 1', 'd1d8'), info(2, 'cp 2000', 'd1e2'), 'bestmove d1d8']));
    expect((await reviewMove(e, '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', 'd1e2')).grade).toBe('good');
  });
  it('resume los errores clave, del peor al menos malo', () => {
    const r = [5, 60, 12, 20, 30].map((loss) => ({ loss, grade: gradeOf(loss) }));
    expect(keyMistakes(r).map((x) => x.loss)).toEqual([60, 30, 20]);
    expect(Object.fromEntries(countGrades(r))).toEqual({ excellent: 0, good: 0, inaccuracy: 1, mistake: 1, blunder: 3 });
  });
});

describe('explicaciones', () => {
  const rev = (fen, best, mine, only = false) => ({
    fen,
    uci: mine[1][0],
    only,
    best: { score: best[0], pv: best[1], move: best[1][0] },
    mine: { score: mine[0], pv: mine[1], move: mine[1][0] },
  });
  it('pieza que se captura sin respuesta', () => {
    const fen = '3r2k1/5ppp/8/8/8/8/P4PPP/3Q2K1 w - - 0 1';
    expect(hangs(fen, ['d1d5', 'd8d5', 'a2a3'])).toMatchObject({ type: 'q', sq: 'd5' });
    expect(explainReview(rev(fen, [900, ['d1d8']], [-700, ['d1d5', 'd8d5', 'a2a3']]), 'es')).toContain('Deja sin defensa la dama de d5: Txd5');
  });
  it('un cambio de piezas no es una pieza perdida', () => {
    const fen = '3r2k1/5ppp/8/8/8/4P3/P4PPP/3R2K1 w - - 0 1';
    expect(settle(fen, ['d1d8']).net).toBe(5);
    const trade = '3rr1k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1';
    expect(settle(trade, ['d1d8', 'e8d8']).net).toBe(0);
    // Línea cortada a mitad del cambio: la captura final aún se puede devolver, así que no se cuenta.
    expect(settle(trade, ['d1d8']).net).toBe(0);
  });
  it('mate permitido y mate que había', () => {
    const fen = '6k1/5ppp/8/8/8/8/r4PPP/3R2K1 w - - 0 1';
    const txt = explainReview(rev(fen, [MATE - 1, ['d1d8']], [-MATE + 1, ['d1b1', 'a2a1']]), 'es');
    expect(txt).toContain('Permite mate en 1');
    expect(txt).toContain('Había mate en 1: 1. Td8#');
  });
  it('sin hechos comprobables solo dice qué prefiere el motor', () => {
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(explainReview(rev(start, [30, ['e2e4', 'e7e5']], [-10, ['a2a3', 'e7e5']]), 'es')).toBe('El motor prefiere e4.');
    expect(explainReview(rev(start, [30, ['e2e4', 'e7e5']], [30, ['e2e4', 'e7e5']]), 'en')).toBe('It is the move the engine prefers.');
  });
  it('evaluación legible', () => {
    expect([130, -40, 0, -3, MATE - 3, -MATE + 2].map((s) => evalText(s, 'es'))).toEqual(['+1,3', '−0,4', '0,0', '0,0', 'M3', '−M2']);
  });
});

describe('pistas y partida', () => {
  it('pieza, luego casilla y luego flecha', () => {
    expect([0, 1, 2, 3].map((n) => [hintMarks(n, 'e2e4'), hintArrows(n, 'e2e4').length])).toEqual([
      [{}, 0],
      [{ e2: 'hint' }, 0],
      [{ e2: 'hint', e4: 'hintTo' }, 0],
      [{ e2: 'hint', e4: 'hintTo' }, 1],
    ]);
  });
  it('detecta el final y quién gana', () => {
    expect(outcomeOf(replay(['e2e4']), 'w')).toBeNull();
    const fool = replay(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect([outcomeOf(fool, 'w'), outcomeOf(fool, 'b')]).toEqual([
      { result: 'lose', why: 'mate' },
      { result: 'win', why: 'mate' },
    ]);
    const round = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    expect(outcomeOf(replay([...round, ...round]), 'w')).toEqual({ result: 'draw', why: 'repetition' });
  });
});
