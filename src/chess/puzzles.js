// Puzzles de Lichess del curso: cada conjunto es un fragmento aparte que se descarga al usarlo.
import meta from '../content/courses/ajedrez/puzzles.json';
import { lang } from '../i18n/index.js';
import { describeLine } from './describe.js';
import { puzzleStep } from './rules.js';

const loaders = import.meta.glob('../content/courses/ajedrez/puzzles/*.json', { import: 'default' });
const inLang = (o) => o[lang] ?? o.es;

export const puzzleSets = meta.sets.map((s) => ({ ...s, title: inLang(s.title), goal: inLang(s.goal), tip: s.tip && inLang(s.tip) }));
export const getSet = (id) => puzzleSets.find((s) => s.id === id);

/** Filas compactas [id, fen, última, línea, puntuación], de menor a mayor dificultad. */
export const loadRows = (set) => loaders[`../content/courses/ajedrez/puzzles/${set}.json`]();

/** Paso jugable (mismo formato que los de las lecciones). */
export function toStep(set, row) {
  const s = puzzleStep(set, row);
  return { ...s, prompt: getSet(set).goal, explain: describeLine(s, lang, getSet(set).tip) };
}

/** Convierte ids «pz-<conjunto>-<id>» en pasos (para el repaso). Los que ya no existan se omiten. */
export async function stepsById(ids) {
  const bySet = Map.groupBy(ids, (id) => id.split('-')[1]);
  const out = await Promise.all(
    [...bySet]
      .filter(([set]) => getSet(set))
      .map(async ([set, list]) => {
        const rows = new Map((await loadRows(set)).map((r) => [`pz-${set}-${r[0]}`, r]));
        return list.filter((id) => rows.has(id)).map((id) => toStep(set, rows.get(id)));
      }),
  );
  return out.flat();
}
