import { defineConfig } from 'vite';
import { versionPlugin } from './scripts/vite-version-plugin.js';

export default defineConfig({
  base: '/AprendeIA/',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  plugins: [versionPlugin()],
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
