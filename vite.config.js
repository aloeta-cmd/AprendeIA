import { defineConfig } from 'vite';
import { versionPlugin } from './scripts/vite-version-plugin.js';
import { contentPlugin } from './scripts/vite-content-plugin.js';
import { brandPlugin, loadBrand } from './scripts/vite-brand-plugin.js';

export default defineConfig({
  // BASE=/ permite servir la compilación en la raíz (Lighthouse CI); en producción, la ruta de brand.config.json (GitHub Pages).
  base: process.env.BASE ?? loadBrand().basePath,
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  plugins: [versionPlugin(), contentPlugin(), brandPlugin()],
  // Lo que se necesita para pintar el inicio, en un solo archivo: menos peticiones y mejor compresión.
  build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'inicio', tags: ['$initial'] }] } } } },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
