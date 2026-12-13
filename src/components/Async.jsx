// Carga asíncrona con estados de carga y de error bien diseñados (reintento incluido).
import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n/index.js';
import { Mascot } from './Mascot.jsx';

export function Async({ load, children, label }) {
  const [st, setSt] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setSt({ status: 'loading' });
    // Solo se muestra el indicador si tarda (evita parpadeos en cargas rápidas o en caché).
    const slow = setTimeout(() => alive && setSt((s) => (s.status === 'loading' ? { status: 'slow' } : s)), 250);
    load().then(
      (value) => alive && setSt({ status: 'ok', value }),
      (error) => alive && setSt({ status: 'error', error }),
    );
    return () => {
      alive = false;
      clearTimeout(slow);
    };
  }, [attempt]);

  if (st.status === 'ok') return children(st.value);
  if (st.status === 'error') {
    return (
      <div class="state-screen" role="alert">
        <Mascot mood="oops" className="big" />
        <h1>{t('loading.errorTitle')}</h1>
        <p class="muted">{navigator.onLine === false ? t('loading.offline') : t('loading.errorBody')}</p>
        <div class="stack">
          <button type="button" class="btn block" onClick={() => setAttempt((a) => a + 1)}>
            {t('loading.retry')}
          </button>
          <a class="btn ghost block" href="#/">
            {t('loading.back')}
          </a>
        </div>
      </div>
    );
  }
  if (st.status === 'slow') {
    return (
      <div class="state-screen" aria-busy="true">
        <div class="skeleton-bar" />
        <Mascot mood="think" anim="spin" className="big" />
        <p class="muted" role="status">
          {label}
        </p>
        <div class="skeleton-line" />
        <div class="skeleton-line short" />
      </div>
    );
  }
  return <div class="state-screen" aria-busy="true" />;
}
