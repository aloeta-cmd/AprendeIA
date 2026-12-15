// Piezas propias de «Escarcha» (dibujadas para esta app): formas redondas, luz arriba y contorno marino.
// Sombras y brillos salen de dos degradados compartidos; <PieceDefs> va una vez por tablero.
const BASE = 'M22 88c0-9 6-13 13-14h30c7 1 13 5 13 14 0 2-1.500 3-3.500 3h-49c-2 0-3.500-1-3.500-3z';
const NECK = 'M40 50h20c0 10 3 17 9 25H31c6-8 9-15 9-25z';

const SHAPES = {
  p: { body: ['M41 47h18c0 11 4 19 11 28H30c7-9 11-17 11-28z', 'M34 48c0-4 4-6 8-6h16c4 0 8 2 8 6s-4 5-8 5H42c-4 0-8-1-8-5z'], dots: [[50, 30, 15]] },
  r: {
    body: [
      'M35 42h30l4 33H31l4-33z',
      'M26 17c0-2 1-3 3-3h8c1.500 0 2.500 1 2.500 2.500V22h6v-5.500c0-1.500 1-2.500 2.500-2.500h4c1.500 0 2.500 1 2.500 2.500V22h6v-5.500c0-1.500 1-2.500 2.500-2.500h8c2 0 3 1 3 3v17c0 6-4 10-10 10H36c-6 0-10-4-10-10V17z',
    ],
  },
  b: { body: [NECK, 'M50 17c13 8 19 18 19 26 0 7-5 11-11 11H42c-6 0-11-4-11-11 0-8 6-18 19-26z'], dots: [[50, 13, 6]], line: 'M56 28l-9 12' },
  n: {
    body: ['M32 76c0-13 12-18 15-29-6 5-12 6-17 10-5 3-11 0-12-6-1-4 1-7 4-10 5-6 6-11 10-17 2-4 5-7 7-12 1-2 3-2 4 0l3 6c19 2 33 17 33 39 0 8-2 14-4 19H32z'],
    line: 'M58 27c8 6 11 15 11 27',
    eyes: [[41, 33, 3.6]],
  },
  q: {
    body: [
      'M30 62h40l3 13H27l3-13z',
      'M16 32c8 4 13 9 17 14l3-25c6 6 10 13 14 22 4-9 8-16 14-22l3 25c4-5 9-10 17-14l-11 32c-1 3-3 4-6 4H33c-3 0-5-1-6-4L16 32z',
    ],
    dots: [
      [14, 29, 6],
      [35, 18, 6],
      [65, 18, 6],
      [86, 29, 6],
    ],
  },
  k: {
    body: [
      'M45.500 8c0-2 1-3 3-3h3c2 0 3 1 3 3v4h4c2 0 3 1 3 3v2c0 2-1 3-3 3h-4v9h-9v-9h-4c-2 0-3-1-3-3v-2c0-2 1-3 3-3h4V8z',
      'M30 62h40l3 13H27l3-13z',
      'M50 37c3-6 9-10 17-10 11 0 18 8 18 17 0 10-8 17-13 23H28c-5-6-13-13-13-23 0-9 7-17 18-17 8 0 14 4 17 10z',
    ],
    line: 'M50 40v24',
  },
};

export function PieceDefs() {
  return (
    <svg width="0" height="0" class="cb-defs" aria-hidden="true">
      <defs>
        <linearGradient id="cp-w" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.5" stop-color="#f3f8fd" />
          <stop offset="1" stop-color="#b9cfe6" />
        </linearGradient>
        <linearGradient id="cp-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#55779f" />
          <stop offset="0.45" stop-color="#2a4669" />
          <stop offset="1" stop-color="#10213a" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Pieza suelta. `type`: p n b r q k · `color`: w b */
export function Piece({ type, color, ...rest }) {
  const s = SHAPES[type];
  const fill = `url(#cp-${color})`;
  const edge = color === 'w' ? '#1b3654' : '#071526';
  const inner = color === 'w' ? '#1b3654' : '#b9d8f7';
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" {...rest}>
      <g fill={fill} stroke={edge} stroke-width="3.600" stroke-linejoin="round" stroke-linecap="round">
        {[...s.body, BASE].map((d) => (
          <path d={d} />
        ))}
        {s.dots?.map(([x, y, r]) => (
          <circle cx={x} cy={y} r={r} />
        ))}
        {s.line && <path d={s.line} fill="none" stroke={inner} />}
        {s.eyes?.map(([x, y, r]) => (
          <circle cx={x} cy={y} r={r} fill={inner} stroke="none" />
        ))}
        <path d="M31 83h38" fill="none" stroke={color === 'w' ? '#a9c2dc' : '#7ea4cd'} stroke-width="3" />
      </g>
    </svg>
  );
}
