// Acento por curso: contraste AA garantizado para cualquier tono, en Día y en Noche.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VARS } from '../src/lib/paint.js';
import { accentFor, accentVars, ACCENT_VARS, BG, contrast, packAccent, SURFACE } from '../src/lib/accent.js';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const block = (sel) => new RegExp(`${sel.replace(/[[\]"=]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)[1];
const varOf = (body, name) => new RegExp(`--${name}:\\s*([^;]+);`).exec(body)?.[1].trim();
const THEME = { light: block(':root'), dark: block(':root[data-theme="dark"]') };
const courseHues = ['ia', 'aws', 'trading', 'finanzas', 'pensamiento', 'ajedrez'].map(
  (id) => JSON.parse(readFileSync(new URL(`../src/content/courses/${id}/course.json`, import.meta.url), 'utf8')).hue,
);

describe('acento por curso', () => {
  it('las superficies coinciden con styles.css', () => {
    for (const th of ['light', 'dark']) {
      expect(varOf(THEME[th], 'surface')).toBe(SURFACE[th]);
      expect(varOf(THEME[th], 'bg')).toBe(BG[th]);
    }
  });
  for (const th of ['light', 'dark'])
    it(`AA en ${th === 'light' ? 'Día' : 'Noche'} para los 360 tonos`, () => {
      const bg = varOf(THEME[th], 'bg');
      for (let h = 0; h < 360; h++) {
        const p = accentFor(h, th);
        expect(contrast(p.acc, p['acc-ink']), `acento ${h}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(p['acc-text'], SURFACE[th]), `texto ${h} en tarjeta`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(p['acc-text'], bg), `texto ${h} en fondo`).toBeGreaterThanOrEqual(4.5);
        // En Día se escribe con la tinta del acento sobre el fondo suave; en Noche, con la tinta clara del tema.
        const onSoft = th === 'light' ? p['acc-ink'] : varOf(THEME.dark, 'ink');
        expect(contrast(onSoft, p['acc-soft']), `texto ${h} en fondo suave`).toBeGreaterThanOrEqual(4.5);
      }
    });
  it('cada curso tiene un color propio, bien separado de los demás', () => {
    for (const [i, a] of courseHues.entries())
      for (const b of courseHues.slice(i + 1)) expect(Math.min(Math.abs(a - b), 360 - Math.abs(a - b))).toBeGreaterThanOrEqual(30);
  });
  it('genera las variables de los dos temas', () => {
    const v = accentVars(28);
    expect(Object.keys(v).sort()).toEqual(
      ['--hue', ...['d', 'n'].flatMap((t) => [`--acc-${t}`, `--acc-${t}-ink`, `--acc-${t}-lo`, `--acc-${t}-soft`, `--acc-${t}-text`])].sort(),
    );
    expect(v['--acc-d']).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('el paquete del índice trae los diez colores en el orden de las variables', () => {
    const packed = packAccent(212);
    expect(packed).toMatch(/^[0-9a-f]{60}$/);
    expect(ACCENT_VARS).toHaveLength(10);
    expect(VARS).toEqual(ACCENT_VARS);
    expect('#' + packed.slice(0, 6)).toBe(accentFor(212, 'light').acc);
    expect('#' + packed.slice(30, 36)).toBe(accentFor(212, 'dark').acc);
  });
});
