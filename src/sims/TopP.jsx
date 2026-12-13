// Mini simulación: temperatura + top-p (muestreo de núcleo).
import { fmtPct, lang } from '../i18n/index.js';
import { useState } from 'preact/hooks';
import { nucleus, sampleIndex, softmax } from '../lib/sims.js';
import { Slider } from './Slider.jsx';

export function TopPSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const probs = softmax(ex.logits, st.T);
  const keep = nucleus(probs, st.p);
  const mass = keep.reduce((a, i) => a + probs[i], 0);
  const [samples, setSamples] = useState([]);
  const pct = (v) => fmtPct(v);
  const f1 = (v) => v.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const sample = () => {
    const renorm = keep.map((i) => probs[i] / mass);
    setSamples(Array.from({ length: 5 }, () => ex.tokens[keep[sampleIndex(renorm, Math.random())]]));
  };
  return (
    <div class="sim">
      <p class="sample">«{ex.context}»</p>
      <div class="bars" role="list" aria-label="Candidatos al siguiente token">
        {ex.tokens.map((tok, i) => {
          const inside = keep.includes(i);
          return (
            <div class={`bar ${inside ? '' : 'out'}`} role="listitem" aria-label={`${tok}: ${pct(probs[i])}${inside ? '' : ', descartado por top-p'}`}>
              <span>{tok}</span>
              <div class="track" aria-hidden="true">
                <div class="fill" style={{ width: `${probs[i] * 100}%` }} />
              </div>
              <output>{inside ? pct(probs[i]) : 'fuera'}</output>
            </div>
          );
        })}
      </div>
      <Slider
        label="temp."
        srLabel="temperatura"
        min={ex.range.T[0]}
        max={ex.range.T[1]}
        step={0.1}
        value={st.T}
        disabled={locked}
        format={f1}
        onInput={(T) => {
          onChange({ ...st, T: Math.round(T * 10) / 10 });
          setSamples([]);
        }}
      />
      <Slider
        label="top-p"
        min={0.1}
        max={1}
        step={0.05}
        value={st.p}
        disabled={locked}
        format={f1}
        onInput={(p) => {
          onChange({ ...st, p: Math.round(p * 100) / 100 });
          setSamples([]);
        }}
      />
      <div class="row">
        <button type="button" class="btn ghost small" onClick={sample}>
          Generar 5 veces
        </button>
        <span class="hint" aria-live="polite">
          {samples.length ? samples.join(' · ') : `${keep.length} candidatos suman ${pct(mass)}.`}
        </span>
      </div>
    </div>
  );
}
