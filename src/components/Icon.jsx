// Iconos de trazo propios (24x24, currentColor).
const P = {
  spark: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19',
  branch: 'M6 3v8a4 4 0 004 4h8M6 21v-6M18 15l-3-3M18 15l-3 3',
  clock: 'M12 7v5l3 2M12 21a9 9 0 110-18 9 9 0 010 18z',
  chat: 'M4 5h16v11H9l-5 4V5zM8 10h8M8 13h5',
  trophy: 'M8 4h8v5a4 4 0 01-8 0V4zM8 6H4a3 3 0 003 4M16 6h4a3 3 0 01-3 4M12 13v4M8 21h8M9 17h6',
  flame: 'M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 3-5 5-5 8 0 4 3 7 7 7z',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z',
  flask: 'M9 3h6M10 3v6L4 19a2 2 0 002 3h12a2 2 0 002-3l-6-10V3M7 15h10',
  loop: 'M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 3v4h-4M6 21v-4h4',
  target: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 16a4 4 0 110-8 4 4 0 010 8zM12 12h.01',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5L20 7',
  down: 'M5 9l7 7 7-7',
  x: 'M7 7l10 10M17 7L7 17',
  lock: 'M6 11h12v10H6V11zM8 11V8a4 4 0 018 0v3',
  play: 'M8 5v14l11-7L8 5z',
  battery: 'M3 8h15v8H3V8zM21 11v2M6 11h3v2H6z',
  undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3',
  table: 'M3 5h18v14H3V5zM3 10h18M3 15h18M9 5v14',
  split: 'M4 4h7v16H4V4zM15 4h5v16h-5V4z',
  filter: 'M3 5h18l-7 8v6l-4 2v-8L3 5z',
  dots: 'M6 7h.01M12 5h.01M17 9h.01M8 13h.01M15 15h.01M11 19h.01M12 12a6 6 0 100 0',
  trend: 'M3 20L9 13l4 3 8-10M15 6h6v6',
  ruler: 'M3 17L17 3l4 4L7 21l-4-4zM7 13l2 2M10 10l2 2M13 7l2 2',
  grid: 'M4 4h7v7H4V4zM13 4h7v7h-7V4zM4 13h7v7H4v-7zM13 13h7v7h-7v-7z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  sound: 'M4 9h4l5-4v14l-5-4H4V9zM17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11',
  mute: 'M4 9h4l5-4v14l-5-4H4V9zM17 9l5 6M22 9l-5 6',
  layers: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
  text: 'M4 6h16M4 12h10M4 18h13',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  refresh: 'M20 11A8 8 0 104 13M20 4v7h-7',
  coin: 'M12 21a9 9 0 110-18 9 9 0 010 18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2',
  wallet: 'M4 7h15a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2h11v3M16 13h.01',
  scale: 'M12 4v16M7 20h10M5 8h14M5 8l-3 6a3 3 0 006 0L5 8zM19 8l-3 6a3 3 0 006 0l-3-6z',
  search: 'M10.5 17a6.5 6.5 0 110-13 6.5 6.5 0 010 13zM15.5 15.5L21 21',
  pawn: 'M12 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM8.5 11h7M10 11c0 4-1 6-3 8M14 11c0 4 1 6 3 8M5 21h14M7 19h10',
  knight: 'M8 18c0-4 3-5 4-8-2 2-4 2-5 3-2 0-3-2-2-4l4-5 1-2 2 2c4 0 7 4 7 9 0 2 0 4-1 5H8zM6 21h13M11 8h.01',
  rook: 'M6 4v5l2 2v7h8v-7l2-2V4h-3v2h-2V4h-2v2H9V4H6zM5 21h14M8 11h8',
  queen: 'M4 8l3 9h10l3-9-4 4-2-7-2 6-2-6-2 7-4-4zM6 21h12',
  king: 'M12 3v6M10 5h4M12 11c2-3 8-3 8 2 0 2-2 4-3 5H7c-1-1-3-3-3-5 0-5 6-5 8-2zM6 21h12',
  bishop: 'M12 5c4 3 5 5 5 7 0 3-2 4-5 4s-5-1-5-4c0-2 1-4 5-7zM12 3v2M13 9l-2 3M10 16l-2 3h8l-2-3M6 21h12',
  candles: 'M7 3v4M7 15v5M4.5 7h5v8h-5V7zM17 4v5M17 17v4M14.5 9h5v8h-5V9z',
  cloud: 'M7 18a4.5 4.5 0 01-.6-9A6 6 0 0118 8.5a4.8 4.8 0 01-.5 9.5H7z',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4V8zM4 8l8 4 8-4M12 12v8',
  key: 'M8 16a5 5 0 110-10 5 5 0 010 10zM13 11h8M18 11v4M8 11h.01',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4l2-2zM10 21h4',
  calendar: 'M4 6h16v15H4V6zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2M8 17h2',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3zM9 12l2 2 4-4',
};

/** Iconos disponibles (las lecciones los referencian por nombre en su JSON). */
export const ICON_NAMES = Object.keys(P);

/** `solid` rellena la figura (llama, rayo, estrella, reproducir…). */
export function Icon({ name, title, solid, ...rest }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      {...rest}
    >
      {title && <title>{title}</title>}
      <path d={P[name] ?? P.spark} />
    </svg>
  );
}
