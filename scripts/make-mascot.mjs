// Prepara las imágenes de la mascota a partir de los renders de Blender, sin dependencias:
// usa el <canvas> de Chrome headless para recortar, reducir y codificar en WebP. Las animaciones ya vienen codificadas: se copian.
//   node scripts/make-mascot.mjs <carpeta de renders>   (o: npm run mascot -- <carpeta>)
// La carpeta debe tener poses/<pose>.png, anim/<clip>/<clip>_384.{webm,webp} e icono/icono_azul_*.png.
// Variables: CHROME (ruta del navegador).
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLIPS, clipUrl, CLIPS_DIR } from '../src/lib/clips.js';
import { POSES, SIZES } from '../src/lib/poses.js';

const SRC = process.argv[2];
if (!SRC || !existsSync(join(SRC, 'poses'))) throw new Error('Uso: node scripts/make-mascot.mjs <carpeta con poses/, anim/ e icono/>');
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(
  (p) => p && existsSync(p),
);
if (!CHROME) throw new Error('No se encontró Chrome; define CHROME=/ruta/al/navegador');

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const OUT = join(PUBLIC, 'mascota');
const PORT = 9300 + Math.floor(Math.random() * 600);
const BLUE = '#136FDB';
const FADE = 0.1; // la sombra se desvanece antes de llegar a los bordes laterales

const profile = mkdtempSync(join(tmpdir(), 'aprendeia-mascota-'));
const chrome = spawn(
  CHROME,
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'],
  {
    stdio: 'ignore',
  },
);
const cleanup = () => {
  chrome.kill();
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    /* Chrome aún está cerrando: lo borra el sistema */
  }
};
process.on('exit', cleanup);

async function pageUrl() {
  for (let i = 0; i < 50; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* Chrome aún arrancando */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Chrome no respondió');
}
const ws = new WebSocket(await pageUrl());
await new Promise((r) => (ws.onopen = r));
let seq = 0;
const pending = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  pending.get(d.id)?.(d);
  pending.delete(d.id);
};
async function ev(expression) {
  const r = await new Promise((ok) => {
    const id = ++seq;
    pending.set(id, ok);
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
  });
  if (r.error || r.result.exceptionDetails) throw new Error(r.error?.message ?? r.result.exceptionDetails.exception?.description);
  return r.result.result.value;
}

await ev(`
  window.$load = async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); window.$img = i; return true; };
  // Dibuja el recorte cuadrado [x, y, lado] a size px; con bg pinta fondo y con pad deja margen.
  window.$draw = async (size, [x, y, s], { type = 'image/webp', q = 0.82, bg = null, pad = 0, fade = 0 } = {}) => {
    const W = $img.naturalWidth; let src = $img, sx = x * W, sy = y * W, sw = s * W;
    const inner = Math.round(size * (1 - 2 * pad));
    while (sw / 2 > inner) { const h = Math.round(sw / 2), t = new OffscreenCanvas(h, h), k = t.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(src, sx, sy, sw, sw, 0, 0, h, h); src = t; sx = sy = 0; sw = h; }
    const c = new OffscreenCanvas(size, size), k = c.getContext('2d'); k.imageSmoothingQuality = 'high';
    if (bg) { k.fillStyle = bg; k.fillRect(0, 0, size, size); }
    k.drawImage(src, sx, sy, sw, sw, (size - inner) / 2, size - inner, inner, inner); // apoyado abajo
    if (fade) { const g = k.createLinearGradient(0, 0, size, 0); g.addColorStop(0, 'transparent'); g.addColorStop(fade, '#000'); g.addColorStop(1 - fade, '#000'); g.addColorStop(1, 'transparent'); k.globalCompositeOperation = 'destination-in'; k.fillStyle = g; k.fillRect(0, 0, size, size); }
    const u = new Uint8Array(await (await c.convertToBlob({ type, quality: q })).arrayBuffer());
    let r = ''; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(r);
  };
  true`);
const load = (file) => ev(`$load('${readFileSync(file).toString('base64')}')`);
const draw = async (size, crop, opts = {}) => Buffer.from(await ev(`$draw(${size}, ${JSON.stringify(crop)}, ${JSON.stringify(opts)})`), 'base64');
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

mkdirSync(OUT, { recursive: true });
// Recorte común (fracciones del render): quita el margen vacío y deja sitio a los saltos. El CSS de `.mascot .clip`
// aplica este mismo recorte a las animaciones; si cambia aquí, hay que cambiarlo allí.
const crop = [0.0626, 0.0332, 0.9372];

for (const p of POSES) {
  await load(join(SRC, 'poses', `${p}.png`));
  const sizes = [];
  for (const s of SIZES) {
    const buf = await draw(s, crop, { fade: FADE });
    writeFileSync(join(OUT, `${p}-${s}.webp`), buf);
    sizes.push(`${s}: ${kb(buf.length)}`);
  }
  console.log(p.padEnd(14), sizes.join(' · '));
}
mkdirSync(join(PUBLIC, CLIPS_DIR), { recursive: true });
for (const c of Object.keys(CLIPS)) for (const f of ['webm', 'webp']) copyFileSync(join(SRC, 'anim', c, `${c}_384.${f}`), join(PUBLIC, clipUrl(c, f)));

// Iconos de la PWA y favicon.
await load(join(SRC, 'icono', 'icono_azul_1024.png'));
const full = [0, 0, 1];
const png = { type: 'image/png' };
for (const [name, size, opts] of [
  ['icon-192.png', 192, png],
  ['icon-512.png', 512, png],
  ['icon-maskable-512.png', 512, { ...png, bg: BLUE, pad: 0.08 }],
  ['favicon-48.png', 48, png],
]) {
  const buf = await draw(size, full, opts);
  writeFileSync(join(PUBLIC, name), buf);
  console.log(name.padEnd(22), kb(buf.length));
}
ws.close();
process.exit(0); // el manejador de «exit» cierra Chrome
