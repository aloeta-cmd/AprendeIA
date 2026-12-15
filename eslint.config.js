// ESLint (formato plano). Reglas recomendadas + hooks de Preact + evitar sombras de nombres
// (p. ej. una variable local «t» que tape la función de traducción).
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist/', 'coverage/', '.lighthouseci/', 'public/'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'no-shadow': ['error', { builtinGlobals: false, hoist: 'functions', allow: ['_'] }],
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      eqeqeq: ['error', 'smart'],
      'prefer-const': 'error',
    },
  },
  // Constantes que Vite inyecta en compilación.
  { files: ['src/**'], languageOptions: { globals: { __APP_VERSION__: 'readonly' } } },
  {
    files: ['scripts/sw-template.js'],
    languageOptions: { globals: { __CACHE_ID__: 'readonly', __PRECACHE__: 'readonly', __COURSES__: 'readonly', __CLIPS_DIR__: 'readonly' } },
  },
];
