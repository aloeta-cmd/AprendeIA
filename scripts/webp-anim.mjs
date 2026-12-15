// Monta un WebP animado (bucle infinito) a partir de WebP fijos del mismo tamaño, sin recodificar.
// Formato: https://developers.google.com/speed/webp/docs/riff_container

const u24 = (n) => Buffer.from([n & 255, (n >> 8) & 255, (n >> 16) & 255]);

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.write(type, 0, 'latin1');
  head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data, Buffer.alloc(data.length & 1)]);
}

/** Trozos de imagen (ALPH, VP8 o VP8L) de un WebP fijo. */
export function imageChunks(webp) {
  if (webp.toString('latin1', 0, 4) !== 'RIFF' || webp.toString('latin1', 8, 12) !== 'WEBP') throw new Error('No es un WebP');
  const out = [];
  for (let p = 12; p + 8 <= webp.length;) {
    const type = webp.toString('latin1', p, p + 4);
    const size = webp.readUInt32LE(p + 4);
    if (['ALPH', 'VP8 ', 'VP8L'].includes(type)) out.push(chunk(type, webp.subarray(p + 8, p + 8 + size)));
    p += 8 + size + (size & 1);
  }
  return Buffer.concat(out);
}

/** @param {Buffer[]} frames WebP fijos · @param {number} ms duración de cada fotograma */
export function animatedWebp(frames, width, height, ms) {
  const dims = Buffer.concat([u24(width - 1), u24(height - 1)]);
  const vp8x = chunk('VP8X', Buffer.concat([Buffer.from([0x12, 0, 0, 0]), dims])); // 0x10 alfa + 0x02 animación
  const anim = chunk('ANIM', Buffer.alloc(6)); // fondo transparente, bucle infinito
  // 0x03: sin mezclar con el fotograma anterior y limpiando al terminar (cada fotograma es completo).
  const body = frames.map((f) => chunk('ANMF', Buffer.concat([u24(0), u24(0), dims, u24(ms), Buffer.from([0x03]), imageChunks(f)])));
  const data = Buffer.concat([Buffer.from('WEBP', 'latin1'), vp8x, anim, ...body]);
  const head = Buffer.alloc(8);
  head.write('RIFF', 0, 'latin1');
  head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data]);
}
