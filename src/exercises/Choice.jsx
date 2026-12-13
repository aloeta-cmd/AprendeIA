// Opción múltiple y verdadero/falso.
import { useMemo } from 'preact/hooks';
import { shuffledIndices } from '../lib/checker.js';
import { Mark } from '../components/Mark.jsx';
import { t } from '../i18n/index.js';

export function MultipleChoice({ ex, value, onChange, locked, seed, result }) {
  const order = useMemo(() => shuffledIndices(ex.options.length, seed), [ex.id, seed]);
  return (
    <div class="options" role="radiogroup" aria-label={t('ex.options')}>
      {order.map((orig, i) => {
        const selected = value === orig;
        let cls = '';
        if (locked && orig === ex.answer && result) cls = 'correct';
        else if (locked && selected) cls = result ? 'correct' : 'wrong';
        return (
          <button
            type="button"
            role="radio"
            aria-checked={selected}
            class={`option ${cls}`}
            disabled={locked}
            onClick={() => onChange(orig)}
            data-key={i + 1}
          >
            <span class="key" aria-hidden="true">{i + 1}</span>
            {ex.options[orig]}
            {cls && <Mark ok={cls === 'correct'} />}
          </button>
        );
      })}
    </div>
  );
}

export function TrueFalse({ ex, value, onChange, locked, result }) {
  return (
    <>
      <p class="statement">{ex.statement}</p>
      <div class="options tf" role="radiogroup" aria-label={t('kind.tf')}>
        {[
          [true, t('ex.true')],
          [false, t('ex.false')],
        ].map(([v, label], i) => {
          const selected = value === v;
          const cls = locked && selected ? (result ? 'correct' : 'wrong') : '';
          return (
            <button type="button" role="radio" aria-checked={selected} class={`option ${cls}`} disabled={locked} onClick={() => onChange(v)} data-key={i + 1}>
              <span class="key" aria-hidden="true">{i + 1}</span>
              {label}
              {cls && <Mark ok={cls === 'correct'} />}
            </button>
          );
        })}
      </div>
    </>
  );
}
