// Carga TODO el contenido (todas las unidades de todos los cursos e idiomas) de forma síncrona, para las pruebas.
const files = import.meta.glob('../../src/content/courses/*/*/units/*.json', { eager: true, import: 'default' });
const courseFiles = import.meta.glob('../../src/content/courses/*/course.json', { eager: true, import: 'default' });

/** [{ courseId, locale, file, unit }] */
export const unitFiles = Object.entries(files).map(([file, unit]) => {
  const parts = file.split('/');
  return { courseId: parts.at(-4), locale: parts.at(-3), file, unit };
});

/** { [courseId]: course.json } */
export const courseMetas = Object.fromEntries(Object.values(courseFiles).map((c) => [c.id, c]));

export function lessonsOf(locale, courseId) {
  return unitFiles
    .filter((f) => f.locale === locale && (!courseId || f.courseId === courseId))
    .flatMap((f) => f.unit.lessons.map((l) => ({ ...l, unitId: f.unit.id, courseId: f.courseId, locale })));
}
