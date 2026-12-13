// Carga diferida de unidades: el índice no trae los pasos; loadUnit los trae bajo demanda y los cachea.
import { describe, expect, it } from 'vitest';
import { allLessons, getLesson, getStep, isUnitLoaded, lessonOfStep, loadStepsOf, loadUnit, units } from '../src/content/index.js';

describe('carga diferida', () => {
  it('el índice ligero no incluye pasos', () => {
    expect(units.length).toBeGreaterThanOrEqual(11);
    expect(allLessons.every((l) => !('steps' in l))).toBe(true);
  });
  it('loadUnit trae la unidad completa y la deja accesible de forma síncrona', async () => {
    expect(isUnitLoaded('u2')).toBe(false);
    const u = await loadUnit('u2');
    expect(u.lessons[0].steps.length).toBeGreaterThan(0);
    expect(isUnitLoaded('u2')).toBe(true);
    const first = u.lessons[0].steps[0];
    expect(getStep(first.id)).toEqual(first);
    expect(getLesson(u.lessons[0].id).steps).toBe(u.lessons[0].steps);
    expect(lessonOfStep(first.id).unitId).toBe('u2');
    expect(await loadUnit('u2')).toBe(u); // cacheado
  });
  it('loadStepsOf carga solo las unidades necesarias para un repaso', async () => {
    await loadStepsOf(['u3l1e1', 'u5l1e1']);
    expect(isUnitLoaded('u3') && isUnitLoaded('u5')).toBe(true);
    expect(isUnitLoaded('u9')).toBe(false);
    expect(getStep('u3l1e1')).toBeTruthy();
  });
  it('una unidad inexistente falla con un error claro', async () => {
    await expect(loadUnit('u99')).rejects.toThrow();
  });
});
