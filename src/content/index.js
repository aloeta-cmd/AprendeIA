// API del temario. El índice (unidades, lecciones, ids corregibles) está siempre disponible;
// el contenido completo de cada unidad se carga bajo demanda, en un fragmento JS propio.
import courseIndex from 'virtual:course-index';
import { GRADED_TYPES } from './types.js';
import { getLocale } from '../i18n/locale.js';

export const locale = getLocale() in courseIndex.locales ? getLocale() : courseIndex.defaultLocale;

/** Unidades del idioma activo, solo con metadatos de lecciones (sin pasos). */
export const units = courseIndex.locales[locale];
export const allLessons = units.flatMap((u) => u.lessons.map((l) => ({ ...l, unitId: u.id })));

const lessonById = new Map(allLessons.map((l) => [l.id, l]));
const lessonOfStepId = new Map(allLessons.flatMap((l) => l.graded.map((s) => [s, l])));

export const getLessonMeta = (id) => lessonById.get(id);
export const unitOfLesson = (id) => lessonById.get(id)?.unitId;
export const isGraded = (s) => GRADED_TYPES.includes(s.type);
/** ¿Este id de ejercicio existe en el temario actual? (sin cargar la unidad) */
export const stepExists = (id) => lessonOfStepId.has(id);

export function gradedIdsOfUnit(unitId) {
  return (units.find((u) => u.id === unitId)?.lessons ?? []).flatMap((l) => l.graded);
}

const unitIndex = (unitId) => units.findIndex((u) => u.id === unitId);

/**
 * Una lección se desbloquea al completar la anterior en el orden del temario.
 * Con una prueba de nivel superada (`placedUnit`), las unidades anteriores quedan abiertas
 * y la primera lección de la unidad asignada también.
 */
export function isLessonUnlocked(lessonId, completed, placedUnit = null) {
  const i = allLessons.findIndex((l) => l.id === lessonId);
  if (i <= 0) return i === 0;
  if (completed[allLessons[i - 1].id]) return true;
  if (!placedUnit) return false;
  const u = unitIndex(allLessons[i].unitId);
  const p = unitIndex(placedUnit);
  return u < p || (u === p && allLessons[i - 1].unitId !== placedUnit);
}

/** Siguiente lección sugerida: la primera sin completar a partir de la unidad asignada (si la hay). */
export function nextLessonId(completed, placedUnit = null) {
  const from = placedUnit ? Math.max(0, unitIndex(placedUnit)) : 0;
  const pending = (l) => !completed[l.id];
  return allLessons.find((l) => unitIndex(l.unitId) >= from && pending(l))?.id ?? allLessons.find(pending)?.id ?? null;
}

// --- Carga diferida -------------------------------------------------------
const loaders = import.meta.glob('./*/units/*.json', { import: 'default' });
const loaded = new Map(); // unitId -> unidad completa
const pending = new Map();
const stepIndex = new Map(); // stepId -> { step, lesson }

function indexUnit(unit) {
  loaded.set(unit.id, unit);
  for (const l of unit.lessons) for (const s of l.steps) stepIndex.set(s.id, { step: s, lesson: { ...l, unitId: unit.id } });
  return unit;
}

/** Carga (una sola vez) el contenido completo de una unidad, en el idioma activo o el de reserva. */
export function loadUnit(unitId) {
  if (loaded.has(unitId)) return Promise.resolve(loaded.get(unitId));
  if (pending.has(unitId)) return pending.get(unitId);
  const meta = units.find((u) => u.id === unitId);
  const load = meta && loaders[`./${meta.lang}/units/${unitId}.json`];
  if (!load) return Promise.reject(new Error(`Unidad desconocida: ${unitId}`));
  const p = load()
    .then(indexUnit)
    .finally(() => pending.delete(unitId));
  pending.set(unitId, p);
  return p;
}

export const loadUnits = (ids) => Promise.all([...new Set(ids)].map(loadUnit));
export const unitOfStep = (stepId) => lessonOfStepId.get(stepId)?.unitId;

/** Carga las unidades que contienen estos ejercicios. */
export const loadStepsOf = (stepIds) => loadUnits(stepIds.map(unitOfStep).filter(Boolean));

/** Lección completa (solo si su unidad ya está cargada). */
export function getLesson(id) {
  const meta = lessonById.get(id);
  return meta ? loaded.get(meta.unitId)?.lessons.find((l) => l.id === id) : undefined;
}
export const getStep = (id) => stepIndex.get(id)?.step;
export const lessonOfStep = (id) => stepIndex.get(id)?.lesson;
export const isUnitLoaded = (id) => loaded.has(id);
