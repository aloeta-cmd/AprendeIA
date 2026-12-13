import { Mark } from '../components/Mark.jsx';
import { t } from '../i18n/index.js';
// Clasificar ejemplos en categorías.
export function Classify({ ex, value, onChange, locked, result }) {
  const v = value ?? Array(ex.items.length).fill(null);
  return (
    <div class="classify">
      {ex.items.map((it, i) => {
        const state = locked && !result && v[i] !== null ? (v[i] === it.cat ? 'correct' : 'wrong') : '';
        return (
          <div class={`item ${state}`}>
            <p id={`${ex.id}-it${i}`}>
              {it.text}
              {state && <Mark ok={state === 'correct'} text={state === 'correct' ? t('ex.classOk') : t('ex.classBad', { cat: ex.categories[it.cat] })} />}
            </p>
            <div class="seg" role="radiogroup" aria-labelledby={`${ex.id}-it${i}`}>
              {ex.categories.map((c, ci) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={v[i] === ci}
                  disabled={locked}
                  onClick={() => {
                    const next = [...v];
                    next[i] = ci;
                    onChange(next);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
