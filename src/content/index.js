// API del temario. El índice (unidades, lecciones, ids corregibles) está siempre disponible;
// el contenido completo de cada unidad se carga bajo demanda, en un fragmento JS propio.
import es from 'virtual:course-index/es';
import { GRADED_TYPES } from './types.js';
import { getLocale } from '../i18n/locale.js';
import { pack } from '../i18n/pack.js';
import { loadKit } from '../kits/index.jsx';

const index = pack?.index ?? es;
export const locale = pack ? getLocale() : 'es';

/** Cursos del catálogo (título, lema, color, icono e ids de sus unidades). */
export const courses = index.courses;
export const DEFAULT_COURSE = courses[0].id;
export const getCourse = (id) => courses.find((c) => c.id === id);

/** Todas las unidades de todos los cursos (cada una con `courseId`), solo con metadatos de lecciones. */
export const units = index.units.map((u) => ({
  ...u,
  // El índice guarda solo cuántos ejercicios hay cuando sus ids van seguidos (ver scripts/vite-content-plugin.js).
  lessons: u.lessons.map((l) => ({ ...l, graded: Array.isArray(l.graded) ? l.graded : Array.from({ length: l.graded }, (_, i) => `${l.id}e${i + 1}`) })),
}));
export const allLessons = units.flatMap((u) => u.lessons.map((l) => ({ ...l, unitId: u.id, courseId: u.courseId })));

const lessonById = new Map(allLessons.map((l) => [l.id, l]));
const lessonOfStepId = new Map(allLessons.flatMap((l) => l.graded.map((s) => [s, l])));
const unitById = new Map(units.map((u) => [u.id, u]));

export const unitsOf = (courseId) => units.filter((u) => u.courseId === courseId);
export const lessonsOf = (courseId) => allLessons.filter((l) => l.courseId === courseId);
export const getLessonMeta = (id) => lessonById.get(id);
export const unitOfLesson = (id) => lessonById.get(id)?.unitId;
export const courseOfUnit = (id) => unitById.get(id)?.courseId;
export const courseOfLesson = (id) => lessonById.get(id)?.courseId;
/** Puzzles sueltos («pz-<conjunto>-<id>»): no pertenecen a ninguna lección y se cargan con src/chess. */
export const isPuzzle = (id) => id.startsWith('pz-');
export const isGraded = (s) => GRADED_TYPES.includes(s.type);
/** ¿Este id de ejercicio existe en el catálogo actual? (sin cargar la unidad) */
export const stepExists = (id) => lessonOfStepId.has(id) || isPuzzle(id);

export function gradedIdsOfUnit(unitId) {
  return (unitById.get(unitId)?.lessons ?? []).flatMap((l) => l.graded);
}

/** Progreso de un curso: lecciones completadas / total. */
export function courseProgress(courseId, completed) {
  const ls = lessonsOf(courseId);
  const done = ls.filter((l) => completed[l.id]).length;
  return { done, total: ls.length, ratio: ls.length ? done / ls.length : 0 };
}

const unitIndexIn = (unitId) => unitById.get(unitId)?.index ?? -1;

/**
 * Una lección se desbloquea al completar la anterior de su mismo curso.
 * Con una prueba de nivel superada (`placedUnit`), las unidades anteriores de ese curso quedan abiertas
 * y la primera lección de la unidad asignada también.
 */
export function isLessonUnlocked(lessonId, completed, placedUnit = null) {
  const meta = lessonById.get(lessonId);
  if (!meta) return false;
  const ls = lessonsOf(meta.courseId);
  const i = ls.findIndex((l) => l.id === lessonId);
  if (i === 0) return true;
  if (completed[ls[i - 1].id]) return true;
  if (!placedUnit || courseOfUnit(placedUnit) !== meta.courseId) return false;
  const u = unitIndexIn(meta.unitId);
  const p = unitIndexIn(placedUnit);
  return u < p || (u === p && ls[i - 1].unitId !== placedUnit);
}

/** Siguiente lección sugerida de un curso: la primera sin completar a partir de la unidad asignada (si la hay). */
export function nextLessonId(completed, placedUnit = null, courseId = courseOfUnit(placedUnit) ?? DEFAULT_COURSE) {
  const ls = lessonsOf(courseId);
  const from = placedUnit && courseOfUnit(placedUnit) === courseId ? Math.max(0, unitIndexIn(placedUnit)) : 0;
  const pending = (l) => !completed[l.id];
  return ls.find((l) => unitIndexIn(l.unitId) >= from && pending(l))?.id ?? ls.find(pending)?.id ?? null;
}

// --- Carga diferida -------------------------------------------------------
const loaders = import.meta.glob('./courses/*/*/units/*.json', { import: 'default' });
const loaded = new Map(); // unitId -> unidad completa
const pending = new Map();
const stepIndex = new Map(); // stepId -> { step, lesson }

function indexUnit(unit) {
  loaded.set(unit.id, unit);
  const courseId = courseOfUnit(unit.id);
  for (const l of unit.lessons) for (const s of l.steps) stepIndex.set(s.id, { step: s, lesson: { ...l, unitId: unit.id, courseId } });
  return unit;
}

/** Carga (una sola vez) el contenido completo de una unidad, en el idioma activo o el de reserva. */
export function loadUnit(unitId) {
  if (loaded.has(unitId)) return Promise.resolve(loaded.get(unitId));
  if (pending.has(unitId)) return pending.get(unitId);
  const meta = unitById.get(unitId);
  const load = meta && loaders[`./courses/${meta.courseId}/${meta.lang}/units/${unitId}.json`];
  if (!load) return Promise.reject(new Error(`Unidad desconocida: ${unitId}`));
  // El material del curso (figuras, simulaciones) llega a la vez: la lección se pinta ya completa.
  const p = Promise.all([load(), loadKit(meta.courseId)])
    .then(([unit]) => indexUnit(unit))
    .finally(() => pending.delete(unitId));
  pending.set(unitId, p);
  return p;
}

export const loadUnits = (ids) => Promise.all([...new Set(ids)].map(loadUnit));
export const unitOfStep = (stepId) => lessonOfStepId.get(stepId)?.unitId;

/** Carga las unidades que contienen estos ejercicios. */
export async function loadStepsOf(stepIds) {
  const puzzles = stepIds.filter(isPuzzle);
  await Promise.all([
    loadUnits(stepIds.map(unitOfStep).filter(Boolean)),
    puzzles.length && import('../chess/puzzles.js').then((m) => m.stepsById(puzzles)).then(registerSteps),
  ]);
}
/** Añade pasos que no están en ninguna unidad (puzzles). */
export function registerSteps(steps) {
  for (const step of steps) stepIndex.set(step.id, { step });
}

/** Lección completa (solo si su unidad ya está cargada). */
export function getLesson(id) {
  const meta = lessonById.get(id);
  return meta ? loaded.get(meta.unitId)?.lessons.find((l) => l.id === id) : undefined;
}
export const getStep = (id) => stepIndex.get(id)?.step;
export const lessonOfStep = (id) => stepIndex.get(id)?.lesson;
export const isUnitLoaded = (id) => loaded.has(id);
