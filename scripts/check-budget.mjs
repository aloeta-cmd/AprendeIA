// Presupuesto de tamaño (gzip) de la compilación. Falla si algún límite se supera.
//   npm run build && node scripts/check-budget.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = new URL('../dist/', import.meta.url).pathname;
export const BUDGET = {
  entryJs: 70, // KB gzip: JS inicial (motor + interfaz + índice del temario)
  css: 15, // KB gzip
  unitChunk: 12, // KB gzip por unidad (contenido cargado bajo demanda)
  initialTotal: 95, // KB gzip: HTML + JS inicial + CSS
  totalDist: 400, // KB gzip: todo lo que se precachea para funcionar sin conexión
};

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const gz = (file) => gzipSync(readFileSync(file)).length / 1024;
const files = walk(DIST).filter((f) => !f.endsWith('.png'));
const rel = (f) => f.slice(DIST.length);
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const entry = files.filter((f) => /assets\/index-.*\.js$/.test(f) && html.includes(rel(f)));
const css = files.filter((f) => f.endsWith('.css'));
const units = files.filter((f) => /assets\/[a-z]*u\d+-.*\.js$/.test(f));
const sum = (fs) => fs.reduce((a, f) => a + gz(f), 0);

const rows = [
  ['JS inicial', sum(entry), BUDGET.entryJs],
  ['CSS', sum(css), BUDGET.css],
  ['Unidad más pesada', Math.max(...units.map(gz)), BUDGET.unitChunk],
  ['Carga inicial (HTML+JS+CSS)', gz(join(DIST, 'index.html')) + sum(entry) + sum(css), BUDGET.initialTotal],
  ['Total precacheado', sum(files), BUDGET.totalDist],
];
let ok = true;
for (const [name, kb, max] of rows) {
  const pass = kb <= max;
  ok &&= pass;
  console.log(`${pass ? '✓' : '✗'} ${name.padEnd(30)} ${kb.toFixed(1).padStart(6)} KB / ${max} KB`);
}
console.log(`  (${units.length} fragmentos de unidad cargados bajo demanda)`);
if (!ok) {
  console.error('Presupuesto de tamaño superado.');
  process.exit(1);
}
