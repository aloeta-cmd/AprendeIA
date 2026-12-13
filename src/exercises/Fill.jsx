// Completar el hueco con un banco de palabras.
import { useMemo } from 'preact/hooks';
import { shuffledIndices } from '../lib/checker.js';
import { t } from '../i18n/index.js';

export function Fill({ ex, value, onChange, locked }) {
  const order = useMemo(() => shuffledIndices(ex.options.length, ex.id.length * 13), [ex.id]);
  const [before, after] = ex.prompt.split('___');
  return (
    <>
      <p class="sentence">
        {before}
        <span class={`blank ${value ? '' : 'empty'}`} aria-live="polite">
          {value || <span class="sr-only">{t('ex.emptyBlank')}</span>}
          {!value && '____'}
        </span>
        {after}
      </p>
      <div class="bank" role="radiogroup" aria-label={t('ex.words')}>
        {order.map((i) => {
          const w = ex.options[i];
          return (
            <button
              type="button"
              role="radio"
              aria-checked={value === w}
              class="tile"
              style={value === w ? 'border-color:var(--violet);background:var(--violet-soft)' : ''}
              disabled={locked}
              onClick={() => onChange(value === w ? null : w)}
            >
              {w}
            </button>
          );
        })}
      </div>
    </>
  );
}
