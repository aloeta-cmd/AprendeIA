// Paisaje de fondo de la ruta, por capas y solo con CSS/SVG (sin imágenes ni vídeo).
// Día: cielo de atardecer, sol, nubes, montañas de hielo y mar. Noche: estrellas, luna, aurora y ladera nevada.
// Las capas se mueven a distinta velocidad al desplazarse (parallax con animation-timeline, donde exista) y las
// animaciones continuas se apagan con «reducir movimiento» y en equipos modestos (html.lite, ver main.jsx).
// Se dibuja cuando la carga inicial termina (no la retrasa): mientras tanto se ve el cielo del fondo de la página.
import { useEffect, useState } from 'preact/hooks';
import { whenQuiet } from '../lib/quiet.js';

let shown = false; // al volver a la ruta ya aparece de inmediato

export function Scene() {
  const [on, setOn] = useState(shown);
  useEffect(() => {
    let alive = true;
    if (!on) whenQuiet(() => alive && setOn((shown = true)));
    return () => {
      alive = false;
    };
  }, []);
  if (!on) return null;
  return (
    <div class="scene" aria-hidden="true">
      <div class="sky" />
      <div class="sun" />
      <div class="aurora">
        <i />
        <i />
      </div>
      <svg class="clouds" viewBox="0 0 420 80">
        <path d="M20 60c-14 0-16-20 0-22 2-14 22-18 30-8 8-16 34-14 38 4 14-4 24 6 20 18 0 6-6 8-12 8z" />
        <path d="M250 48c-10 0-12-14 0-16 2-10 16-12 22-6 6-12 26-10 28 2 10-2 18 4 14 14-2 4-4 6-10 6z" />
      </svg>
      <svg class="hills" viewBox="0 0 390 72" preserveAspectRatio="none">
        <path class="far" d="M0 70 30 38 52 50 92 14 128 48 160 30 196 66Z" />
        <path class="mid" d="M150 72 214 22 246 44 280 8 330 52 360 34 390 50V72Z" />
        <path class="cap" d="M92 14 104 26 96 28 86 22Z M280 8 292 22 282 24 272 18Z" />
      </svg>
      <div class="sea">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
