// Cliente UCI sobre un Web Worker (o cualquier objeto con postMessage/onmessage). Sin interfaz ni descargas.
// Las búsquedas van en cola y siempre con un límite de nodos o profundidad: la build de un solo hilo no atiende
// mensajes mientras calcula, así que no se puede contar con «stop».

/** Un mate en n vale MATE − n (o −MATE + n si te lo dan): así todo se compara con un solo número. */
export const MATE = 100000;
export const isMate = (score) => Math.abs(score) > MATE - 1000;
export const mateIn = (score) => MATE - Math.abs(score);

/** «info … multipv 1 score cp 21 … pv e2e4 e7e5» → { pv: 1, depth, score, moves } (null si no sirve). */
export function parseInfo(line) {
  const m = /^info .*?\bdepth (\d+) .*?\bmultipv (\d+) score (cp|mate) (-?\d+)\b(?! (?:upper|lower)bound).*? pv (.+)$/.exec(line);
  if (!m) return null;
  const n = Number(m[4]);
  const score = m[3] === 'cp' ? n : n > 0 ? MATE - n : -MATE - n;
  return { pv: Number(m[2]), depth: Number(m[1]), score, moves: m[5].trim().split(/\s+/) };
}

export class Engine {
  constructor(worker, { initMs = 30000 } = {}) {
    this.worker = worker;
    this.wait = null;
    this.dead = null;
    worker.onmessage = (e) => typeof e.data === 'string' && e.data.split('\n').forEach((l) => this.wait?.line(l));
    worker.onerror = (e) => this.close(new Error(e?.message || 'el motor falló'));
    this.tail = this.ask(['uci'], 'uciok', undefined, initMs);
  }

  close(why = new Error('motor cerrado')) {
    this.dead = why;
    this.worker.terminate?.();
    this.wait?.fail(why);
  }

  ask(commands, end, each, ms = 60000) {
    if (this.dead) return Promise.reject(this.dead);
    return new Promise((ok, ko) => {
      const timer = setTimeout(() => this.close(new Error('el motor no responde')), ms);
      const done = (f) => (x) => {
        clearTimeout(timer);
        this.wait = null;
        f(x);
      };
      this.wait = {
        line: (l) => (l.startsWith(end) ? done(ok)(l) : each?.(l)),
        fail: done(ko),
      };
      for (const cmd of commands) this.worker.postMessage(cmd);
    });
  }

  /**
   * Analiza una posición. Devuelve { best, lines: [{ move, score, pv }] } desde el punto de vista de quien mueve.
   * @param {{ fen?: string, moves?: string[], nodes?: number, depth?: number, multipv?: number, only?: string[], elo?: number, skill?: number }} q
   */
  search({ fen, moves = [], nodes, depth, multipv = 1, only, elo, skill = 20 }) {
    const run = async () => {
      const lines = [];
      const limits = [depth && `depth ${depth}`, nodes && `nodes ${nodes}`].filter(Boolean).join(' ') || 'depth 12';
      const end = await this.ask(
        [
          `setoption name MultiPV value ${multipv}`,
          `setoption name UCI_LimitStrength value ${!!elo}`,
          ...(elo ? [`setoption name UCI_Elo value ${elo}`] : [`setoption name Skill Level value ${skill}`]),
          `position ${fen ? `fen ${fen}` : 'startpos'}${moves.length ? ` moves ${moves.join(' ')}` : ''}`,
          `go ${limits}${only ? ` searchmoves ${only.join(' ')}` : ''}`,
        ],
        'bestmove',
        (l) => {
          const i = parseInfo(l);
          if (i) lines[i.pv - 1] = { move: i.moves[0], score: i.score, pv: i.moves };
        },
      );
      return { best: end.split(' ')[1], lines: lines.filter(Boolean) };
    };
    // Cada búsqueda espera a la anterior; si una falla, las siguientes lo intentan igual.
    const out = this.tail.then(run);
    this.tail = out.catch(() => {});
    if (this.dead) return Promise.reject(this.dead);
    return out;
  }
}
