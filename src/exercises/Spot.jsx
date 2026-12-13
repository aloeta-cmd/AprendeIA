import { Mark } from '../components/Mark.jsx';
// «Detecta la alucinación»: tocar las frases falsas de una respuesta generada.
export function Spot({ ex, value, onChange, locked, result }) {
  const sel = value ?? [];
  const toggle = (i) => onChange(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i].sort((a, b) => a - b));
  return (
    <div class="spot">
      {ex.question && <p class="ask"><b>Pregunta:</b> {ex.question}</p>}
      <div class="bubble" role="group" aria-label={ex.groupLabel ?? 'Respuesta del asistente: toca las frases falsas'}>
        <span class="who">{ex.who ?? 'Asistente (simulado)'}</span>
        {ex.segments.map((seg, i) => {
          const picked = sel.includes(i);
          let cls = picked ? 'picked' : '';
          if (locked && !result) cls += seg.wrong ? ' was-wrong' : picked ? ' false-alarm' : '';
          return (
            <button type="button" class={`seg-txt ${cls}`} aria-pressed={picked} disabled={locked} onClick={() => toggle(i)}>
              {seg.text}
              {locked && !result && seg.wrong && <Mark ok={false} text=" (era falsa)" />}
              {locked && !result && picked && !seg.wrong && <Mark ok={false} text=" (era verdadera)" />}
            </button>
          );
        })}
      </div>
      <p class="hint">{ex.spotHint ?? 'Toca todas las frases que sean falsas o inventadas. Pueden ser una o varias.'}</p>
    </div>
  );
}
