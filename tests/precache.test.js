// Qué guarda el service worker: el núcleo al instalar y cada curso al abrirlo.
import { describe, expect, it } from 'vitest';
import { ownerOf, splitPrecache } from '../scripts/precache.js';
import { usedCourses } from '../src/lib/offline.js';

const chunk = (fileName, facade, { imports = [], dyn = [], css = [], modules = [] } = {}) => ({
  type: 'chunk',
  fileName,
  facadeModuleId: facade && `/repo/src/${facade}`,
  moduleIds: modules.map((m) => `/repo/src/${m}`),
  imports,
  dynamicImports: dyn,
  viteMetadata: { importedCss: new Set(css), importedAssets: new Set() },
});
const unit = (c, loc, u) => chunk(`${u}-${loc}.js`, `content/courses/${c}/${loc}/units/${u}.json`);
const all = [
  chunk('inicio.js', null, {
    modules: ['main.jsx'],
    css: ['inicio.css'],
    dyn: ['leccion.js', 'tablero.js', 'kit.js', 'u1-es.js', 'u2-es.js', 'u1-en.js', 'ajeu1-es.js'],
  }),
  chunk('leccion.js', 'screens/LessonPlayer.jsx', { imports: ['inicio.js', 'comun.js'], css: ['leccion.css'] }),
  chunk('comun.js', null),
  chunk('kit.js', 'kits/ia.js', { imports: ['comun.js', 'solo-ia.js'] }),
  chunk('solo-ia.js', null),
  chunk('tablero.js', 'chess/ChessExercise.jsx', { imports: ['leccion.js'], dyn: ['mate1.js'], css: ['tablero.css'] }),
  chunk('mate1.js', 'content/courses/ajedrez/puzzles/mate1.json'),
  unit('ia', 'es', 'u1'),
  unit('ia', 'es', 'u2'),
  unit('ia', 'en', 'u1'),
  unit('ajedrez', 'es', 'ajeu1'),
];
const bundle = Object.fromEntries([...all, { type: 'asset', fileName: 'letra.ttf' }, { type: 'asset', fileName: 'inicio.js.map' }].map((f) => [f.fileName, f]));

describe('reparto de la caché sin conexión', () => {
  const { core, courses } = splitPrecache(bundle, { locales: ['es', 'en'], defaultLocale: 'es' });
  it('el núcleo lleva la app y el reproductor, pero nada de los cursos', () => {
    expect(core).toEqual(['comun.js', 'inicio.css', 'inicio.js', 'leccion.css', 'leccion.js', 'letra.ttf']);
  });
  it('cada curso lleva lo suyo en un solo idioma, sin repetir el núcleo', () => {
    expect(courses.ia.es).toEqual(['kit.js', 'solo-ia.js', 'u1-es.js', 'u2-es.js']);
    expect(courses.ajedrez.es).toEqual(['ajeu1-es.js', 'mate1.js', 'tablero.css', 'tablero.js']);
  });
  it('una unidad sin traducir se guarda en el idioma de reserva', () => {
    expect(courses.ia.en).toEqual(['kit.js', 'solo-ia.js', 'u1-en.js', 'u2-es.js']);
    expect(courses.ajedrez.en).toEqual(courses.ajedrez.es);
  });
  it('las puertas de entrada perezosas son de la app, no del curso', () => {
    expect(ownerOf('/repo/src/chess/lazy.jsx')).toBe(null);
    expect(ownerOf('/repo/src/chess/Play.jsx').course).toBe('ajedrez');
  });
});

describe('cursos en uso', () => {
  it('el abierto y los que tienen lecciones hechas o repasos', () => {
    expect(usedCourses({ currentCourse: 'trading' })).toEqual(['trading']);
    expect(usedCourses({ currentCourse: 'ia', completed: { finu1l1: {} }, cards: { 'pz-mate1-abc': {}, trau1l1e1: {} } }).sort()).toEqual(
      ['ajedrez', 'finanzas', 'ia', 'trading'].sort(),
    );
  });
  it('ignora ids de lecciones que ya no existen', () => {
    expect(usedCourses({ currentCourse: 'ia', completed: { antigua: {} }, cards: { vieja: {} } })).toEqual(['ia']);
  });
});
