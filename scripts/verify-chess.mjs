// Mantenimiento (no corre en CI): comprueba con Stockfish nativo cada puzzle y cada posición de las lecciones de ajedrez.
//   node scripts/verify-chess.mjs analizar <cache.jsonl> [procesos]   analiza lo que falte (se puede interrumpir y reanudar)
//   node scripts/verify-chess.mjs control                              comprueba que el control detecta soluciones falsas
//   node scripts/verify-chess.mjs informe <cache.jsonl> [--retirar]   cifras para docs/verificacion-ajedrez.md; con --retirar quita los dudosos
// Motor: `stockfish` del PATH o la variable STOCKFISH.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { game, parseUci } from '../src/chess/rules.js';

const DEPTH = 20;
const RECHECK = 26;
const GAP = 150; // centipeones de ventaja sobre la segunda jugada
const CLOSE = 50; // margen para ideas, planes y alternativas aceptadas
const MATE = 100000;
const WORST = ['ajeu4l3e4']; // preguntas que piden el plan malo: la respuesta debe ser la que peor puntúa
const DIR = new URL('../src/content/courses/ajedrez/', import.meta.url);
const RETIRED = new URL('./puzzles-retirados.json', import.meta.url);
const json = (u) => JSON.parse(readFileSync(u, 'utf8'));

/** Motor UCI en un proceso aparte. */
function engine() {
  const p = spawn(process.env.STOCKFISH ?? 'stockfish', { stdio: ['pipe', 'pipe', 'ignore'] });
  p.on('error', (e) => {
    console.error(`No se pudo usar Stockfish: ${e.message}`);
    process.exit(1);
  });
  let name = '';
  let buf = '';
  let onLine = () => {};
  p.stdout.on('data', (d) => {
    const parts = (buf + d).split('\n');
    buf = parts.pop();
    for (const l of parts) {
      if (l.startsWith('id name ')) name = l.slice(8).trim();
      onLine(l);
    }
  });
  const send = (s) => p.stdin.write(s + '\n');
  const until = (word, each = () => {}) =>
    new Promise((ok) => {
      onLine = (l) => {
        each(l);
        if (l.startsWith(word)) ok(l);
      };
    });
  return {
    async start() {
      send('uci');
      await until('uciok');
      send('setoption name Hash value 128');
      return name;
    },
    /** Mejores jugadas [{ move, cp }] desde el punto de vista de quien mueve; los mates valen ±(100000 − jugadas). */
    async go(fen, { depth, pv = 2, only }) {
      send('ucinewgame');
      send(`setoption name MultiPV value ${pv}`);
      send('isready');
      await until('readyok');
      const found = [];
      send(`position fen ${fen}`);
      send(`go depth ${depth}${only ? ' searchmoves ' + only.join(' ') : ''}`);
      await until('bestmove', (l) => {
        const m = /depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+)\b(?! (?:upper|lower)bound).* pv (\S+)/.exec(l);
        if (!m) return;
        const n = Number(m[4]);
        found[m[2] - 1] = { move: m[5], cp: m[3] === 'cp' ? n : n > 0 ? MATE - n : -MATE - n };
      });
      return found;
    },
    stop: () => p.kill(),
  };
}

/** Todo lo que hay que comprobar, con un id estable por posición. */
function jobs() {
  const out = [];
  const line = (id, kind, ex) => {
    const g = game(ex.fen);
    const moves = ex.line.split(' ');
    const plies = [];
    moves.forEach((u, i) => {
      const fen = g.fen();
      g.move(parseUci(u));
      if (i % 2 === 0)
        plies.push({ fen, sol: u, mates: g.isCheckmate(), left: (moves.length - i + 1) / 2, accept: i === moves.length - 1 ? (ex.accept ?? []) : [] });
    });
    out.push({ id, kind, plies });
  };
  for (const s of json(new URL('puzzles.json', DIR)).sets)
    for (const [pid, fen, , l] of json(new URL(`puzzles/${s.id}.json`, DIR)))
      line(`pz-${s.id}-${pid}`, /^mate|pasillo/.test(s.id) ? 'mate' : 'puzzle', { fen, line: l });
  for (const f of readdirSync(new URL('es/units/', DIR)).sort())
    for (const les of json(new URL(`es/units/${f}`, DIR)).lessons)
      for (const s of les.steps) {
        if (s.type === 'line') line(s.id, s.goal === 'mate' || (s.source && /^mate|pasillo/.test(s.set)) ? 'mate' : s.source ? 'puzzle' : s.goal, s);
        if (s.type === 'plan')
          out.push({ id: s.id, kind: 'plan', answer: s.answer, plies: [{ fen: s.fen, options: s.arrows.map((a) => a[0] && a[0].join('')) }] });
      }
  return out;
}

