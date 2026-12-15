// Sonidos suaves opcionales sintetizados con Web Audio (sin archivos). Desactivados por defecto.
// Todo pasa por un bus maestro (filtro suave + compresor) para un sonido cálido y sin saturar.
let ctx = null;
let bus = null;

function ac() {
  if (typeof window === 'undefined') return null;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!ctx) {
    ctx = new C();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    lp.connect(comp).connect(ctx.destination);
    bus = lp;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, { type = 'sine', gain = 0.06 } = {}) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(bus);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Timbre de campanita: fundamental + armónicos que se apagan antes (más rico que un seno puro). */
function bell(freq, start, dur, gain = 0.05) {
  tone(freq, start, dur, { gain });
  tone(freq * 2, start, dur * 0.6, { gain: gain * 0.35 });
  tone(freq * 3.01, start, dur * 0.35, { gain: gain * 0.15 });
}

// Notas (Hz) de una escala pentatónica: suenan bien en cualquier combinación.
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, G4: 392, E4: 329.63 };

export const SOUNDS = {
  correct: () => {
    bell(N.E5, 0, 0.22);
    bell(N.A5, 0.09, 0.32);
  },
  wrong: () => {
    tone(N.E4, 0, 0.22, { type: 'triangle', gain: 0.05 });
    tone(N.G4 * 0.9, 0.12, 0.28, { type: 'triangle', gain: 0.04 });
  },
  complete: () => [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => bell(f, i * 0.11, 0.45)),
  achievement: () => [N.G5, N.C6, N.A5, N.C6].forEach((f, i) => bell(f, i * 0.08, 0.4, 0.04)),
  // Fanfarria de unidad completada: arpegio ascendente y acorde final sostenido.
  unit: () => {
    [N.C5, N.D5, N.E5, N.G5, N.A5].forEach((f, i) => bell(f, i * 0.09, 0.35, 0.045));
    [N.C5, N.E5, N.G5, N.C6].forEach((f) => bell(f, 0.5, 1.2, 0.035));
  },
  // Pieza que se posa en el tablero: golpe corto y grave con un toque de madera.
  move: () => {
    tone(196, 0, 0.09, { type: 'triangle', gain: 0.09 });
    tone(N.G5, 0, 0.03, { gain: 0.02 });
  },
  tap: () => tone(N.D5, 0, 0.06, { gain: 0.03 }),
};

/** Reproduce un sonido si están activados. Nunca lanza errores. */
export function play(name, enabled) {
  if (!enabled) return;
  try {
    SOUNDS[name]?.();
  } catch {
    /* sin audio */
  }
}
