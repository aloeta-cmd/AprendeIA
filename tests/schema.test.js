// El contenido (temario y unidades de todos los idiomas) cumple su esquema JSON,
// y las traducciones son estructuralmente idénticas al original.
import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import unitSchema from '../src/content/schema/unit.schema.json';
import courseSchema from '../src/content/schema/course.schema.json';
import course from '../src/content/course.json';
import es from '../src/i18n/es.json';
import en from '../src/i18n/en.json';
import { buildCourseIndex } from '../scripts/vite-content-plugin.js';
import { unitFiles } from './helpers/content.js';
import { ICON_NAMES } from '../src/components/Icon.jsx';
import { SIM_NAMES } from '../src/exercises/Exercise.jsx';
import { STEP_TYPES } from '../src/content/types.js';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateUnit = ajv.compile(unitSchema);
const validateCourse = ajv.compile(courseSchema);
const fmt = (errors) => ajv.errorsText(errors, { separator: '\n' });

describe('esquema', () => {
  it('course.json es válido', () => {
    expect(validateCourse(course), fmt(validateCourse.errors)).toBe(true);
  });
  it.each(unitFiles.map((f) => [`${f.locale}/${f.unit.id}`, f]))('%s cumple el esquema', (_, f) => {
    expect(validateUnit(f.unit), fmt(validateUnit.errors)).toBe(true);
    expect(f.file.endsWith(`/${f.locale}/units/${f.unit.id}.json`), 'el nombre del archivo coincide con el id').toBe(true);
    expect(course.locales).toContain(f.locale);
    for (const l of f.unit.lessons) {
      expect(l.id.startsWith(f.unit.id + 'l'), l.id).toBe(true);
      expect(ICON_NAMES, `${l.id}: icono`).toContain(l.icon);
      for (const s of l.steps) expect(s.id.startsWith(l.id), s.id).toBe(true);
    }
  });
  it('el esquema conoce exactamente los tipos de paso y las simulaciones del motor', () => {
    expect([...unitSchema.$defs.step.properties.type.enum].sort()).toEqual([...STEP_TYPES].sort());
    expect([...unitSchema.$defs.sim.properties.sim.enum].sort()).toEqual([...SIM_NAMES].sort());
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
    for (const u of course.units)
      expect(
        unitFiles.some((f) => f.locale === course.defaultLocale && f.unit.id === u.id),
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
    const orig = unitFiles.find((x) => x.locale === 'es' && x.unit.id === id);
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
    for (const loc of course.locales) {
      expect(index.locales[loc].map((u) => u.id)).toEqual(course.units.map((u) => u.id));
      expect(JSON.stringify(index.locales[loc])).not.toContain('"steps"');
    }
  });
  it('marca el idioma real del contenido (reserva al idioma por defecto)', () => {
    expect(index.locales.en[0].lang).toBe('en');
    expect(index.locales.en[1].lang).toBe('es');
    expect(index.locales.en[0].title).toBe('What is AI?');
  });
  it('lista los ejercicios corregibles de cada lección', () => {
    const u1 = unitFiles.find((f) => f.locale === 'es' && f.unit.id === 'u1').unit;
    expect(index.locales.es[0].lessons[0].graded).toEqual(u1.lessons[0].steps.filter((s) => s.type !== 'info').map((s) => s.id));
  });
});
