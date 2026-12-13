// Registra el service worker y avisa cuando hay una versión nueva esperando.
import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n/index.js';

export function UpdateBanner({ top = false }) {
  const [waiting, setWaiting] = useState(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const sw = reg.installing;
          sw?.addEventListener('statechange', () => {
            if (sw.state === 'installed' && navigator.serviceWorker.controller) setWaiting(sw);
          });
        });
        // Buscar actualizaciones al volver a la app y cada hora.
        const check = () => reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
        setInterval(check, 60 * 60 * 1000);
      })
      .catch(() => {});
  }, []);

  if (!waiting) return null;
  return (
    <div class={`update ${top ? 'top' : ''}`} role="alert">
      <span>{t('app.update')}</span>
      <button type="button" class="btn amber small" onClick={() => waiting.postMessage('SKIP_WAITING')}>
        {t('app.updateBtn')}
      </button>
    </div>
  );
}
