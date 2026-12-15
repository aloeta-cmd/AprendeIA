// Cofre al final de cada unidad: cerrado hasta completar todas sus lecciones; después, abierto y brillante.
export function Chest({ open }) {
  return (
    <svg class={`chest ${open ? 'open' : ''}`} viewBox="0 0 96 88" width="96" height="88" aria-hidden="true">
      <ellipse cx="48" cy="80" rx="38" ry="6" fill="#0E2236" opacity="0.14" />
      {open ? (
        <>
          <path d="M14 40 10 20C10 10 24 4 48 4s38 6 38 16l-4 20z" fill="var(--chest-in)" />
          <path d="M10 20C10 10 24 4 48 4s38 6 38 16l-1 5C82 16 70 12 48 12s-34 4-37 13z" fill="var(--chest-hi)" />
          <path d="M22 42c2-12 10-18 26-18s24 6 26 18z" fill="var(--done)" />
          <circle cx="36" cy="36" r="7" fill="var(--done-hi)" />
          <circle cx="54" cy="33" r="8" fill="#fff" opacity="0.75" />
          <circle cx="65" cy="39" r="5" fill="var(--done-hi)" />
        </>
      ) : (
        <>
          <path d="M10 40C10 20 22 10 48 10s38 10 38 30z" fill="var(--chest-hi)" />
          <path d="M19 26c6-6 15-9 28-9" stroke="#fff" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round" fill="none" />
        </>
      )}
      <path d="M10 42h76v22c0 8-5 13-13 13H23c-8 0-13-5-13-13z" fill="var(--chest)" />
      <path d="M10 64c0 8 5 13 13 13h50c8 0 13-5 13-13v-4c0 8-5 12-13 12H23c-8 0-13-4-13-12z" fill="var(--chest-lo)" />
      <rect x="8" y="37" width="80" height="9" rx="4.5" fill="var(--chest-lo)" />
      <rect x="39" y="32" width="18" height="24" rx="7" fill="var(--done)" />
      <path d="M48 41v6" stroke="var(--done-ink)" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}
