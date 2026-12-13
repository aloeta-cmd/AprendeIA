// Mini simulación: explorar a qué palabras «presta atención» cada palabra (pesos ilustrativos).
import { fmtPct } from '../i18n/index.js';
import { useState } from 'preact/hooks';

export function AttentionSim({ ex, value, onChange, locked }) {
  const st = value ?? { pick: null };
  const [focus, setFocus] = useState(ex.query);
  const [matrix, setMatrix] = useState(false);
  const row = ex.weights[focus];
  const n = ex.tokens.length;
  const pct = (v) => fmtPct(v);
  return (
    <div class="sim">
      <p class="hint">Toca una palabra para ver su atención. Cuanto más intenso el fondo, más atención presta «{ex.tokens[focus]}» a esa palabra.</p>
      <div class="att-row" role="group" aria-label="Palabras de la frase">
        {ex.tokens.map((t, j) => (
          <button
            type="button"
            class={`att ${j === focus ? 'focus' : ''}`}
            style={{ '--a': row[j] }}
            aria-pressed={j === focus}
            aria-label={`${t}: ${pct(row[j])} de la atención de ${ex.tokens[focus]}`}
            onClick={() => setFocus(j)}
          >
            {t}
            <small>{pct(row[j])}</small>
          </button>
        ))}
      </div>
      <button type="button" class="link-btn" onClick={() => setMatrix(!matrix)} aria-expanded={matrix}>
        {matrix ? 'Ocultar' : 'Ver'} la matriz de atención completa
      </button>
      {matrix && (
        <svg
          viewBox={`0 0 ${n * 22 + 80} ${n * 22 + 80}`}
          class="figure"
          role="img"
          aria-label="Matriz de atención: cada fila es una palabra y cada columna a quién atiende"
        >
          {ex.tokens.map((t, i) => (
            <text x="76" y={80 + i * 22 + 15} text-anchor="end" font-size="10" class={i === focus ? '' : 'm'}>
              {t}
            </text>
          ))}
          {ex.tokens.map((t, j) => (
            <text x={80 + j * 22 + 11} y="74" font-size="10" class="m" transform={`rotate(-60 ${80 + j * 22 + 11} 74)`}>
              {t}
            </text>
          ))}
          {ex.weights.map((r, i) =>
            r.map((v, j) => <rect x={80 + j * 22} y={80 + i * 22} width="21" height="21" rx="3" fill="var(--violet)" opacity={0.08 + v * 1.6} />),
          )}
        </svg>
      )}
      <p class="prompt" style="font-size:1rem;margin:4px 0 0">
        {ex.question}
      </p>
      <div class="seg" role="radiogroup" aria-label="Tu respuesta">
        {ex.choices.map((j) => (
          <button type="button" role="radio" aria-checked={st.pick === j} disabled={locked} onClick={() => onChange({ pick: j })}>
            {ex.tokens[j]}
          </button>
        ))}
      </div>
    </div>
  );
}
