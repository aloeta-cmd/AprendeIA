// Emparejar conceptos: tocar uno de la izquierda y luego su pareja de la derecha.
import { useMemo, useState } from 'preact/hooks';
import { shuffledIndices } from '../lib/checker.js';
import { t } from '../i18n/index.js';

const PAIR_COLORS = ['#7c5cff', '#ffb547', '#2bb3a0', '#ff6f91', '#4c8dff', '#b46cff'];

export function Match({ ex, value, onChange, locked }) {
  const n = ex.pairs.length;
  const right = useMemo(() => shuffledIndices(n, ex.id.length * 31 + n), [ex.id]);
  const map = value ?? Array(n).fill(null);
  const [active, setActive] = useState(null);

  const pairOfRight = (r) => map.indexOf(r);
  const pickLeft = (l) => {
    if (map[l] !== null) {
      const next = [...map];
      next[l] = null;
      onChange(next);
      setActive(l);
      return;
    }
    setActive(active === l ? null : l);
  };
  const pickRight = (r) => {
    const owner = pairOfRight(r);
    const next = [...map];
    if (owner >= 0) next[owner] = null;
    if (active !== null) {
      next[active] = r;
      setActive(null);
    }
    onChange(next);
  };

  return (
    <div class="match">
      <div class="col" role="group" aria-label={t('ex.concepts')}>
        {ex.pairs.map(([a], l) => {
          const paired = map[l] !== null;
          return (
            <button
              type="button"
              class={`tile ${paired ? 'paired' : ''}`}
              style={paired ? `--pair:${PAIR_COLORS[l % PAIR_COLORS.length]}` : ''}
              aria-pressed={active === l}
              disabled={locked}
              onClick={() => pickLeft(l)}
              aria-label={paired ? t('ex.pairedWith', { a, b: ex.pairs[map[l]][1] }) : a}
            >
              {paired ? (
                <span class="pairno" aria-hidden="true">
                  {l + 1}
                </span>
              ) : (
                <span class="dot" />
              )}
              {a}
            </button>
          );
        })}
      </div>
      <div class="col" role="group" aria-label={t('ex.definitions')}>
        {right.map((r) => {
          const owner = pairOfRight(r);
          return (
            <button
              type="button"
              class={`tile ${owner >= 0 ? 'paired' : ''}`}
              style={owner >= 0 ? `--pair:${PAIR_COLORS[owner % PAIR_COLORS.length]}` : ''}
              disabled={locked}
              aria-disabled={active === null && owner < 0 ? 'true' : undefined}
              aria-label={owner >= 0 ? t('ex.pairedWith', { a: ex.pairs[r][1], b: ex.pairs[owner][0] }) : undefined}
              onClick={() => (active !== null || owner >= 0) && pickRight(r)}
            >
              {owner >= 0 ? (
                <span class="pairno" aria-hidden="true">
                  {owner + 1}
                </span>
              ) : (
                <span class="dot" />
              )}
              {ex.pairs[r][1]}
            </button>
          );
        })}
      </div>
      <p class="hint" style="grid-column:1/-1;margin:4px 0 0" aria-live="polite">
        {active !== null ? t('ex.matchPick', { item: ex.pairs[active][0] }) : t('ex.matchHint')}
      </p>
    </div>
  );
}
