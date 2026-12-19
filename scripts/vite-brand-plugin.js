// Marca configurable (brand.config.json): la inyecta en index.html (%BRAND_*%), genera el manifiesto PWA
// y la expone a la app como «virtual:brand».
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const loadBrand = (file = resolve('brand.config.json')) => JSON.parse(readFileSync(file, 'utf8'));

export function manifestFor(brand, lang = 'es') {
  return {
    name: `${brand.name} — ${brand.tagline[lang]}`,
    short_name: brand.name,
    description: brand.description[lang],
    lang,
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'portrait',
    background_color: brand.backgroundColor,
    theme_color: brand.themeColor,
    categories: ['education'],
    // Si cambia el dibujo, cambia también el nombre: una app ya instalada solo renueva el icono si cambia su URL.
    icons: [
      { src: 'iconos/lector-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'iconos/lector-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'iconos/lector-maskable-v2-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

const ID = 'virtual:brand';
const RESOLVED = '\0' + ID;

export function brandPlugin(file = resolve('brand.config.json')) {
  const brand = loadBrand(file);
  const manifest = JSON.stringify(manifestFor(brand), null, 2);
  return {
    name: 'aprendeia-brand',
    resolveId: (id) => (id === ID ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      this.addWatchFile(file);
      const { name, mascot, tagline, wordmark = [name, ''] } = brand;
      return `export default ${JSON.stringify({ name, mascot, tagline, wordmark })};`;
    },
    transformIndexHtml: (html) =>
      html.replaceAll('%BRAND_NAME%', brand.name).replaceAll('%BRAND_THEME%', brand.themeColor).replaceAll('%BRAND_DESCRIPTION%', brand.description.es),
    // Servidor de desarrollo: el manifiesto se sirve al vuelo.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.endsWith('/manifest.webmanifest')) return next();
        res.setHeader('Content-Type', 'application/manifest+json');
        res.end(manifest);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest });
    },
  };
}
