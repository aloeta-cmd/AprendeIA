// El contenido (temario y unidades de todos los idiomas) cumple su esquema JSON,
// y las traducciones son estructuralmente idénticas al original.
import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import unitSchema from '../src/content/schema/unit.schema.json';
import courseSchema from '../src/content/schema/course.schema.json';
import catalog from '../src/content/catalog.json';
import catalogSchema from '../src/content/schema/catalog.schema.json';
import es from '../src/i18n/es.json';
import en from '../src/i18n/en.json';
import { buildCourseIndex } from '../scripts/vite-content-plugin.js';
import { units } from '../src/content/index.js';
import { courseMetas, unitFiles } from './helpers/content.js';
import { ICON_NAMES } from '../src/components/Icon.jsx';
import { KITS } from '../src/kits/index.jsx';
import { STEP_TYPES, TRADING_SIMS } from '../src/content/types.js';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateUnit = ajv.compile(unitSchema);
const validateCourse = ajv.compile(courseSchema);
const validateCatalog = ajv.compile(catalogSchema);
const fmt = (errors) => ajv.errorsText(errors, { separator: '\n' });

describe('esquema', () => {
  it('catalog.json es válido y cada curso listado existe', () => {
    expect(validateCatalog(catalog), fmt(validateCatalog.errors)).toBe(true);
    expect(Object.keys(courseMetas).sort()).toEqual([...catalog.courses].sort());
  });
  it.each(Object.values(courseMetas).map((c) => [c.id, c]))('el curso %s es válido', (_, c) => {
    expect(validateCourse(c), fmt(validateCourse.errors)).toBe(true);
    expect(ICON_NAMES).toContain(c.icon);
    for (const u of c.units) expect(u.id.startsWith(c.idPrefix + 'u'), u.id).toBe(true);
  });
  it('los prefijos de ids de los cursos no chocan entre sí', () => {
    const prefixes = Object.values(courseMetas).map((c) => c.idPrefix);
    expect(new Set(prefixes).size).toBe(prefixes.length);
    // Un prefijo no puede ser el comienzo de otro seguido de «u» (p. ej. «» y «u…» chocarían).
    const allUnitIds = Object.values(courseMetas).flatMap((c) => c.units.map((u) => u.id));
    expect(new Set(allUnitIds).size).toBe(allUnitIds.length);
  });
  it.each(unitFiles.map((f) => [`${f.courseId}/${f.locale}/${f.unit.id}`, f]))('%s cumple el esquema', (_, f) => {
    expect(validateUnit(f.unit), fmt(validateUnit.errors)).toBe(true);
    expect(f.file.endsWith(`/${f.locale}/units/${f.unit.id}.json`), 'el nombre del archivo coincide con el id').toBe(true);
    expect(catalog.locales).toContain(f.locale);
    expect(
      courseMetas[f.courseId].units.map((u) => u.id),
      'la unidad está en su course.json',
    ).toContain(f.unit.id);
    for (const l of f.unit.lessons) {
      expect(l.id.startsWith(f.unit.id + 'l'), l.id).toBe(true);
      expect(ICON_NAMES, `${l.id}: icono`).toContain(l.icon);
      for (const s of l.steps) expect(s.id.startsWith(l.id), s.id).toBe(true);
    }
  });
  it('el esquema conoce exactamente los tipos de paso y las simulaciones del motor', async () => {
    const kits = await Promise.all(Object.values(KITS).map((load) => load()));
    const sims = [...kits.flatMap((k) => Object.keys(k.SIMS)), ...TRADING_SIMS];
    expect([...unitSchema.$defs.step.properties.type.enum].sort()).toEqual([...STEP_TYPES].sort());
    expect([...unitSchema.$defs.sim.properties.sim.enum].sort()).toEqual(sims.sort());
  });
  it('el esquema detecta errores', () => {
    const bad = {
      id: 'u1',
      title: 'x',
      subtitle: 'y',
      lessons: [{ id: 'u1l1', title: 't', icon: 'spark', summary: ['s'], steps: [{ id: 'u1l1e1', type: 'mc', prompt: 'p', options: ['a', 'b'], answer: 0 }] }],
    };
    expect(validateUnit(bad)).toBe(false); // falta «explain»
  });
  it('cada unidad del temario existe en el idioma por defecto', () => {
    for (const c of Object.values(courseMetas))
      for (const u of c.units)
        expect(
          unitFiles.some((f) => f.courseId === c.id && f.locale === catalog.defaultLocale && f.unit.id === u.id),
          u.id,
        ).toBe(true);
  });
});

/** Quita los textos para comparar solo la estructura (ids, tipos, respuestas, datos numéricos). */
function shape(v, key = '') {
  if (Array.isArray(v)) return v.map((x) => shape(x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x, k)]));
  if (typeof v === 'string') return ['id', 'type', 'sim', 'icon', 'figure', '$schema'].includes(key) ? v : '·';
  return v;
}

describe('traducciones', () => {
  const byLocale = (loc) => unitFiles.filter((f) => f.locale === loc);
  it.each(byLocale('en').map((f) => [f.unit.id, f]))('en/%s tiene la misma estructura que es', (id, f) => {
    const orig = unitFiles.find((x) => x.locale === 'es' && x.courseId === f.courseId && x.unit.id === id);
    expect(shape(f.unit)).toEqual(shape(orig.unit));
    // Las respuestas de «completa el hueco» deben seguir siendo una de las opciones
    for (const l of f.unit.lessons) for (const s of l.steps) if (s.type === 'fill') expect(s.options).toContain(s.answer);
  });
  it('los mensajes de la interfaz tienen las mismas claves en todos los idiomas', () => {
    const keys = (o, p = '') =>
      Object.entries(o)
        .flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]))
        .sort();
    expect(keys(en)).toEqual(keys(es));
  });
});

describe('índice del temario (carga diferida)', () => {
  const index = buildCourseIndex('src/content');
  it('tiene una entrada por unidad e idioma, sin los pasos', () => {
    const allUnits = catalog.courses.flatMap((c) => courseMetas[c].units.map((u) => u.id));
    for (const loc of catalog.locales) {
      expect(index.locales[loc].units.map((u) => u.id)).toEqual(allUnits);
      expect(index.locales[loc].courses.map((c) => c.id)).toEqual(catalog.courses);
      expect(JSON.stringify(index.locales[loc])).not.toContain('"steps"');
    }
  });
  it('marca el idioma real del contenido (reserva al idioma por defecto)', () => {
    expect(index.locales.en.units[0].lang).toBe('en');
    expect(index.locales.en.units[1].lang).toBe('es');
    expect(index.locales.en.units[0].title).toBe('What is AI?');
    expect(index.locales.en.courses[0].title).toBe('Artificial Intelligence');
  });
  it('lista los ejercicios corregibles de cada lección', () => {
    const u1 = unitFiles.find((f) => f.locale === 'es' && f.unit.id === 'u1').unit;
    const ids = u1.lessons[0].steps.filter((s) => s.type !== 'info').map((s) => s.id);
    // El índice guarda el número cuando los ids van seguidos; la API los devuelve completos.
    expect(index.locales.es.units[0].lessons[0].graded).toBe(ids.length);
    expect(units[0].lessons[0].graded).toEqual(ids);
  });
});
