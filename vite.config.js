import { defineConfig } from 'vite';
import { versionPlugin } from './scripts/vite-version-plugin.js';
import { contentPlugin } from './scripts/vite-content-plugin.js';

export default defineConfig({
  // BASE=/ permite servir la compilación en la raíz (Lighthouse CI); en producción, GitHub Pages usa /AprendeIA/.
  base: process.env.BASE ?? '/AprendeIA/',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  plugins: [versionPlugin(), contentPlugin()],
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
