// Genera los iconos PNG de la PWA (192, 512 y maskable) sin dependencias:
// rasterizador mínimo con antialiasing por supermuestreo + codificador PNG con zlib.
// Uso: npm run icons
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const BG = hex('#16123a');
const VIOLET = hex('#7c5cff');
const LILAC = hex('#a993ff');
const AMBER = hex('#ffb547');
const WHITE = [255, 255, 255];

/** Escena en coordenadas 0..64 (como icon.svg). Devuelve el color en (x, y) o null. */
function makeScene(pad) {
  // pad: margen extra para el icono maskable (zona segura)
  const s = (64 - 2 * pad) / 64;
  const T = (x, y) => [(x - pad) / s, (y - pad) / s];
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const segDist = (px, py, ax, ay, bx, by) => {
    const vx = bx - ax,
      vy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
    return dist(px, py, ax + t * vx, ay + t * vy);
  };
  const quad = (t, a, c, b) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b;
  const curve = (ax, ay, cx, cy, bx, by, n = 24) => Array.from({ length: n + 1 }, (_, i) => [quad(i / n, ax, cx, bx), quad(i / n, ay, cy, by)]);
  const nearPolyline = (px, py, pts, w) => {
    for (let i = 0; i < pts.length - 1; i++) if (segDist(px, py, ...pts[i], ...pts[i + 1]) <= w) return true;
    return false;
  };
  const axon = curve(40, 46, 48, 54, 56, 52);
  const mouth = curve(27, 41, 32, 45, 37, 41);

  return (X, Y, full) => {
    const [x, y] = T(X, Y);
    // dibujar de delante hacia atrás
    if (dist(x, y, 26.6, 34.6) <= 1.6 || dist(x, y, 38.6, 34.6) <= 1.6) return BG;
    if (dist(x, y, 26, 34) <= 3.2 || dist(x, y, 38, 34) <= 3.2) return WHITE;
    if (nearPolyline(x, y, mouth, 1.1)) return BG;
    if (dist(x, y, 32, 36) <= 16) return VIOLET;
    if (dist(x, y, 56, 52) <= 4 || nearPolyline(x, y, axon, 1.75)) return AMBER;
    for (const [cx, cy, ex, ey] of [
      [22, 22, 14, 13],
      [32, 18, 32, 8],
      [42, 22, 50, 13],
    ]) {
      if (dist(x, y, ex, ey) <= 3 || segDist(x, y, cx, cy, ex, ey) <= 1.5) return LILAC;
    }
    if (full) return BG;
    // icono normal: fondo con esquinas redondeadas (r=14)
    const r = 14;
    const qx = Math.max(r - X, 0, X - (64 - r));
    const qy = Math.max(r - Y, 0, Y - (64 - r));
    return Math.hypot(qx, qy) <= r ? BG : null;
  };
}

function render(size, { pad = 0, full = false } = {}) {
  const scene = makeScene(pad);
  const SS = 4;
  const px = Buffer.alloc(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0;
      for (let sj = 0; sj < SS; sj++)
        for (let si = 0; si < SS; si++) {
          const c = scene(((i + (si + 0.5) / SS) / size) * 64, ((j + (sj + 0.5) / SS) / size) * 64, full);
          if (c) {
            r += c[0];
            g += c[1];
            b += c[2];
            a += 1;
          }
        }
      const o = (j * size + i) * 4;
      if (a) {
        px[o] = r / a;
        px[o + 1] = g / a;
        px[o + 2] = b / a;
      }
      px[o + 3] = Math.round((a / (SS * SS)) * 255);
    }
  return png(size, size, px);
}

function crc32(buf) {
  let c,
    crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = new URL('../public/', import.meta.url);
writeFileSync(new URL('icon-192.png', out), render(192));
writeFileSync(new URL('icon-512.png', out), render(512));
writeFileSync(new URL('icon-maskable-512.png', out), render(512, { pad: 9, full: true }));
console.log('Iconos generados en public/');
