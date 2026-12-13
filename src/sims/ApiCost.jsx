// Mini simulación: elegir modelo, contexto y longitud de respuesta para cumplir requisitos y presupuesto.
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { apiChecks, callCost, inputTokens, monthlyCost } from '../lib/apicost.js';
import { Slider } from './Slider.jsx';

export function ApiCostSim({ ex, value, onChange, locked }) {
  const st = value ?? ex.initial;
  const model = ex.models.find((m) => m.id === st.model);
  const inTok = inputTokens(ex, st.chunks);
  const per = callCost(model, inTok, st.outTokens);
  const month = monthlyCost(ex, st);
  const ok = apiChecks(ex, st);
  const money = (v, d = 2) => `${v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d })} $`;
  const n = (v) => v.toLocaleString(lang);
  const Check = ({ pass, children }) => (
    <li class={pass ? 'ok' : 'bad'}>
      <span aria-hidden="true">{pass ? '✓' : '✗'}</span> {children}
      <span class="sr-only">{pass ? ' (cumple)' : ' (no cumple)'}</span>
    </li>
  );
  return (
    <div class="sim">
      <div class="seg" role="radiogroup" aria-label="Modelo">
        {ex.models.map((m) => (
          <button type="button" role="radio" aria-checked={st.model === m.id} disabled={locked} onClick={() => onChange({ ...st, model: m.id })}>
            {m.name}
          </button>
        ))}
      </div>
      <p class="hint">
        {model.name}: {money(model.priceIn)} por millón de tokens de entrada y {money(model.priceOut)} por millón de salida. Calidad {'★'.repeat(model.quality)}
        {'☆'.repeat(3 - model.quality)}.
      </p>
      <Slider
        label="fragmentos de contexto"
        min={0}
        max={ex.maxChunks}
        step={1}
        value={st.chunks}
        disabled={locked}
        onInput={(c) => onChange({ ...st, chunks: c })}
      />
      <Slider
        label="tokens de respuesta"
        min={100}
        max={1000}
        step={100}
        value={st.outTokens}
        disabled={locked}
        onInput={(o) => onChange({ ...st, outTokens: o })}
      />
      <div class="api-sum">
        <div>
          <span>entrada</span>
          <b>{n(inTok)}</b>
          <small>tokens</small>
        </div>
        <div>
          <span>salida</span>
          <b>{n(st.outTokens)}</b>
          <small>tokens</small>
        </div>
        <div>
          <span>por llamada</span>
          <b>{money(per, 4)}</b>
        </div>
        <div>
          <span>al mes</span>
          <b>{money(month)}</b>
          <small>{n(ex.callsPerDay)} llamadas/día</small>
        </div>
      </div>
      <Meter as="ul" class="checks">
        <Check pass={ok.quality}>Calidad mínima {'★'.repeat(ex.minQuality)}</Check>
        <Check pass={ok.context}>Al menos {ex.minChunks} fragmentos de contexto</Check>
        <Check pass={ok.answer}>Respuestas de al menos {ex.minOut} tokens</Check>
        <Check pass={ok.budget}>Presupuesto ≤ {money(ex.budget, 0)} al mes</Check>
      </Meter>
    </div>
  );
}
