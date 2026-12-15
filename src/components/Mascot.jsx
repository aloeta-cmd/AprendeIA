// El pingüino explorador: renders 3D propios hechos en Blender (public/mascota, ver scripts/make-mascot.mjs).
// Siempre pinta la pose fija; si se pide `anim`, la animación la sustituye cuando ya está descargada
// (y no se descarga con «reducir movimiento», con ahorro de datos o si falla la red).
import { useEffect, useState } from 'preact/hooks';
import { poseSrcset, poseUrl } from '../lib/poses.js';

const canAnimate = () => !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;

/** @param {{pose:string, size?:number, anim?:'saludo'|'celebracion', label?:string, className?:string, eager?:boolean}} props */
export function Mascot({ pose = 'saluda', size = 120, anim, label, className = '', eager = false }) {
  const [animSrc, setAnimSrc] = useState(null);
  useEffect(() => {
    if (!anim || !canAnimate()) return undefined;
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setAnimSrc(img.src);
    img.src = `mascota/${anim}.webp`;
    return () => {
      alive = false;
    };
  }, [anim]);

  return (
    <img
      class={`mascot ${animSrc ? 'animated' : ''} ${className}`}
      src={animSrc ?? poseUrl(pose, 512)}
      srcset={animSrc ? undefined : poseSrcset(pose)}
      sizes={animSrc ? undefined : `${size}px`}
      width={size}
      height={size}
      alt={label ?? ''}
      decoding="async"
      fetchpriority={eager ? 'high' : undefined}
      draggable={false}
    />
  );
}
