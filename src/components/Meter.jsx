// Texto de estado de una simulación. Se ve al instante, pero al lector de pantalla se le anuncia
// solo cuando el usuario deja de mover el control (para no leer cada paso de un deslizador).
import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

export function Meter({ children, as = 'p', class: cls = 'meter', live = true }) {
  const ref = useRef(null);
  const [said, setSaid] = useState('');
  useEffect(() => {
    if (!live) return undefined;
    const t = setTimeout(() => setSaid(ref.current?.textContent ?? ''), 700);
    return () => clearTimeout(t);
  });
  return (
    <>
      {h(as, { class: cls, ref }, children)}
      <span class="sr-only" aria-live="polite">
        {said}
      </span>
    </>
  );
}
