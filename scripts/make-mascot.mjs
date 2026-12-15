// Prepara las imágenes de la mascota a partir de los renders de Blender, sin dependencias:
// usa el <canvas> de Chrome headless para recortar, reducir y codificar en WebP, y monta aquí las animaciones.
//   node scripts/make-mascot.mjs <carpeta de renders>   (o: npm run mascot -- <carpeta>)
// La carpeta debe tener poses/<pose>.png, anim/<nombre>/NNNN.png e icono/icono_azul_*.png.
// Variables: CHROME (ruta del navegador).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { animatedWebp } from './webp-anim.mjs';
import { ANIMS, POSES, SIZES } from '../src/lib/poses.js';

const SRC = process.argv[2];
if (!SRC || !existsSync(join(SRC, 'poses'))) throw new Error('Uso: node scripts/make-mascot.mjs <carpeta con poses/, anim/ e icono/>');
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(
  (p) => p && existsSync(p),
);
if (!CHROME) throw new Error('No se encontró Chrome; define CHROME=/ruta/al/navegador');

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const OUT = join(PUBLIC, 'mascota');
const PORT = 9300 + Math.floor(Math.random() * 600);
const ANIM_SIZE = 360;
const ANIM_STEP = 2; // un fotograma de cada dos: 24 por bucle
const LOOP_MS = 2000;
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
  // Caja del dibujo (fracciones 0..1) para recortar el margen vacío.
  window.$box = () => {
    const n = 256, c = new OffscreenCanvas(n, n), x = c.getContext('2d'); x.drawImage($img, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data; let a = n, b = n, e = 0, f = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3] > 40) { a = Math.min(a, i); b = Math.min(b, j); e = Math.max(e, i + 1); f = Math.max(f, j + 1); }
    return [a / n, b / n, e / n, f / n];
  };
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
const frames = Object.fromEntries(
  ANIMS.map((a) => [
    a,
    readdirSync(join(SRC, 'anim', a))
      .filter((f) => f.endsWith('.png'))
      .sort()
      .filter((_, i) => i % ANIM_STEP === 0)
      .map((f) => join(SRC, 'anim', a, f)),
  ]),
);

// El mismo recorte para todas las poses y animaciones: así se pueden intercambiar sin saltos.
const u = [1, 1, 0, 0];
for (const f of [...POSES.map((p) => join(SRC, 'poses', `${p}.png`)), ...Object.values(frames).flat()]) {
  await load(f);
  const b = await ev('$box()');
  u[0] = Math.min(u[0], b[0]);
  u[1] = Math.min(u[1], b[1]);
  u[2] = Math.max(u[2], b[2]);
  u[3] = Math.max(u[3], b[3]);
}
const side = Math.min(1, Math.max(u[2] - u[0], u[3] - u[1]) + 0.02);
const clamp = (v) => Math.max(0, Math.min(1 - side, v));
const crop = [clamp((u[0] + u[2] - side) / 2), clamp(u[3] + 0.01 - side), side];
console.log('caja común', u.map((v) => v.toFixed(3)).join(' '), '· recorte', crop.map((v) => v.toFixed(3)).join(' '));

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
for (const a of ANIMS) {
  const out = [];
  for (const f of frames[a]) {
    await load(f);
    out.push(await draw(ANIM_SIZE, crop, { q: 0.7, fade: FADE }));
  }
  const buf = animatedWebp(out, ANIM_SIZE, ANIM_SIZE, Math.round(LOOP_MS / out.length));
  writeFileSync(join(OUT, `${a}.webp`), buf);
  console.log(a.padEnd(14), `${out.length} fotogramas · ${kb(buf.length)}`);
}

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
