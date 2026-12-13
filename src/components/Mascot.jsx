// «Nodo»: la mascota de AprendeIA. Una neurona redonda con dendritas y un axón que brilla.
const MOODS = {
  happy: { eyes: 'open', mouth: 'M27 41 Q32 46 37 41' },
  cheer: { eyes: 'arc', mouth: 'M26 40 Q32 48 38 40 Z' },
  think: { eyes: 'up', mouth: 'M28 42 L36 42' },
  oops: { eyes: 'open', mouth: 'M30 43 a2 2.4 0 1 0 4 0 a2 2.4 0 1 0 -4 0' },
  sleepy: { eyes: 'closed', mouth: 'M29 42 Q32 44 35 42' },
};

export function Mascot({ mood = 'happy', size, className = '', label, anim }) {
  const m = MOODS[mood] ?? MOODS.happy;
  const pupilDy = m.eyes === 'up' ? -1.4 : 0.6;
  return (
    <svg
      class={`mascot ${anim ? `anim-${anim}` : mood === 'cheer' ? 'anim-hop' : ''} ${className}`}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <g stroke="#a993ff" stroke-width="2.6" stroke-linecap="round" fill="none">
        <path d={mood === 'cheer' ? 'M20 26 Q12 20 9 10' : 'M22 22 L14 13'} />
        <path d="M32 18 L32 8" />
        <path d={mood === 'cheer' ? 'M44 26 Q52 20 55 10' : 'M42 22 L50 13'} />
        <path d="M18 34 L8 32" />
      </g>
      <g fill="#a993ff">
        <circle cx={mood === 'cheer' ? 9 : 14} cy={mood === 'cheer' ? 10 : 13} r="2.8" />
        <circle cx="32" cy="8" r="2.8" />
        <circle cx={mood === 'cheer' ? 55 : 50} cy={mood === 'cheer' ? 10 : 13} r="2.8" />
        <circle cx="8" cy="32" r="2.4" />
      </g>
      <path d="M40 46 Q48 54 56 52" stroke="#ffb547" stroke-width="3" stroke-linecap="round" fill="none" />
      <circle class="glow" cx="56" cy="52" r="5.5" fill="#ffb547" opacity="0.35" />
      <circle cx="56" cy="52" r="3.4" fill="#ffb547" />
      <circle cx="32" cy="36" r="16" fill="#7c5cff" />
      <ellipse cx="26" cy="29" rx="5" ry="3" fill="#fff" opacity="0.18" />
      {m.eyes === 'arc' || m.eyes === 'closed' ? (
        <g stroke="#16123a" stroke-width="2.2" stroke-linecap="round" fill="none">
          <path d={m.eyes === 'arc' ? 'M23 35 Q26 31 29 35' : 'M23 34 Q26 36 29 34'} />
          <path d={m.eyes === 'arc' ? 'M35 35 Q38 31 41 35' : 'M35 34 Q38 36 41 34'} />
        </g>
      ) : (
        <g>
          <circle cx="26" cy="34" r="3.4" fill="#fff" />
          <circle cx="38" cy="34" r="3.4" fill="#fff" />
          <circle cx="26.6" cy={34 + pupilDy} r="1.7" fill="#16123a" />
          <circle cx="38.6" cy={34 + pupilDy} r="1.7" fill="#16123a" />
        </g>
      )}
      <path d={m.mouth} stroke="#16123a" stroke-width="2.2" stroke-linecap="round" fill={mood === 'cheer' ? '#16123a' : 'none'} />
      {(mood === 'happy' || mood === 'cheer') && (
        <g fill="#ff8fb1" opacity="0.55">
          <ellipse cx="21.5" cy="40" rx="2.4" ry="1.4" />
          <ellipse cx="42.5" cy="40" rx="2.4" ry="1.4" />
        </g>
      )}
    </svg>
  );
}
