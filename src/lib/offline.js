// Cursos sin conexión. El service worker (scripts/sw-template.js) solo guarda de entrada el núcleo de la app;
// aquí se le dice qué cursos se usan, para que los guarde enteros y los conserve al actualizar.
import { courseOfLesson, courses, isPuzzle, unitOfStep, courseOfUnit } from '../content/index.js';
import { lang } from '../i18n/index.js';

/** Cursos que esta persona usa: el abierto y todos los que tienen progreso o repasos pendientes. */
export function usedCourses({ currentCourse, completed = {}, cards = {} }) {
  const ids = new Set([currentCourse]);
  for (const id of Object.keys(completed)) ids.add(courseOfLesson(id));
  for (const id of Object.keys(cards)) ids.add(isPuzzle(id) ? 'ajedrez' : courseOfUnit(unitOfStep(id)));
  return courses.map((c) => c.id).filter((id) => ids.has(id));
}

export function keepCourses(state) {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({ type: 'COURSES', ids: usedCourses(state), locale: lang })).catch(() => {});
}

/**
 * Tras publicar una versión nueva, los fragmentos de la anterior desaparecen del servidor. Si uno falla por eso,
 * recarga la app (una sola vez por versión) y devuelve true.
 */
export async function reloadIfOutdated() {
  const KEY = 'aprendeia:recarga';
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' });
    const v = await res.json();
    if (!res.ok || v.date === __APP_VERSION__.date || sessionStorage.getItem(KEY) === v.date) return false;
    sessionStorage.setItem(KEY, v.date);
    location.reload();
    return true;
  } catch {
    return false; // sin conexión o sin almacenamiento
  }
}
