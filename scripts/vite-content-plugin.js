// Genera los módulos virtuales «virtual:course-index/<idioma>»: un índice ligero del catálogo (cursos → unidades →
// lecciones con título e icono, e ids de los ejercicios corregibles) para cada idioma.
// El contenido completo de cada unidad NO va aquí: se carga bajo demanda (ver src/content/index.js).
//
// Estructura:
//   src/content/catalog.json                          cursos disponibles e idiomas
//   src/content/courses/<curso>/course.json           metadatos del curso y orden de sus unidades
//   src/content/courses/<curso>/<idioma>/units/*.json una unidad por archivo e idioma
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GRADED_TYPES } from '../src/content/types.js';
import { packAccent } from '../src/lib/accent.js';

const ID = 'virtual:course-index/';
const RESOLVED = '\0' + ID;
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/** Ids corregibles de una lección. Si van seguidos («<lección>e1…en», lo normal) basta con el número: pesa mucho menos. */
function packIds(lesson) {
  const ids = lesson.steps.filter((s) => GRADED_TYPES.includes(s.type)).map((s) => s.id);
  return ids.every((id, i) => id === `${lesson.id}e${i + 1}`) ? ids.length : ids;
}

/** Texto localizado: { es, en } → el del idioma pedido, o el del idioma por defecto. */
const pick = (obj, locale, fallback) => (typeof obj === 'string' ? obj : (obj?.[locale] ?? obj?.[fallback] ?? ''));

export function buildCourseIndex(contentDir) {
  const catalog = readJson(join(contentDir, 'catalog.json'));
  const def = catalog.defaultLocale;
  const courses = catalog.courses.map((id) => readJson(join(contentDir, 'courses', id, 'course.json')));
  const readUnit = (courseId, locale, unitId) => {
    const p = join(contentDir, 'courses', courseId, locale, 'units', `${unitId}.json`);
    return existsSync(p) ? readJson(p) : null;
  };

  const locales = {};
  for (const locale of catalog.locales) {
    locales[locale] = {
      courses: courses.map((c) => ({
        id: c.id,
        hue: c.hue,
        // Colores de acento ya calculados (contraste AA comprobado al compilar): la app no hace cuentas de color.
        accent: packAccent(c.hue),
        icon: c.icon,
        title: pick(c.title, locale, def),
        tagline: pick(c.tagline, locale, def),
        practice: c.practice,
        notice: c.notice && pick(c.notice, locale, def),
        // Idioma real del título del curso (para el atributo lang).
        lang: typeof c.title === 'object' && c.title[locale] ? locale : def,
        units: c.units.map((u) => u.id),
      })),
      units: courses.flatMap((c) =>
        c.units.map((meta, index) => {
          const own = readUnit(c.id, locale, meta.id);
          const unit = own ?? readUnit(c.id, def, meta.id);
          const base = { id: meta.id, courseId: c.id, hue: meta.hue, index };
          if (!unit) return { ...base, title: meta.id, subtitle: '', ready: false, lang: def, lessons: [] };
          return {
            ...base,
            title: unit.title,
            subtitle: unit.subtitle,
            badge: unit.badge,
            ready: (unit.lessons ?? []).length > 0,
            // Idioma real del contenido (si falta la traducción se usa el idioma por defecto).
            lang: own ? locale : def,
            lessons: (unit.lessons ?? []).map((l) => ({
              id: l.id,
              title: l.title,
              icon: l.icon,
              graded: packIds(l),
            })),
          };
        }),
      ),
    };
  }
  return { defaultLocale: def, locales };
}

export function contentPlugin(contentDir = resolve('src/content')) {
  return {
    name: 'aprendeia-content-index',
    resolveId: (id) => (id.startsWith(ID) ? '\0' + id : null),
    load(id) {
      if (!id.startsWith(RESOLVED)) return null;
      // Que el servidor de desarrollo recargue el índice al editar el catálogo, un curso o una unidad.
      this.addWatchFile(join(contentDir, 'catalog.json'));
      const coursesDir = join(contentDir, 'courses');
      for (const c of readdirSync(coursesDir)) {
        this.addWatchFile(join(coursesDir, c, 'course.json'));
        for (const loc of readdirSync(join(coursesDir, c), { withFileTypes: true }).filter((d) => d.isDirectory())) {
          const dir = join(coursesDir, c, loc.name, 'units');
          if (existsSync(dir)) for (const f of readdirSync(dir)) this.addWatchFile(join(dir, f));
        }
      }
      return `export default ${JSON.stringify(buildCourseIndex(contentDir).locales[id.slice(RESOLVED.length)])};`;
    },
  };
}
