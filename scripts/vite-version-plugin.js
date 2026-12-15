// Plugin de Vite: calcula la versión visible (git describe · commit · fecha UTC),
// la inyecta como __APP_VERSION__, emite dist/version.json y genera el service worker
// con una caché versionada: el núcleo al instalar y cada curso al usarlo (ver precache.js).
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CLIPS_DIR } from '../src/lib/clips.js';
import { POSES, poseUrl } from '../src/lib/poses.js';
import { splitPrecache } from './precache.js';

const { locales, defaultLocale } = JSON.parse(readFileSync(new URL('../src/content/catalog.json', import.meta.url), 'utf8'));

function git(cmd) {
  try {
    return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return '';
  }
}

export function getVersionInfo() {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const tagged = git('describe --tags --always');
  // Sin etiquetas, `git describe --always` devuelve solo el hash: usamos la versión del package.json.
  const describe = tagged.startsWith('v') ? tagged : `v${pkg.version}`;
  const commit = git('rev-parse --short HEAD') || 'dev';
  const date = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  return { version: describe, pkgVersion: pkg.version, commit, date };
}

export function versionPlugin() {
  const info = getVersionInfo();
  const swTemplate = fileURLToPath(new URL('./sw-template.js', import.meta.url));
  return {
    name: 'aprendeia-version',
    // Después de Vite, que retira de la lista los fragmentos que solo traían CSS.
    enforce: 'post',
    config() {
      return { define: { __APP_VERSION__: JSON.stringify(info) } };
    },
    generateBundle(_opts, bundle) {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(info, null, 2) + '\n' });
      const { core, courses } = splitPrecache(bundle, { locales, defaultLocale });
      // Sin conexión bastan las poses a 256 y 512 px; la de 1024 y las animaciones se guardan al usarlas.
      const mascot = POSES.flatMap((p) => [poseUrl(p, 256), poseUrl(p, 512)]);
      const cacheId = `${info.version}-${info.commit}-${Date.now().toString(36)}`;
      const sw = readFileSync(swTemplate, 'utf8')
        .replace('__CLIPS_DIR__', JSON.stringify(CLIPS_DIR))
        .replace('__CACHE_ID__', JSON.stringify(cacheId))
        .replace('__COURSES__', JSON.stringify(courses))
        .replace('__PRECACHE__', JSON.stringify(['./', ...core, 'iconos/lector-32.png', 'iconos/lector-192.png', ...mascot]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
    },
  };
}
