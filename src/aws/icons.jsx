// Iconos propios para las piezas de la nube (24×24, trazo). No son los oficiales de AWS ni los imitan.
const D = {
  igw: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  alb: 'M5 12h5M10 12l8-7M10 12h9M10 12l8 7M5 12a2 2 0 10-.1 0',
  nat: 'M4 8h13M13 4l4 4-4 4M20 16H9M12 13l-3 3 3 3',
  fargate: 'M4 8l8-4 8 4v8l-8 4-8-4V8zM4 8l8 4 8-4M12 12v8',
  ec2: 'M6 6h12v12H6V6zM10 10h4v4h-4v-4zM9 6V3M15 6V3M9 21v-3M15 21v-3M6 9H3M6 15H3M21 9h-3M21 15h-3',
  rds: 'M5 6c0-4 14-4 14 0v12c0 4-14 4-14 0V6zM5 6c0 4 14 4 14 0M5 12c0 4 14 4 14 0',
  s3: 'M4 7h16l-2 13H6L4 7zM4 7c0-4 16-4 16 0M9 12h6',
  ecr: 'M4 4h7v7H4V4zM13 4h7v7h-7V4zM4 13h7v7H4v-7zM16.5 13v7M13 16.5h7',
  dynamodb: 'M4 5h16v14H4V5zM4 10h16M10 5v14M13 14h4',
  lambda: 'M13 3L5 13h6l-1 8 8-11h-6l1-7z',
  key: 'M8 16a5 5 0 110-10 5 5 0 010 10zM13 11h8M18 11v4M8 11h.01',
  clock: 'M12 7v5l3 2M12 21a9 9 0 110-18 9 9 0 010 18z',
  repo: 'M6 3h12v18l-6-4-6 4V3zM10 8h4',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  doc: 'M6 3h8l4 4v14H6V3zM14 3v4h4M9 12h6M9 16h6',
  brain: 'M12 5a3 3 0 00-6 0 4 4 0 00-2 7 4 4 0 003 6 3 3 0 005 1V5zM12 5a3 3 0 016 0 4 4 0 012 7 4 4 0 01-3 6 3 3 0 01-5 1',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3zM9 12l2 2 4-4',
  search: 'M10.5 17a6.5 6.5 0 110-13 6.5 6.5 0 010 13zM15.5 15.5L21 21',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2',
  building: 'M5 21V4h9v17M14 10h5v11M3 21h18M8 8h3M8 12h3M8 16h3',
  play: 'M8 5v14l11-7L8 5z',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 14h8l1-14M11 11v6M14 11v6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  coin: 'M12 21a9 9 0 110-18 9 9 0 010 18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2',
  leaf: 'M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8',
  gauge: 'M4 17a8.5 8.5 0 1116 0M12 15l4-5M12 15h.01',
  tool: 'M14 6a4 4 0 005 5l-9 9-4-4 9-9M14 6l3-3 4 4-2 4',
  chat: 'M4 5h16v11H9l-5 4V5zM8 10h8',
};
// Tono de cada pieza: agrupa por función (red, cómputo, datos, seguridad…).
const HUE = { igw: 205, alb: 205, nat: 205, fargate: 24, ec2: 24, lambda: 24, rds: 172, s3: 172, ecr: 172, dynamodb: 172, key: 345, shield: 345, coin: 42, brain: 325, leaf: 172 }; // prettier-ignore

export const AWS_ICONS = Object.keys(D);

/** Ficha con volumen suave y el icono dentro. */
export const Tile = ({ name, hue = HUE[name] ?? 215, small }) => (
  <span class={`aw-tile ${small ? 'sm' : ''}`} style={`--h:${hue}`} aria-hidden="true">
    <svg viewBox="0 0 24 24">
      <path d={D[name] ?? D.gear} />
    </svg>
  </span>
);
