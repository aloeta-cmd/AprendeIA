// Lógica del tema (Día / Noche / Automático): resolución, preferencia guardada, script sin destello de index.html
// y que la barra del navegador use el mismo color que el cielo de cada tema.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { BAR, getThemePref, isLite, resolveTheme, THEME_KEY, THEMES } from '../src/lib/theme.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');

function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}
afterEach(() => {
  delete globalThis.localStorage;
});

describe('resolveTheme', () => {
  it('Automático sigue al dispositivo', () => {
    expect(resolveTheme('auto', true)).toBe('dark');
    expect(resolveTheme('auto', false)).toBe('light');
  });
  it('Día y Noche ignoran al dispositivo', () => {
    for (const sys of [true, false]) {
      expect(resolveTheme('light', sys)).toBe('light');
      expect(resolveTheme('dark', sys)).toBe('dark');
    }
  });
  it('las tres opciones del selector, en orden', () => {
    expect(THEMES).toEqual(['auto', 'light', 'dark']);
  });
});

describe('preferencia guardada', () => {
  it('por defecto es Automático', () => {
    expect(getThemePref()).toBe('auto');
    globalThis.localStorage = fakeStorage();
    expect(getThemePref()).toBe('auto');
  });
  it('lee Día y Noche y descarta valores desconocidos', () => {
    globalThis.localStorage = fakeStorage({ [THEME_KEY]: 'dark' });
    expect(getThemePref()).toBe('dark');
    globalThis.localStorage = fakeStorage({ [THEME_KEY]: 'sepia' });
    expect(getThemePref()).toBe('auto');
  });
  it('si el almacenamiento falla, Automático', () => {
    globalThis.localStorage = {
      getItem() {
        throw new Error('bloqueado');
      },
    };
    expect(getThemePref()).toBe('auto');
  });
});

describe('script de index.html (antes del primer pintado)', () => {
  const src = /<script>([\s\S]*?)<\/script>/.exec(read('index.html'))[1];
  const run = (stored, systemDark) => {
    const el = { dataset: {} };
    const ls = { getItem: () => stored };
    new Function('localStorage', 'matchMedia', 'document', src)(ls, () => ({ matches: systemDark }), { documentElement: el });
    return el.dataset.theme;
  };
  it('coincide con resolveTheme en todos los casos', () => {
    for (const pref of [null, ...THEMES, 'raro'])
      for (const sys of [true, false]) expect(run(pref, sys)).toBe(resolveTheme(THEMES.includes(pref) ? pref : 'auto', sys));
  });
});

describe('colores del tema', () => {
  const css = read('src/styles.css');
  const block = (sel) => new RegExp(`${sel.replace(/[[\]"=]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)[1];
  const varOf = (body, name) => new RegExp(`--${name}:\\s*([^;]+);`).exec(body)?.[1].trim();
  it('la barra del navegador usa el cielo de cada tema', () => {
    expect(varOf(block(':root'), 'sky-top')).toBe(BAR.light);
    expect(varOf(block(':root[data-theme="dark"]'), 'sky-top')).toBe(BAR.dark);
  });
  it('index.html arranca con el color de Día', () => {
    expect(read('index.html')).toContain(`<meta name="theme-color" content="${BAR.light}" />`);
  });
});

describe('paisaje ligero (html.lite)', () => {
  it('equipos normales tienen el paisaje animado', () => {
    expect(isLite()).toBe(false);
    expect(isLite({ cores: 4, memory: 4 })).toBe(false);
  });
  it('se aquieta con reducir movimiento, ahorro de datos o equipos modestos', () => {
    expect(isLite({ reducedMotion: true })).toBe(true);
    expect(isLite({ saveData: true })).toBe(true);
    expect(isLite({ cores: 2 })).toBe(true);
    expect(isLite({ memory: 1 })).toBe(true);
  });
});

describe('contraste AA de los textos en Día y en Noche', () => {
  const css = read('src/styles.css');
  const block = (sel) => new RegExp(`${sel.replace(/[[\]"=]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)[1];
  const day = block(':root');
  const night = block(':root[data-theme="dark"]');
  // Noche hereda de :root lo que no redefine.
  const val = (body, name) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6})\\s*;`).exec(body)?.[1] ?? new RegExp(`--${name}:\\s*(#[0-9a-f]{6})\\s*;`).exec(day)?.[1];
  // [texto, fondo, mínimo]: 4,5 para texto normal; 3 para el anillo de foco y los iconos grandes.
  const PAIRS = [
    ['ink', 'bg', 4.5],
    ['ink', 'surface', 4.5],
    ['ink', 'surface-2', 4.5],
    ['ink-soft', 'surface', 4.5],
    ['ink-soft', 'bg', 4.5],
    ['ok-ink', 'ok-sheet', 4.5],
    ['bad', 'bad-sheet', 4.5],
    ['ink', 'ok-sheet', 4.5],
    ['ink', 'bad-sheet', 4.5],
    ['done-ink', 'done', 4.5],
    ['ice-ink', 'ice', 3],
    ['ice-lock-ink', 'ice-lock', 3],
    ['focus', 'bg', 3],
    ['focus', 'surface', 3],
  ];
  for (const [name, body] of [
    ['Día', day],
    ['Noche', night],
  ])
    it(name, async () => {
      const { contrast } = await import('../src/lib/accent.js');
      for (const [fg, bg, min] of PAIRS) {
        expect(contrast(val(body, fg), val(body, bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(min);
      }
    });
});
