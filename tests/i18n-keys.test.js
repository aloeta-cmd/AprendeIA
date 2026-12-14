// Toda clave literal t('…') usada en el código existe en los textos en español.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import es from '../src/i18n/es.json';

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.jsx?$/.test(f) ? [join(dir, f)] : []));
const has = (key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), es) !== undefined;

describe('claves de traducción', () => {
  const used = files('src')
    .filter((f) => !f.endsWith(join('i18n', 'index.js'))) // su comentario de ejemplo
    .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bt\(\s*'([\w.]+)'/g)].map((m) => [m[1], f]))
    .filter(([k]) => !k.endsWith('.')); // prefijos de claves dinámicas («profile.themes.» + tema)
  it('hay claves que revisar', () => expect(used.length).toBeGreaterThan(100));
  it.each(used.map(([k, f]) => [`${k} (${f})`, k]))('%s existe', (_, key) => {
    expect(has(key)).toBe(true);
  });
});
