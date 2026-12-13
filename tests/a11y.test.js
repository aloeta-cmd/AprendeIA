import { describe, expect, it } from 'vitest';
import { radioKeyTarget } from '../src/lib/radiokeys.js';
import { titleFor } from '../src/router.js';

// Mini DOM falso: suficiente para la lógica de navegación con flechas.
function fakeGroup(n, disabled = []) {
  const group = { radios: [], getAttribute: (k) => (k === 'role' ? 'radiogroup' : null) };
  group.querySelectorAll = () => group.radios;
  for (let i = 0; i < n; i++) {
    const r = { i, disabled: disabled.includes(i), getAttribute: (k) => (k === 'role' ? 'radio' : null) };
    r.closest = () => group;
    group.radios.push(r);
  }
  return group;
}

describe('flechas en grupos de opciones', () => {
  it('avanza, retrocede y da la vuelta', () => {
    const g = fakeGroup(3);
    expect(radioKeyTarget(g.radios[0], 'ArrowRight').i).toBe(1);
    expect(radioKeyTarget(g.radios[0], 'ArrowUp').i).toBe(2);
    expect(radioKeyTarget(g.radios[2], 'ArrowDown').i).toBe(0);
  });
  it('salta opciones desactivadas e ignora otras teclas', () => {
    const g = fakeGroup(3, [1]);
    expect(radioKeyTarget(g.radios[0], 'ArrowRight').i).toBe(2);
    expect(radioKeyTarget(g.radios[0], 'Enter')).toBe(null);
  });
});

describe('títulos de página', () => {
  it('cada pantalla tiene su título', () => {
    expect(titleFor('/')).toBe('Ruta');
    expect(titleFor('/progreso')).toBe('Progreso');
    expect(titleFor('/leccion/u1l1')).toBe('Lección');
  });
});
