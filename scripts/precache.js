// Reparte los archivos del build entre el núcleo (se guarda al instalar) y cada curso (se guarda al usarlo).
// Un curso es todo lo suyo (unidades por idioma, figuras, tablero, velas…) más lo que solo se alcanza desde ahí.

const OWNERS = [
  [/\/src\/content\/courses\/([\w-]+)\/([\w-]+)\/units\//, (m) => ({ course: m[1], locale: m[2] })],
  [/\/src\/content\/courses\/([\w-]+)\/puzzles\//, (m) => ({ course: m[1] })],
  [/\/src\/kits\/([\w-]+)\.js$/, (m) => ({ course: m[1] })],
  [/\/src\/chess\/(?!lazy\.)/, () => ({ course: 'ajedrez' })],
  [/\/src\/trading\/(?!lazy\.)/, () => ({ course: 'trading' })],
];

/** Curso al que pertenece un módulo (y su idioma, si es una unidad), o null si es de la app. */
export function ownerOf(id = '') {
  const path = id.replaceAll('\\', '/').split('?')[0];
  for (const [re, make] of OWNERS) {
    const m = re.exec(path);
    if (m) return make(m);
  }
  return null;
}

/**
 * @param bundle el de Rollup/Vite en generateBundle
 * @param catalog idiomas del contenido y cuál es el de reserva
 * @returns {{ core: string[], courses: Record<string, Record<string, string[]>> }} curso → idioma → archivos
 */
export function splitPrecache(bundle, { locales, defaultLocale }) {
  const chunks = Object.values(bundle).filter((f) => f.type === 'chunk');
  const byName = new Map(chunks.map((c) => [c.fileName, c]));
  const owner = (c) => ownerOf(c.facadeModuleId ?? '');
  const own = (c) => [c.fileName, ...(c.viteMetadata?.importedCss ?? []), ...(c.viteMetadata?.importedAssets ?? [])];
  /** Archivos alcanzables desde `roots`; `enter` decide si se sigue una importación dinámica. */
  const reach = (roots, enter) => {
    const seen = new Set();
    const queue = [...roots];
    while (queue.length) {
      const c = queue.pop();
      if (!c || seen.has(c)) continue;
      seen.add(c);
      queue.push(...c.imports.map((f) => byName.get(f)), ...c.dynamicImports.map((f) => byName.get(f)).filter((d) => d && enter(d)));
    }
    return new Set([...seen].flatMap(own));
  };
  const core = reach(
    chunks.filter((c) => c.moduleIds.some((id) => id.endsWith('/src/main.jsx'))),
    (d) => !owner(d),
  );

  const courses = {};
  const ids = [...new Set(chunks.map((c) => owner(c)?.course).filter(Boolean))].sort();
  for (const id of ids) {
    const mine = chunks.filter((c) => owner(c)?.course === id);
    const units = mine.filter((c) => owner(c).locale);
    const unitName = (c) => c.facadeModuleId.split('/').pop();
    courses[id] = {};
    for (const loc of locales) {
      // Unidades en ese idioma y, si alguna no está traducida, la del idioma de reserva.
      const translated = units.filter((c) => owner(c).locale === loc);
      const names = new Set(translated.map(unitName));
      const fallback = units.filter((c) => owner(c).locale === defaultLocale && !names.has(unitName(c)));
      const files = reach([...mine.filter((c) => !owner(c).locale), ...translated, ...fallback], (d) => owner(d)?.course === id && !owner(d).locale);
      courses[id][loc] = [...files].filter((f) => !core.has(f)).sort();
    }
  }

  if (!core.size) throw new Error('precache: no se encuentra el fragmento de inicio (src/main.jsx)');
  // Lo que no es de ningún curso (index.html, tipografía, versión…) va con el núcleo.
  const inCourses = new Set(Object.values(courses).flatMap((c) => Object.values(c).flat()));
  const rest = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !inCourses.has(f));
  return { core: [...new Set([...core, ...rest])].sort(), courses };
}
