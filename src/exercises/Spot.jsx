import { Mark } from '../components/Mark.jsx';
import { t } from '../i18n/index.js';
// «Detecta la alucinación»: tocar las frases falsas de una respuesta generada.
export function Spot({ ex, value, onChange, locked, result }) {
  const sel = value ?? [];
  const toggle = (i) => onChange(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i].sort((a, b) => a - b));
  return (
    <div class="spot">
      {ex.question && (
        <p class="ask">
          <b>{t('ex.question')}</b> {ex.question}
        </p>
      )}
      <div class="bubble" role="group" aria-label={ex.groupLabel ?? t('ex.spotGroup')}>
        <span class="who">{ex.who ?? t('ex.spotWho')}</span>
        {ex.segments.map((seg, i) => {
          const picked = sel.includes(i);
          let cls = picked ? 'picked' : '';
          if (locked && !result) cls += seg.wrong ? ' was-wrong' : picked ? ' false-alarm' : '';
          return (
            <button type="button" class={`seg-txt ${cls}`} aria-pressed={picked} disabled={locked} onClick={() => toggle(i)}>
              {seg.text}
              {locked && !result && seg.wrong && <Mark ok={false} text={t('ex.wasFalse')} />}
              {locked && !result && picked && !seg.wrong && <Mark ok={false} text={t('ex.wasTrue')} />}
            </button>
          );
        })}
      </div>
      <p class="hint">{ex.spotHint ?? t('ex.spotHint')}</p>
    </div>
  );
}
