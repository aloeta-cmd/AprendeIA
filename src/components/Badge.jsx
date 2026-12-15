// Insignia ilustrada de un logro: medallón con el color de su categoría, brillo y cinta.
// Bloqueada: silueta apagada con candado. Puramente decorativa (el texto va aparte).
import './badge.css';
import { Icon } from './Icon.jsx';

/** Tono (hue HSL) por tipo de logro; las unidades usan el de su unidad. */
const HUE = { spark: 212, star: 45, flame: 24, bolt: 212, flask: 170, loop: 205, target: 330, trophy: 45 };

export function Badge({ ach, got, size = 72 }) {
  const h = ach.hue ?? HUE[ach.icon] ?? 212;
  const id = `bg-${ach.id}`;
  return (
    <svg class={`badge-art ${got ? 'got' : 'locked'}`} viewBox="0 0 72 80" width={size} height={(size * 80) / 72} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color={got ? `hsl(${h} 90% 72%)` : 'var(--line)'} />
          <stop offset="1" stop-color={got ? `hsl(${h} 75% 48%)` : 'var(--surface-2)'} />
        </linearGradient>
      </defs>
      {/* cinta */}
      <path d="M22 52 L16 78 L28 71 L34 78 L36 56 Z" fill={got ? `hsl(${h} 70% 40%)` : 'var(--line)'} />
      <path d="M50 52 L56 78 L44 71 L38 78 L36 56 Z" fill={got ? `hsl(${h} 70% 34%)` : 'var(--line)'} />
      {/* medallón hexagonal con borde y brillo */}
      <path
        d="M36 3 L63 18 L63 46 L36 61 L9 46 L9 18 Z"
        fill={`url(#${id})`}
        stroke={got ? `hsl(${h} 80% 86%)` : 'var(--line)'}
        stroke-width="3"
        stroke-linejoin="round"
      />
      {got && <path class="shine" d="M18 20 L30 13 L34 15 L20 24 Z" fill="#fff" opacity="0.45" />}
      <Icon name={got ? ach.icon : 'lock'} x="22" y="18" width="28" height="28" class="badge-ic" />
    </svg>
  );
}
