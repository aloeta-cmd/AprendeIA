// Sonidos suaves opcionales sintetizados con Web Audio (sin archivos). Desactivados por defecto.
let ctx = null;

function ac() {
  if (typeof window === 'undefined') return null;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!ctx) ctx = new C();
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
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Notas (Hz) de una escala pentatónica: suenan bien en cualquier combinación.
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, G4: 392, E4: 329.63 };

export const SOUNDS = {
  correct: () => { tone(N.E5, 0, 0.18); tone(N.A5, 0.09, 0.25); },
  wrong: () => { tone(N.E4, 0, 0.22, { type: 'triangle', gain: 0.05 }); tone(N.G4 * 0.9, 0.12, 0.28, { type: 'triangle', gain: 0.04 }); },
  complete: () => [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, i * 0.11, 0.35)),
  achievement: () => [N.G5, N.C6, N.A5, N.C6].forEach((f, i) => tone(f, i * 0.08, 0.3, { gain: 0.05 })),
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
