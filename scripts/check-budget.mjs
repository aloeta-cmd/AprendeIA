// Presupuesto de tamaño (gzip) de la compilación. Falla si algún límite se supera.
//   npm run build && node scripts/check-budget.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = new URL('../dist/', import.meta.url).pathname;
export const BUDGET = {
  entryJs: 50, // KB gzip: JS que pide index.html (interfaz del inicio + índice del temario)
  css: 10, // KB gzip: estilos que pide index.html
  unitChunk: 12, // KB gzip por unidad (contenido cargado bajo demanda)
  initialTotal: 65, // KB gzip: HTML + JS inicial + CSS
  poseHome: 30, // KB: pose del inicio a 512 px (la que pide un móvil), lo único que se precarga
  poseMax: 80, // KB: cualquier pose a cualquier tamaño
  clipWebm: 200, // KB: cada animación en WebM (Chrome, Edge, Firefox)
  clipWebp: 480, // KB: cada animación en WebP (Safari)
  clipsFirst: 220, // KB: idle + aparece en WebM, lo único que se adelanta tras la carga inicial
  engine: 2000, // KB: motor de ajedrez sin comprimir (se descarga solo si la persona acepta)
  precacheImages: 400, // KB: imágenes guardadas para funcionar sin conexión
  core: 250, // KB gzip: código, textos y tipografía del núcleo, que se guardan al instalar
  course: 160, // KB gzip: un curso entero en un idioma, que se guarda al abrirlo
};

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const gz = (file) => gzipSync(readFileSync(file)).length / 1024;
// El motor de ajedrez se baja aparte y solo con permiso: tiene su propia línea.
const isEngine = (f) => f.includes('/motor/');
const files = walk(DIST).filter((f) => !/\.(png|webp|webm)$/.test(f) && !isEngine(f));
const sum = (fs) => fs.reduce((a, f) => a + gz(f), 0);
const rel = (f) => f.slice(DIST.length);
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
// Todo lo que pide index.html, también los fragmentos adelantados con modulepreload.
const entry = files.filter((f) => f.endsWith('.js') && html.includes(rel(f)));
const css = files.filter((f) => f.endsWith('.css') && html.includes(rel(f)));
// Lo que guarda el service worker: núcleo y cursos (ver precache.js).
const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
const listOf = (name) => JSON.parse(new RegExp(`const ${name} = (.*);\\n`).exec(sw)[1]);
const core = listOf('PRECACHE').filter((f) => f !== './' && !/\.(png|webp)$/.test(f));
const courses = Object.entries(listOf('COURSES')).map(([id, byLocale]) => [
  id,
  Math.max(...Object.values(byLocale).map((fs) => sum(fs.map((f) => join(DIST, f))))),
]);
const units = files.filter((f) => /assets\/[a-z]*u\d+-.*\.js$/.test(f));

// Las imágenes ya van comprimidas: se mide su tamaño real.
const raw = (f) => statSync(f).size / 1024;
const img = walk(join(DIST, 'mascota'));
const poses = img.filter((f) => /-\d+\.webp$/.test(f));
const clips = (ext) => img.filter((f) => f.includes('/clips-') && f.endsWith(ext));
const offline = poses.filter((f) => !f.endsWith('-1024.webp'));

const rows = [
  ['JS inicial', sum(entry), BUDGET.entryJs],
  ['CSS', sum(css), BUDGET.css],
  ['Unidad más pesada', Math.max(...units.map(gz)), BUDGET.unitChunk],
  ['Carga inicial (HTML+JS+CSS)', gz(join(DIST, 'index.html')) + sum(entry) + sum(css), BUDGET.initialTotal],
  ['Núcleo precacheado', sum(core.map((f) => join(DIST, f))), BUDGET.core],
  ...courses.map(([id, kb]) => [`Curso al abrirlo: ${id}`, kb, BUDGET.course]),
  ['Pose del inicio (precarga)', raw(join(DIST, 'mascota/saluda-512.webp')), BUDGET.poseHome],
  ['Pose más pesada', Math.max(...poses.map(raw)), BUDGET.poseMax],
  ['Animación WebM más pesada', Math.max(...clips('.webm').map(raw)), BUDGET.clipWebm],
  ['Animación WebP más pesada', Math.max(...clips('.webp').map(raw)), BUDGET.clipWebp],
  [
    'Animaciones tras la carga',
    clips('.webm')
      .filter((f) => /(idle|aparece)\.webm$/.test(f))
      .reduce((a, f) => a + raw(f), 0),
    BUDGET.clipsFirst,
  ],
  ['Imágenes sin conexión', offline.reduce((a, f) => a + raw(f), 0), BUDGET.precacheImages],
  [
    'Motor de ajedrez (con permiso)',
    walk(DIST)
      .filter(isEngine)
      .reduce((a, f) => a + raw(f), 0),
    BUDGET.engine,
  ],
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
