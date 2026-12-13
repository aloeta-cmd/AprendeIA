// Mini simulación: la temperatura cambia la distribución del siguiente token.
import { useState } from 'preact/hooks';
import { sampleIndex, softmax } from '../lib/sims.js';
import { Slider } from './Slider.jsx';

export function TemperatureSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const probs = softmax(ex.logits, st.T);
  const [samples, setSamples] = useState([]);
  const pct = (p) => `${Math.round(p * 100)} %`;

  const sample = () => {
    const picks = Array.from({ length: 5 }, () => ex.tokens[sampleIndex(probs, Math.random())]);
    setSamples(picks);
  };

  return (
    <div class="sim">
      <p class="sample">«{ex.context}»</p>
      <div class="bars" role="list" aria-label="Probabilidad de cada siguiente palabra">
        {ex.tokens.map((tok, i) => (
          <div class={`bar ${i === ex.goal.token ? 'goal' : ''}`} role="listitem">
            <span>{tok}</span>
            <div class="track" aria-hidden="true"><div class="fill" style={{ width: pct(probs[i]) }} /></div>
            <output>{pct(probs[i])}</output>
          </div>
        ))}
      </div>
      <Slider
        label="temp."
        srLabel="temperatura"
        min={ex.range.T[0]}
        max={ex.range.T[1]}
        step={ex.range.step}
        value={st.T}
        disabled={locked}
        format={(v) => v.toLocaleString('es', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
        onInput={(T) => {
          onChange({ T: Math.round(T * 10) / 10 });
          setSamples([]);
        }}
      />
      <div class="row">
        <button type="button" class="btn ghost small" onClick={sample}>Generar 5 veces</button>
        <span class="hint" aria-live="polite">{samples.length ? samples.join(' · ') : 'Prueba a muestrear con distintas temperaturas.'}</span>
      </div>
    </div>
  );
}
