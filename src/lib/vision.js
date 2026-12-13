// Imágenes como matrices de números y convolución 2D. Para la unidad 6.

/** Convierte una imagen escrita como filas de dígitos 0-9 en una matriz 0..1. */
export function parseImage(rows) {
  return rows.map((r) => [...r].map((ch) => Number(ch) / 9));
}

/** Convolución 2D (en realidad correlación cruzada, como en las redes) con relleno de ceros. */
export function convolve(img, k) {
  const h = img.length;
  const w = img[0].length;
  const kh = k.length;
  const kw = k[0].length;
  const oy = Math.floor(kh / 2);
  const ox = Math.floor(kw / 2);
  return img.map((row, y) =>
    row.map((_, x) => {
      let s = 0;
      for (let i = 0; i < kh; i++)
        for (let j = 0; j < kw; j++) {
          const yy = y + i - oy;
          const xx = x + j - ox;
          if (yy >= 0 && yy < h && xx >= 0 && xx < w) s += img[yy][xx] * k[i][j];
        }
      return s;
    }),
  );
}

export const KERNELS = {
  identity: {
    name: 'Identidad',
    k: [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ],
  },
  blur: {
    name: 'Desenfoque',
    k: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ].map((r) => r.map((v) => v / 9)),
  },
  sharpen: {
    name: 'Enfocar',
    k: [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ],
  },
  vertical: {
    name: 'Bordes verticales',
    k: [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1],
    ],
  },
  horizontal: {
    name: 'Bordes horizontales',
    k: [
      [-1, -2, -1],
      [0, 0, 0],
      [1, 2, 1],
    ],
  },
};

// Imágenes de prueba para comprobar qué detecta un filtro (lejos de los bordes de la imagen).
const flat = Array.from({ length: 7 }, () => Array(7).fill(0.5));
const vStep = Array.from({ length: 7 }, () => Array.from({ length: 7 }, (_, x) => (x >= 4 ? 1 : 0)));
const hStep = Array.from({ length: 7 }, (_, y) => Array(7).fill(y >= 4 ? 1 : 0));

const interior = (img) => img.slice(1, -1).flatMap((r) => r.slice(1, -1));
const maxAbs = (arr) => Math.max(...arr.map(Math.abs));

/** Respuesta (máximo valor absoluto) de un filtro a una zona plana, un borde vertical y uno horizontal. */
export function kernelProfile(k) {
  return {
    flat: maxAbs(interior(convolve(flat, k))),
    vertical: maxAbs(interior(convolve(vStep, k))),
    horizontal: maxAbs(interior(convolve(hStep, k))),
  };
}

/** ¿El filtro detecta bordes de la orientación pedida e ignora zonas planas y la otra orientación? */
export function detectsEdges(k, orientation) {
  const p = kernelProfile(k);
  const other = orientation === 'vertical' ? p.horizontal : p.vertical;
  return p.flat < 1e-9 && p[orientation] >= 1 && other < 1e-9;
}
