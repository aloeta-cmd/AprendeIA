// Registra el service worker y avisa cuando hay una versión nueva esperando.
// Con `quiet` (durante una lección) no interrumpe: el aviso aparece al volver a la ruta.
import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n/index.js';

export function UpdateBanner({ quiet = false }) {
  const [waiting, setWaiting] = useState(null);
  const [later, setLater] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    let reloading = false;
    // En la primera visita el service worker toma el control sin que haya versión nueva: recargar ahí
    // interrumpiría la bienvenida o la lección a medias.
    let controlled = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!controlled) {
        controlled = true;
        return;
      }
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

  if (!waiting || quiet || later) return null;
  return (
    <div class="update" role="status">
      <span>{t('app.update')}</span>
      <button type="button" class="link-btn later" onClick={() => setLater(true)}>
        {t('app.updateLater')}
      </button>
      <button type="button" class="btn amber small" onClick={() => waiting.postMessage('SKIP_WAITING')}>
        {t('app.updateBtn')}
      </button>
    </div>
  );
}
