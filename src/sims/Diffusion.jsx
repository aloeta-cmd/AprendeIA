// Mini simulación de difusión: añadir ruido paso a paso (proceso directo) o quitarlo guiado por un texto (proceso inverso).
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { alphaBar, gaussianNoise, noisy, toDisplay } from '../lib/diffusion.js';
import { parseImage } from '../lib/vision.js';
import { Img } from './Convolution.jsx';
import { Slider } from './Slider.jsx';

function Meters({ a }) {
  const pct = (v) => `${Math.round(v * 100)}%`;
  const fmt = (v) => v.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <div class="bars">
      <div class="bar">
        <span>señal</span>
        <div class="track">
          <div class="fill" style={{ width: pct(Math.sqrt(a)) }} />
        </div>
        <output>{fmt(Math.sqrt(a))}</output>
      </div>
      <div class="bar goal">
        <span>ruido</span>
        <div class="track">
          <div class="fill" style={{ width: pct(Math.sqrt(1 - a)) }} />
        </div>
        <output>{fmt(Math.sqrt(1 - a))}</output>
      </div>
    </div>
  );
}

const f2 = (v) => v.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function DiffusionSim({ ex, value, onChange, locked }) {
  const T = ex.T;
  const st = value ?? ex.initial;
  const images = ex.prompts.map((p) => parseImage(p.image));
  const h = images[0].length;
  const w = images[0][0].length;
  const eps = gaussianNoise(ex.seed, h, w);
  const a = alphaBar(st.t, T);

  if (ex.mode === 'forward') {
    const x = toDisplay(noisy(images[0], eps, st.t, T));
    return (
      <div class="sim">
        <div class="diff-one">
          <Img data={x} label={`Imagen en el paso ${st.t} de ${T}`} />
        </div>
        <Slider label="paso de ruido" min={0} max={T} step={1} value={st.t} disabled={locked} onInput={(t) => onChange({ t })} />
        <Meters a={a} />
        <Meter>
          Paso {st.t} de {T}: peso de la señal {f2(Math.sqrt(a))} · peso del ruido {f2(Math.sqrt(1 - a))}
          {a < 0.5 ? ' (domina el ruido)' : ''}
        </Meter>
      </div>
    );
  }

  // Proceso inverso: el «modelo» predice en cada paso la imagen limpia que corresponde al texto elegido
  // y vuelve a mezclarla con el mismo ruido, pero con menos peso (estilo DDIM, con un predictor ideal).
  const idx = ex.prompts.findIndex((p) => p.id === st.prompt);
  const x0 = idx >= 0 ? images[idx] : images[0];
  const x = toDisplay(st.t === T || idx < 0 ? eps : noisy(x0, eps, st.t, T));
  const started = st.t < T;
  return (
    <div class="sim">
      <div class="seg" role="radiogroup" aria-label="Texto que guía la generación">
        {ex.prompts.map((p) => (
          <button type="button" role="radio" aria-checked={st.prompt === p.id} disabled={locked || started} onClick={() => onChange({ ...st, prompt: p.id })}>
            «{p.label}»
          </button>
        ))}
      </div>
      <div class="diff-one">
        <Img data={x} label={started ? `Generando «${ex.prompts[idx]?.label}»: paso ${st.t} de ${T}` : 'Ruido puro'} />
      </div>
      <Meters a={a} />
      <div class="sim-actions">
        <button type="button" class="btn small" disabled={locked || !st.prompt || st.t === 0} onClick={() => onChange({ ...st, t: st.t - 1 })}>
          Quitar ruido (1 paso)
        </button>
        <button type="button" class="btn small ghost" disabled={locked || !started} onClick={() => onChange({ ...st, t: T })}>
          Reiniciar
        </button>
      </div>
      <Meter>{!st.prompt ? 'Elige primero un texto.' : st.t === 0 ? '¡Imagen generada!' : `Quedan ${st.t} pasos de limpieza.`}</Meter>
    </div>
  );
}
