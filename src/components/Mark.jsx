// Marca de acierto/fallo que no depende solo del color: símbolo visible + texto para lectores de pantalla.
import { t } from '../i18n/index.js';
export function Mark({ ok, text }) {
  return (
    <>
      <span class="mark" aria-hidden="true">
        {ok ? '✓' : '✗'}
      </span>
      <span class="sr-only">{text ?? (ok ? t('ex.markOk') : t('ex.markBad'))}</span>
    </>
  );
}
