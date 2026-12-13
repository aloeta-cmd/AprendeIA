// Genera el módulo virtual «virtual:course-index»: un índice ligero del temario (unidades y
// lecciones con título e icono, e ids de los ejercicios corregibles) para cada idioma.
// El contenido completo de cada unidad NO va aquí: se carga bajo demanda (ver src/content/index.js).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GRADED_TYPES } from '../src/content/types.js';

const ID = 'virtual:course-index';
const RESOLVED = '\0' + ID;

export function buildCourseIndex(contentDir) {
  const course = JSON.parse(readFileSync(join(contentDir, 'course.json'), 'utf8'));
  const read = (locale, id) => {
    const p = join(contentDir, locale, 'units', `${id}.json`);
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
  };
  const locales = {};
  for (const locale of course.locales) {
    locales[locale] = course.units.map((meta, index) => {
      const own = read(locale, meta.id);
      const unit = own ?? read(course.defaultLocale, meta.id);
      if (!unit) return { ...meta, index, title: meta.id, subtitle: '', ready: false, lessons: [] };
      return {
        id: meta.id,
        hue: meta.hue,
        index,
        title: unit.title,
        subtitle: unit.subtitle,
        ready: (unit.lessons ?? []).length > 0,
        // Idioma real del contenido (si falta la traducción se usa el idioma por defecto).
        lang: own ? locale : course.defaultLocale,
        lessons: (unit.lessons ?? []).map((l) => ({
          id: l.id,
          title: l.title,
          icon: l.icon,
          graded: l.steps.filter((s) => GRADED_TYPES.includes(s.type)).map((s) => s.id),
        })),
      };
    });
  }
  return { defaultLocale: course.defaultLocale, locales };
}

export function contentPlugin(contentDir = resolve('src/content')) {
  return {
    name: 'aprendeia-content-index',
    resolveId: (id) => (id === ID ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      // Que el servidor de desarrollo recargue el índice al editar cualquier unidad.
      this.addWatchFile(join(contentDir, 'course.json'));
      for (const loc of readdirSync(contentDir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(contentDir, d.name, 'units')))) {
        for (const f of readdirSync(join(contentDir, loc.name, 'units'))) this.addWatchFile(join(contentDir, loc.name, 'units', f));
      }
      return `export default ${JSON.stringify(buildCourseIndex(contentDir))};`;
    },
  };
}
