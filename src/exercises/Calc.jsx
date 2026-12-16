// «Calcula»: una cuenta con los datos a la vista. La comparten los cursos que piden escribir un número.
import { readNumber } from '../lib/number.js';
import './calc.css';

/** `text` trae las etiquetas del curso: { answer, bad }; `solution` es la respuesta ya con formato. */
export function Calc({ ex, value, onChange, locked, result, text: label, solution }) {
  const text = value?.text ?? '';
  const bad = text !== '' && !readNumber(text).length;
  return (
    <>
      {ex.data && (
        <dl class="tc-data">
          {ex.data.map(([k, v]) => (
            <div>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <label class={`tc-input ${locked ? (result ? 'ok' : 'bad') : ''}`}>
        <span>{label.answer}</span>
        <input
          type="text"
          inputMode="decimal"
          autocomplete="off"
          value={text}
          disabled={locked}
          aria-invalid={bad}
          onInput={(e) => {
            const raw = e.currentTarget.value;
            onChange({ text: raw, values: readNumber(raw), solution });
          }}
        />
        {ex.unit && <b>{ex.unit}</b>}
      </label>
      <p class="tc-err" role="status">
        {bad ? label.bad : ''}
      </p>
    </>
  );
}
