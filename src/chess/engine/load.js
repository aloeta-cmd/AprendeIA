// Descarga del motor (solo con permiso de la persona) y acceso al worker compartido.
// Los archivos quedan en una caché propia que sobrevive a las versiones de la app (ver scripts/sw-template.js).
import { ENGINE } from './build.js';
import { Engine } from './uci.js';

const CACHE = 'aprendeia-motor';
const url = (f) => new URL(import.meta.env.BASE_URL + f.path, location.href).href;
const MATCH = { ignoreVary: true };
let engine = null;

// Módulo mínimo con una instrucción SIMD: la build de Stockfish la necesita (Safari 16.4 o posterior).
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
export const supported = () => typeof Worker === 'function' && typeof WebAssembly === 'object' && WebAssembly.validate(SIMD);

export async function isDownloaded() {
  if (engine && !engine.dead) return true;
  if (!globalThis.caches) return false;
  const c = await caches.open(CACHE);
  return !!(await c.match(url(ENGINE.js), MATCH)) && !!(await c.match(url(ENGINE.wasm), MATCH));
}

/** Baja los dos archivos comprobando su huella y borra versiones anteriores del motor. */
export async function download() {
  const files = [ENGINE.js, ENGINE.wasm];
  const got = await Promise.all(
    files.map(async (f) => {
      const res = await fetch(url(f), { integrity: f.integrity });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    }),
  );
  if (!globalThis.caches) return;
  const c = await caches.open(CACHE);
  await Promise.all(files.map((f, i) => c.put(url(f), got[i])));
  const keep = files.map(url);
  for (const k of await c.keys()) if (!keep.includes(k.url)) await c.delete(k);
}

/** Motor compartido por toda la app; se crea al primer uso y se rehace si se cerró por un error. */
export function getEngine() {
  if (!engine || engine.dead) engine = new Engine(new Worker(url(ENGINE.js)));
  return engine;
}