async function analyse(eng, job, depth) {
  const res = [];
  for (const p of job.plies) {
    if (job.kind === 'plan') {
      const best = (await eng.go(p.fen, { depth, pv: 1 }))[0];
      const opts = [];
      // Un plan sin flecha («quedarse») no se puede puntuar: queda como null.
      for (const o of p.options) opts.push(o ? (await eng.go(p.fen, { depth, pv: 1, only: [o] }))[0].cp : null);
      res.push({ best, opts });
      continue;
    }
    const pvs = await eng.go(p.fen, { depth, pv: 2 + p.accept.length });
    const extra = {};
    for (const m of [p.sol, ...p.accept]) if (!pvs.some((x) => x.move === m)) extra[m] = (await eng.go(p.fen, { depth, pv: 1, only: [m] }))[0].cp;
    res.push({ pvs, extra });
  }
  return res;
}

/** null si la posición pasa el control; si no, el motivo. */
function judge(job, res) {
  for (const [i, p] of job.plies.entries()) {
    const r = res[i];
    if (job.kind === 'plan') {
      const ans = r.opts[job.answer];
      const others = r.opts.filter((x, k) => k !== job.answer && x !== null);
      const rival = Math.max(...others);
      if (ans === null) return 'el plan correcto no tiene jugada que analizar';
      if (WORST.includes(job.id)) {
        if (Math.min(...others) <= ans) return `otra opción puntúa menos (${fmt(Math.min(...others))} frente a ${fmt(ans)})`;
      } else if (rival > ans) return `otra opción puntúa más (${fmt(rival)} frente a ${fmt(ans)})`;
      continue;
    }
    if (p.mates) continue; // ya es mate: lo garantizan las reglas, y la app acepta cualquier mate
    const cp = (m) => r.pvs.find((x) => x.move === m)?.cp ?? r.extra[m];
    const [first] = r.pvs;
    const sol = cp(p.sol);
    const good = [p.sol, ...p.accept];
    const other = r.pvs.find((x) => !good.includes(x.move))?.cp ?? -Infinity;
    const at = job.plies.length > 1 ? ` (jugada ${i + 1})` : '';
    if (job.kind === 'mate') {
      if (sol < MATE - p.left) return `la solución no da mate en ${p.left}${at}`;
      if (other >= sol) return `otra jugada da mate igual de rápido${at}`;
      continue;
    }
    if (job.kind === 'idea') {
      if (first.cp - sol > CLOSE) return `pierde ${first.cp - sol} cp frente a ${first.move}${at}`;
      continue;
    }
    const worst = Math.min(...good.map(cp));
    if (first.cp - worst > (p.accept.length ? CLOSE : 0)) return `el motor prefiere ${first.move} (${fmt(first.cp)} frente a ${fmt(worst)})${at}`;
    if (sol > MATE - 100 && other > MATE - 100) return `hay otro mate${at}`;
    if (worst - other < GAP) return `la segunda jugada está a ${worst - other} cp${at}`;
  }
  return null;
}
const fmt = (cp) => (Math.abs(cp) > MATE - 1000 ? `mate en ${MATE - Math.abs(cp)}` : (cp / 100).toFixed(2));
const key = (job) => job.id + ' ' + job.plies.map((p) => p.fen + (p.sol ?? p.options.join()) + (p.accept ?? '')).join('|');
const readCache = (file) => new Map(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((x) => [x.key, x]) : []); // prettier-ignore

const [mode, file, arg] = process.argv.slice(2);
if (mode === 'analizar' && file) {
  const cache = readCache(file);
  const todo = jobs().filter((j) => !cache.has(key(j)));
  const total = todo.length;
  console.log(`${total} por analizar, ${cache.size} en caché`);
  await Promise.all(
    Array.from({ length: Number(arg) || 4 }, async () => {
      const eng = engine();
      const name = await eng.start();
      for (let j; (j = todo.shift());) {
        const res = await analyse(eng, j, DEPTH);
        const rec = { key: key(j), id: j.id, engine: name, res, why: judge(j, res) };
        if (rec.why) {
          rec.first = rec.why;
          rec.res = await analyse(eng, j, RECHECK);
          rec.why = judge(j, rec.res);
        }
        appendFileSync(file, JSON.stringify(rec) + '\n');
        if (todo.length % 100 === 0) console.log(`quedan ${todo.length} de ${total}`);
      }
      eng.stop();
    }),
  );
  console.log('terminado');
} else if (mode === 'control') {
  await control();
} else if (mode === 'informe' && file) {
  report(file, process.argv.includes('--retirar'));
} else {
  console.log('Uso: node scripts/verify-chess.mjs analizar|control|informe [cache.jsonl] [procesos|--retirar]');
  process.exitCode = 1;
}

