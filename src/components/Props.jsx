// Objetos ilustrados del mundo polar (SVG propios, decorativos): el farol de la racha, el pez de la energía,
// el anillo de la meta diaria y la bandera de las lecciones hechas. Los colores salen de las variables del tema.

export function Lantern({ lit = true }) {
  return (
    <svg class="prop lantern" viewBox="0 0 34 34" aria-hidden="true">
      <path d="M12 8h10l2 4H10z" fill="#8a5a2b" />
      <rect x="10" y="12" width="14" height="16" rx="4" fill={lit ? '#ffe3a0' : 'var(--lock)'} stroke="#8a5a2b" stroke-width="2.2" />
      {lit && <path class="flame" d="M17 14c3 3 4 6 2 9-1 2-5 2-6 0-2-3 0-5 4-9z" fill="var(--flame)" />}
      <path d="M14 8c0-4 6-4 6 0" fill="none" stroke="#8a5a2b" stroke-width="2" />
    </svg>
  );
}

export function Fish({ full = true }) {
  return (
    <svg class="prop fish" viewBox="0 0 34 34" aria-hidden="true">
      <path
        d="M5 17c5-7 15-8 21-2l4-4v12l-4-4c-6 6-16 5-21-2z"
        fill={full ? 'var(--fish)' : 'var(--lock)'}
        stroke={full ? 'var(--fish-lo)' : 'var(--lock-ink)'}
        stroke-width="2"
        stroke-linejoin="round"
      />
      <circle cx="11" cy="15.5" r="1.8" fill="#14204a" />
    </svg>
  );
}

/** Anillo de la meta diaria con un pez en el centro. `pct` de 0 a 100. */
export function GoalRing({ pct }) {
  const c = 2 * Math.PI * 21;
  return (
    <svg class="prop ring" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r="21" fill="var(--acc-soft)" />
      <circle cx="26" cy="26" r="21" fill="none" stroke="color-mix(in srgb, var(--acc-ink) 18%, transparent)" stroke-width="7" />
      <circle
        class="ring-fill"
        cx="26"
        cy="26"
        r="21"
        fill="none"
        stroke="var(--acc-ink)"
        stroke-width="7"
        stroke-linecap="round"
        stroke-dasharray={c}
        stroke-dashoffset={c * (1 - Math.min(100, pct) / 100)}
        transform="rotate(-90 26 26)"
      />
      <path d="M15 26c3-4 9-5 13-1l3-3v8l-3-3c-4 4-10 3-13-1z" fill="var(--fish)" />
    </svg>
  );
}

export function Flag() {
  return (
    <svg class="prop flag" viewBox="0 0 26 34" aria-hidden="true">
      <path d="M3 32V3" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round" />
      <path d="M4 3c8-3 12 4 20 1v12c-8 3-12-4-20-1z" fill="var(--acc)" />
    </svg>
  );
}
