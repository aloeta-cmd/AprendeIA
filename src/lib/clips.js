// Animaciones del pingüino (public/mascota/clips-<versión>). Todas empiezan y acaban en el fotograma 1 de `idle`
// («aparece» empieza vacía), así que se encadenan sin salto si se cambia de clip cuando termina el actual.
export const CLIPS_DIR = 'mascota/clips-1.3.0';

/** Duración en ms: los <video> avisan al terminar, pero un WebP animado no. */
export const CLIPS = {
  idle: 4000,
  saluda: 2500,
  celebra: 2500,
  se_anima: 1250,
  piensa: 3000,
  se_preocupa: 3000,
  abraza_llama: 3000,
  duerme: 4000,
  triste: 4000,
  aparece: 1042,
};
export const clipUrl = (clip, format) => `${CLIPS_DIR}/${clip}.${format}`;

/**
 * Qué se reproduce para una pose: unos clips de una sola vez y después un bucle.
 * @param {{ pose: string, play: 'once'|'loop'|'idle', times?: number, enter?: boolean }} p
 */
export function planFor({ pose, play, times = 1, enter = false }) {
  const once = play === 'once' ? Array(times).fill(pose) : [];
  return { once: enter ? ['aparece', ...once] : once, loop: play === 'loop' ? pose : 'idle' };
}

/** Cola de clips: los de una vez, en orden, y luego el bucle para siempre. */
export function createChain(plan) {
  let queue = [...plan.once];
  let { loop } = plan;
  return {
    next: () => (queue.length ? { clip: queue.shift(), loop: false } : { clip: loop, loop: true }),
    peek: () => queue[0] ?? loop,
    replace(p) {
      queue = [...p.once];
      loop = p.loop;
    },
  };
}