/** Control del propio control: se cambia la primera jugada buena por otra legal y todas deben salir dudosas. */
async function control() {
  const eng = engine();
  await eng.start();
  const pool = jobs().filter((j) => j.id.startsWith('pz-'));
  const pick = Array.from({ length: 40 }, (_, i) => pool[Math.floor((i * pool.length) / 40)]);
  let caught = 0;
  for (const j of pick) {
    const [p] = j.plies;
    const wrong = game(p.fen)
      .moves({ verbose: true })
      .map((m) => m.lan)
      .filter((m) => m !== p.sol);
    if (!wrong.length) continue;
    const fake = { ...j, plies: [{ ...p, sol: wrong[Math.floor(wrong.length / 2)], mates: false }] };
    const why = judge(fake, await analyse(eng, fake, 16));
    if (why) caught++;
    else console.log('no detectado:', j.id, fake.plies[0].sol);
  }
  eng.stop();
  console.log(`detectadas ${caught} de ${pick.length} soluciones falsas`);
}

function report(cacheFile, retire) {
  const cache = readCache(cacheFile);
  const all = jobs().map((j) => ({ ...j, rec: cache.get(key(j)) }));
  const missing = all.filter((j) => !j.rec);
  if (missing.length) throw new Error(`faltan ${missing.length} por analizar`);
  for (const j of all) {
    j.why = judge(j, j.rec.res);
    j.loose = j.id.startsWith('pz-');
    j.group = j.loose ? j.id.split('-')[1] : 'lecciones';
    // Margen mínimo sobre la segunda jugada, en las jugadas sin mate de por medio.
    const gaps = j.kind !== 'puzzle' ? [] : j.rec.res.filter((r, i) => !j.plies[i].mates && r.pvs.length > 1).map((r) => r.pvs[0].cp - r.pvs[1].cp);
    j.gap = Math.min(Infinity, ...gaps);
  }
  const bad = all.filter((j) => j.why);
  const groups = [...Map.groupBy(all, (j) => j.group)];
  const row = ([g, list]) => {
    const gap = Math.min(...list.map((j) => j.gap));
    return `| ${g} | ${list.length} | ${list.filter((j) => j.rec.first && !j.why).length} | ${list.filter((j) => j.why).length} | ${gap < MATE / 2 ? gap : '—'} |`;
  };
  const moves = all.reduce((a, j) => a + j.plies.length, 0);
  const table = groups.map(row).join('\n');
  console.log(`${all.length} analizados (${moves} posiciones), ${bad.length} dudosos\n${table}`);
  for (const j of bad) console.log(j.id, j.kind, '·', j.why, j.rec.first === j.why ? '' : `(a profundidad ${DEPTH}: ${j.rec.first})`);
  if (retire) {
    const out = bad.filter((j) => j.loose).map((j) => j.id);
    const old = existsSync(RETIRED) ? json(RETIRED) : [];
    if (out.length) writeFileSync(RETIRED, JSON.stringify([...new Set([...old, ...out])].sort(), null, 2) + '\n');
    for (const s of json(new URL('puzzles.json', DIR)).sets) {
      const u = new URL(`puzzles/${s.id}.json`, DIR);
      const rows = json(u);
      const keep = rows.filter((r) => !out.includes(`pz-${s.id}-${r[0]}`));
      if (keep.length < rows.length)
        writeFileSync(u, '[\n' + keep.map((r) => '  ' + JSON.stringify(r).replaceAll(',', ', ').replaceAll(', "', ', "')).join(',\n') + '\n]\n');
    }
    console.log(`retirados ${out.length}`);
  }
  writeFileSync(
    `${cacheFile}.tabla.md`,
    `| Grupo | Analizados | Aclarados a profundidad ${RECHECK} | Dudosos | Margen mínimo (cp) |\n| --- | --- | --- | --- | --- |\n${table}\n`,
  );
}
