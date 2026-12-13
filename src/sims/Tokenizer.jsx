// Mini simulación: tokenizar una frase y ver cuántos tokens produce.
import { lang } from '../i18n/index.js';
import { Meter } from '../components/Meter.jsx';
import { tokenId, tokenize, wordCount } from '../lib/tokenizer.js';

const HUES = [262, 32, 190, 330, 140, 210, 12, 290];

export function TokenizerSim({ ex, value, onChange, locked }) {
  const st = value ?? { text: ex.initial?.text ?? '' };
  const toks = tokenize(st.text);
  const words = wordCount(st.text);
  const ratio = words ? (toks.length / words).toLocaleString(lang, { maximumFractionDigits: 2 }) : '—';
  return (
    <div class="sim">
      <label class="hint" for={`tok-${ex.id}`}>
        Escribe aquí:
      </label>
      <input
        id={`tok-${ex.id}`}
        class="textin"
        type="text"
        value={st.text}
        disabled={locked}
        autocomplete="off"
        spellcheck={false}
        maxLength={120}
        placeholder={ex.placeholder ?? 'Escribe una frase…'}
        onInput={(e) => onChange({ text: e.currentTarget.value })}
      />
      <div class="tokens" role="group" aria-label="Tokens">
        {toks.map((t, i) => (
          <span class="tok" style={{ '--h': HUES[i % HUES.length] }} title={`id ${tokenId(t)}`}>
            {t.space && (
              <span class="sp" aria-hidden="true">
                ·
              </span>
            )}
            {t.text}
            <small aria-hidden="true">{tokenId(t)}</small>
          </span>
        ))}
      </div>
      <Meter>
        {words} {words === 1 ? 'palabra' : 'palabras'} · {toks.length} tokens · {ratio} tokens por palabra
      </Meter>
      <p class="hint">El punto · indica que el token incluye el espacio anterior. Los números pequeños son ids ilustrativos.</p>
    </div>
  );
}
