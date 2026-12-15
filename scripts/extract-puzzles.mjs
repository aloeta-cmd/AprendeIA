// Extrae de la base abierta de Lichess (CC0, https://database.lichess.org/#puzzles) el subconjunto del curso de ajedrez.
//   node scripts/extract-puzzles.mjs <lichess_db_puzzle.csv.zst>
// No se ejecuta en el build: el resultado se guarda en src/content/courses/ajedrez/puzzles/<conjunto>.json.
// Lee en flujo y se detiene al llenar los cupos, así que sirve un archivo parcial.
// Comprueba cada solución con las reglas: jugadas legales, mate de verdad, mate único en los de dos jugadas
// (búsqueda exhaustiva) y ganancia de material en la táctica. Que la solución táctica sea la única buena lo
// garantiza el análisis con motor de Lichess; aquí se refuerza exigiendo puzzles muy jugados y bien valorados.
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { PassThrough } from 'node:stream';
import { createZstdDecompress } from 'node:zlib';
import { game, matingMoves, materialOf, parseUci } from '../src/chess/rules.js';
import { BANDS, PER_BAND, PUZZLE_SETS } from './puzzle-sets.mjs';

const src = process.argv[2];
if (!src) throw new Error('Uso: node scripts/extract-puzzles.mjs <archivo.csv.zst>');
const OUT = new URL('../src/content/courses/ajedrez/puzzles/', import.meta.url);

// Un archivo parcial termina en error al descomprimir: se cierra la salida y se usa lo leído.
const text = new PassThrough();
const unzip = createZstdDecompress().on('error', () => text.end());
createReadStream(src).pipe(unzip).pipe(text);
const rl = createInterface({ input: text, crlfDelay: Infinity });

/** Comprueba la solución con las reglas; devuelve la fila compacta o null. */
function check([id, fen, moves, rating], set) {
  const g = game(fen);
  const [last, ...line] = moves.split(' ');
  if (line.length % 2 === 0 || line.length > 5) return null;
  g.move(parseUci(last));
  const start = g.fen();
  const me = g.turn();
  for (const m of line) g.move(parseUci(m)); // lanza si es ilegal
  const n = (line.length + 1) / 2;
  if (g.isCheckmate() !== !!set.mate) return null;
  if (set.mate && n > set.mate) return null;
  if (set.mate && n > 1 && matingMoves(start, n).length !== 1) return null;
  if (set.gain && materialOf(g.fen(), me) - materialOf(start, me) < set.gain) return null;
  return [id, start, last, line.join(' '), Number(rating)];
}

const picked = Object.fromEntries(Object.keys(PUZZLE_SETS).map((k) => [k, BANDS.map(() => [])]));
const full = () => Object.values(picked).every((bands) => bands.every((b) => b.length >= PER_BAND));
let read = 0;
let rejected = 0;
for await (const l of rl) {
  const [id, fen, moves, rating, rd, popularity, plays, tags] = l.split(',');
  read++;
  const band = BANDS.findIndex(([a, b]) => Number(rating) >= a && Number(rating) < b);
  if (band < 0 || Number(rd) > 90 || Number(popularity) < 88 || Number(plays) < 500) continue;
  const themes = tags.split(' ');
  // Va al conjunto más vacío de los que le corresponden; nunca se repite en dos.
  const key = Object.keys(PUZZLE_SETS)
    .filter((k) => {
      const { any, not } = PUZZLE_SETS[k];
      return picked[k][band].length < PER_BAND && any.some((x) => themes.includes(x)) && !not.some((x) => themes.includes(x));
    })
    .sort((a, b) => picked[a][band].length - picked[b][band].length)[0];
  if (!key) continue;
  const row = check([id, fen, moves, rating], PUZZLE_SETS[key]);
  if (row) picked[key][band].push(row);
  else rejected++;
  if (full()) break;
}
rl.close();
for (const [k, bands] of Object.entries(picked)) {
  const rows = bands.flat().sort((a, b) => a[4] - b[4]);
  writeFileSync(new URL(`${k}.json`, OUT), `[\n${rows.map((x) => JSON.stringify(x)).join(',\n')}\n]\n`);
  console.log(k.padEnd(12), bands.map((b) => b.length).join(' + '));
}
console.log(`${read} líneas leídas · ${rejected} candidatos descartados`);
process.exit(0);
