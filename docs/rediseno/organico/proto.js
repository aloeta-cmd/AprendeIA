(() => {
// Motor mínimo de los prototipos orgánicos: una línea de tiempo con Web Animations y clips del pingüino.
// En vivo se reproduce sola (y se repite al tocar). Con ?rec=1 queda en pausa y window.__seek(ms) pinta
// cualquier instante, para grabar el video fotograma a fotograma sin depender del CPU.
const CLIP_DIR = '../../../public/mascota/clips-1.3.0/';
const REC = new URLSearchParams(location.search).has('rec');

/**
 * @param {HTMLElement} host contenedor del pingüino
 * @param {{clip:string,start:number,end:number,loop?:boolean,dur:number}[]} segments
 */
function penguin(host, segments) {
  const vids = segments.map((s) => {
    const v = document.createElement('video');
    v.src = CLIP_DIR + s.clip + '.webm';
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.loop = !!s.loop;
    v.style.opacity = '0';
    host.append(v);
    return { v, s, active: false };
  });
  return {
    vids,
    ready: () => Promise.all(vids.map(({ v }) => (v.readyState >= 2 ? 0 : new Promise((r) => v.addEventListener('loadeddata', r, { once: true }))))),
    /** En vivo: activa el segmento que toca. */
    tick(t) {
      for (const x of vids) {
        const on = t >= x.s.start && t < x.s.end;
        if (on && !x.active) {
          x.v.currentTime = 0;
          x.v.play().catch(() => {});
        }
        if (!on && x.active) x.v.pause();
        x.active = on;
        x.v.style.opacity = on ? '1' : '0';
      }
    },
    /** Grabación: coloca cada video en su fotograma exacto. */
    async seek(t) {
      const waits = [];
      for (const x of vids) {
        const on = t >= x.s.start && t < x.s.end;
        x.v.style.opacity = on ? '1' : '0';
        if (!on) continue;
        let local = (t - x.s.start) / 1000;
        const d = x.s.dur / 1000;
        local = x.s.loop ? local % d : Math.min(local, d - 0.04);
        if (Math.abs(x.v.currentTime - local) > 0.001) {
          waits.push(new Promise((r) => x.v.addEventListener('seeked', r, { once: true })));
          x.v.currentTime = local;
        }
      }
      await Promise.all(waits);
    },
  };
}

/** Arranca la demo. `build()` crea las animaciones (con delay) y devuelve la duración total. */
function run({ build, peng, total }) {
  let anims = [];
  let t0 = 0;
  const start = () => {
    anims.forEach((a) => a.cancel());
    anims = build();
    t0 = performance.now();
  };
  if (REC) {
    start();
    const all = () => document.getAnimations();
    all().forEach((a) => a.pause());
    window.__seek = async (t) => {
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = t;
      }
      await peng.seek(t);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return true;
    };
    window.__total = total;
    window.__ready = peng.ready().then(() => true);
    return;
  }
  peng.ready().then(() => {
    start();
    const loop = () => {
      const t = performance.now() - t0;
      peng.tick(t);
      requestAnimationFrame(loop);
    };
    loop();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-replay]')) start();
  });
}

/** Atajo: anima con relleno «both» para que el estado inicial se vea antes de su delay. */
const anim = (el, kf, o) => el.animate(kf, { fill: 'both', easing: 'cubic-bezier(.34,1.56,.64,1)', ...o });

window.Proto = { penguin, run, anim, REC };
})();
