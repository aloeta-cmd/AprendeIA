// Reproductor del pingüino animado. Se descarga aparte, después de la carga inicial (lo pide components/Mascot.jsx).
// WebM VP9 con alfa donde la transparencia funciona de verdad; si no (Safari), WebP animado.
import { CLIPS, CLIPS_DIR, clipUrl, createChain } from './clips.js';

const KEY = 'aprendeia:clips'; // formato que funcionó en este navegador: «<carpeta>|webm»
const blobs = new Map();

/** Descarga un clip (una vez) y lo deja en memoria. Con fetch entero, sin rangos, el service worker puede guardarlo. */
function load(clip, format) {
  const url = clipUrl(clip, format);
  if (!blobs.has(url)) {
    const p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.blob();
    });
    p.catch(() => blobs.delete(url)); // se podrá reintentar
    blobs.set(url, p);
  }
  return blobs.get(url);
}

const once = (el, ok, ms) =>
  new Promise((res, rej) => {
    const timer = setTimeout(() => rej(new Error('tiempo agotado')), ms);
    el.addEventListener(ok, () => (clearTimeout(timer), res()), { once: true });
    el.addEventListener('error', () => (clearTimeout(timer), rej(new Error('no se puede reproducir'))), { once: true });
  });

function video(src) {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.disablePictureInPicture = true;
  v.preload = 'auto';
  v.src = src;
  return v;
}

/** Safari dice que reproduce VP9, pero pinta el fondo opaco: se decide mirando un píxel que debe ser transparente. */
async function alphaWorks() {
  const probe = document.createElement('video');
  if (!probe.canPlayType('video/webm; codecs="vp9"')) return false;
  const src = URL.createObjectURL(await load('idle', 'webm'));
  try {
    const v = video(src);
    await once(v, 'loadeddata', 3000);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 16;
    const x = cv.getContext('2d');
    x.drawImage(v, 0, 0, 16, 16);
    return x.getImageData(0, 0, 1, 1).data[3] < 64;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(src);
  }
}

let format = null;
/** 'webm' | 'webp'. El resultado se recuerda para no repetir la prueba. */
export function detect() {
  format ??= (async () => {
    try {
      const [dir, f] = (localStorage.getItem(KEY) ?? '').split('|');
      if (dir === CLIPS_DIR && (f === 'webm' || f === 'webp')) return f;
    } catch {
      /* sin almacenamiento: se prueba cada vez */
    }
    // Si ni siquiera se pudo descargar, el error sube y se volverá a intentar.
    const f = (await alphaWorks()) ? 'webm' : 'webp';
    await load('idle', f);
    try {
      localStorage.setItem(KEY, `${CLIPS_DIR}|${f}`);
    } catch {
      /* sin almacenamiento */
    }
    return f;
  })();
  format.catch(() => (format = null));
  return format;
}

/** Deja clips listos para que la reacción sea inmediata. */
export const warm = (clips) =>
  detect()
    .then((f) => Promise.all(clips.map((k) => load(k, f))))
    .catch(() => {});

/**
 * Anima el pingüino dentro de `host` (que ya tiene la pose fija). Mientras hay animación, `host` lleva `data-clip` con el
 * clip visible y el CSS oculta la pose fija (un atributo, no una clase: Preact reescribe `class` al repintar).
 * Si algo falla, queda la pose fija.
 */
export function attach(host, plan, size) {
  const chain = createChain(plan);
  let cur = null; // { clip, loop, el, src, timer }
  let turn = 0; // invalida lo pendiente al cambiar de plan o al destruir
  let seen = true;
  let dead = false;

  const drop = (x) => {
    if (!x) return;
    clearTimeout(x.timer);
    x.el.remove();
    URL.revokeObjectURL(x.src);
  };
  const still = () => {
    drop(cur);
    cur = null;
    delete host.dataset.clip;
  };
  const awake = () => seen && !document.hidden;

  /** Crea el siguiente clip encima y, con su primer fotograma listo, retira el anterior: así no hay parpadeo. */
  async function show({ clip, loop }) {
    const mine = ++turn;
    const f = await detect();
    const blob = await load(clip, f);
    if (dead || mine !== turn) return;
    const src = URL.createObjectURL(blob);
    const item = { clip, loop, src, el: f === 'webm' ? video(src) : new Image() };
    const { el } = item;
    el.className = 'clip';
    el.setAttribute('aria-hidden', 'true');
    try {
      if (f === 'webm') {
        el.loop = loop;
        el.addEventListener('ended', () => cur === item && advance());
        await once(el, 'loadeddata', 5000);
      } else {
        el.width = el.height = size;
        el.alt = '';
        el.src = src;
        await once(el, 'load', 5000);
      }
    } catch (e) {
      URL.revokeObjectURL(src);
      throw e;
    }
    if (dead || mine !== turn) return URL.revokeObjectURL(src);
    host.append(el);
    drop(cur);
    cur = item;
    host.dataset.clip = clip;
    host.dataset.paused = String(!awake());
    if (f === 'webp') {
      el.hidden = !awake();
      if (awake()) arm();
    } else if (awake()) await el.play().catch((e) => e.name !== 'AbortError' && Promise.reject(e));
    // El siguiente se va descargando mientras suena este.
    if (!loop) load(chain.peek(), f).catch(() => {});
  }
  /** Los WebP no avisan al acabar: se cuenta su duración. */
  function arm() {
    if (!cur.loop) cur.timer = setTimeout(advance, CLIPS[cur.clip]);
  }
  function advance() {
    const item = chain.next();
    show(item).catch(() => {
      if (dead) return;
      // Sin ese clip (sin conexión, por ejemplo): se salta; si lo que falla es el bucle, queda la pose fija.
      if (item.loop) still();
      else advance();
    });
  }

  /** Fuera de pantalla o con la pestaña oculta no se gasta batería. */
  function sync() {
    if (!cur) return;
    const on = awake();
    host.dataset.paused = String(!on);
    if (cur.el.tagName === 'VIDEO') {
      if (on) cur.el.play().catch(() => {});
      else cur.el.pause();
    } else {
      // Un WebP no se puede pausar; oculto, el navegador deja de animarlo.
      cur.el.hidden = !on;
      clearTimeout(cur.timer);
      if (on) arm();
    }
  }
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    sync();
  });
  io.observe(host);
  document.addEventListener('visibilitychange', sync);
  advance();

  return {
    /** Cambia de plan. `idle` se puede cortar en cualquier momento; los demás clips terminan antes. */
    set(p) {
      chain.replace(p);
      if (!cur || cur.clip === 'idle') advance();
      else if (cur.loop && !(p.loop === cur.clip && !p.once.length)) {
        cur.loop = false;
        if (cur.el.tagName === 'VIDEO') cur.el.loop = false;
        else arm();
      }
    },
    destroy() {
      dead = true;
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      still();
    },
  };
}
