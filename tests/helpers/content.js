// Carga TODO el contenido (todas las unidades de todos los idiomas) de forma síncrona, para las pruebas.
const files = import.meta.glob('../../src/content/*/units/*.json', { eager: true, import: 'default' });

/** [{ locale, file, unit }] */
export const unitFiles = Object.entries(files).map(([file, unit]) => ({ locale: file.split('/').at(-3), file, unit }));

export function lessonsOf(locale) {
  return unitFiles.filter((f) => f.locale === locale).flatMap((f) => f.unit.lessons.map((l) => ({ ...l, unitId: f.unit.id, locale })));
}
