// Mini simulación: la temperatura cambia la distribución del siguiente token.
import { fmtPct, quote, lang, t } from '../i18n/index.js';
import { useState } from 'preact/hooks';
import { sampleIndex, softmax } from '../lib/sims.js';
import { Slider } from './Slider.jsx';

export function TemperatureSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const probs = softmax(ex.logits, st.T);
  const [samples, setSamples] = useState([]);

  const sample = () => {
    const picks = Array.from({ length: 5 }, () => ex.tokens[sampleIndex(probs, Math.random())]);
    setSamples(picks);
  };

  return (
    <div class="sim">
      <p class="sample">{quote(ex.context)}</p>
      <div class="bars" role="list" aria-label={t('sim.nextWordProbs')}>
        {ex.tokens.map((tok, i) => (
          <div class={`bar ${i === ex.goal.token ? 'goal' : ''}`} role="listitem">
            <span>{tok}</span>
            <div class="track" aria-hidden="true">
              <div class="fill" style={{ width: `${probs[i] * 100}%` }} />
            </div>
            <output>{fmtPct(probs[i])}</output>
          </div>
        ))}
      </div>
      <Slider
        label={t('sim.tempShort')}
        srLabel={t('sim.temperature')}
        min={ex.range.T[0]}
        max={ex.range.T[1]}
        step={ex.range.step}
        value={st.T}
        disabled={locked}
        format={(v) => v.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
        onInput={(T) => {
          onChange({ T: Math.round(T * 10) / 10 });
          setSamples([]);
        }}
      />
      <div class="row">
        <button type="button" class="btn ghost small" onClick={sample}>
          {t('sim.sample5')}
        </button>
        <span class="hint" aria-live="polite">
          {samples.length ? samples.join(' · ') : t('sim.sampleHint')}
        </span>
      </div>
    </div>
  );
}
