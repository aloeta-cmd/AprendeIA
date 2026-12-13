// Ordenar pasos: se tocan las fichas en el orden correcto; tocar una ficha colocada la devuelve.
import { useMemo } from 'preact/hooks';
import { shuffledIndices } from '../lib/checker.js';

export function Order({ ex, value = [], onChange, locked }) {
  const bank = useMemo(() => shuffledIndices(ex.items.length, ex.id.length * 7 + ex.items.length), [ex.id]);
  const chosen = value ?? [];
  return (
    <>
      <ol class="tray" data-empty="Toca las fichas en orden" aria-label="Tu orden">
        {chosen.map((orig, pos) => (
          <li style="list-style:none">
            <button type="button" class="tile" disabled={locked} onClick={(e) => {
                const tray = e.currentTarget.closest('ol');
                onChange(chosen.filter((x) => x !== orig));
                setTimeout(() => {
                  const btns = tray.querySelectorAll('button');
                  (btns[Math.min(pos, btns.length - 1)] ?? tray.nextElementSibling?.querySelector('button:not(:disabled)'))?.focus();
                }, 0);
              }} aria-label={`${pos + 1}. ${ex.items[orig]}. Quitar`}>
              <span class="num">{pos + 1}</span> {ex.items[orig]}
            </button>
          </li>
        ))}
      </ol>
      <div class="bank" role="group" aria-label="Fichas disponibles">
        {bank.map((orig) => {
          const used = chosen.includes(orig);
          return (
            <button type="button" class={`tile ${used ? 'used' : ''}`} disabled={locked || used} aria-hidden={used} onClick={(e) => {
              const bankEl = e.currentTarget.parentElement;
              onChange([...chosen, orig]);
              setTimeout(() => (bankEl.querySelector('button:not(:disabled)') ?? document.querySelector('.lesson-foot .btn:not(:disabled)'))?.focus(), 0);
            }}>
              {ex.items[orig]}
            </button>
          );
        })}
      </div>
    </>
  );
}
