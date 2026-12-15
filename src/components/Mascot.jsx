// El pingüino explorador: renders 3D propios hechos en Blender (public/mascota, ver scripts/make-mascot.mjs).
// Siempre pinta la pose fija; con `play` se anima encima cuando el reproductor y los clips están listos.
// No se anima con «reducir movimiento» ni con ahorro de datos, y si algo falla queda la pose fija.
import { useEffect, useRef, useState } from 'preact/hooks';
import { planFor } from '../lib/clips.js';
import { poseSrcset, poseUrl } from '../lib/poses.js';

const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
// En visitas siguientes los clips ya están guardados: se puede esperar un instante y entrar directamente animado.
const HOLD_MS = 450;
const primed = () => {
  try {
    return !!localStorage.getItem('aprendeia:clips');
  } catch {
    return false;
  }
};

let live = null; // módulo del reproductor, cuando ya se descargó
let entered = false; // «aparece» solo suena la primera vez que se ve el inicio
const loadLive = () => import('../lib/live.js').then((m) => (live = m));
/** Después de la carga inicial, para no competir con ella. */
const whenQuiet = (fn) => {
  const go = () => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
  if (document.readyState === 'complete') go();
  else addEventListener('load', go, { once: true });
};

/** Adelanta la descarga de reacciones que van a hacer falta enseguida (al abrir una lección). */
export function warmClips(clips) {
  if (!still()) whenQuiet(() => loadLive().then((m) => m.warm(clips), () => {})); // prettier-ignore
}

/**
 * @param {{ pose: string, play?: 'once'|'loop'|'idle', times?: number, enter?: boolean, size?: number, label?: string, className?: string, eager?: boolean }} props
 * `play`: 'once' reproduce la pose y pasa a reposo; 'loop' la repite; 'idle' solo respira. `enter`: entra con «aparece».
 */
export function Mascot({ pose = 'saluda', play, times, enter = false, size = 120, label, className = '', eager = false }) {
  const host = useRef(null);
  const player = useRef(null);
  const [held, setHeld] = useState(() => !!play && !still() && primed());
  const plan = () => planFor({ pose, play, times, enter: enter && !entered && held });

  useEffect(() => {
    if (!play || still()) return undefined;
    let off = false;
    const first = plan();
    if (enter) entered = true;
    const start = () => {
      if (off) return;
      player.current = live.attach(host.current, first, size);
      if (enter) live.warm(['idle', 'aparece']); // la próxima vez podrá entrar saltando
    };
    if (live) start();
    else if (held) loadLive().then(start, () => {});
    else whenQuiet(() => !off && loadLive().then(start, () => {}));
    const release = setTimeout(() => setHeld(false), HOLD_MS);
    // Si se activa «reducir movimiento» con la app abierta, se para al momento.
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {
      player.current?.destroy();
      player.current = null;
    };
    mq.addEventListener?.('change', stop);
    return () => {
      off = true;
      clearTimeout(release);
      mq.removeEventListener?.('change', stop);
      stop();
    };
  }, [!!play]);

  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) player.current?.set(planFor({ pose, play, times }));
    mounted.current = true;
  }, [pose, play]);

  return (
    <span class={`mascot ${held ? 'held' : ''} ${className}`} ref={host} style={{ '--size': `${size}px` }}>
      <img
        src={poseUrl(pose, 512)}
        srcset={poseSrcset(pose)}
        sizes={`${size}px`}
        width={size}
        height={size}
        alt={label ?? ''}
        decoding="async"
        fetchpriority={eager ? 'high' : undefined}
        draggable={false}
      />
    </span>
  );
}
