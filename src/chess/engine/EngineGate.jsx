// Pide permiso (con el tamaño a la vista) antes de bajar el motor. Una vez guardado, deja pasar sin preguntar.
import { useEffect, useState } from 'preact/hooks';
import { Mascot } from '../../components/Mascot.jsx';
import { lang } from '../../i18n/index.js';
import { c } from '../text.js';
import { ENGINE } from './build.js';
import { download, isDownloaded, supported } from './load.js';

export function EngineGate({ children, title, wrap = (x) => x }) {
  const [st, setSt] = useState('checking');
  useEffect(() => {
    if (!supported()) setSt('unsupported');
    else
      isDownloaded().then(
        (yes) => setSt(yes ? 'ready' : 'ask'),
        () => setSt('ask'),
      );
  }, []);
  const get = async () => {
    setSt('loading');
    try {
      await download();
      setSt('ready');
    } catch {
      setSt('error');
    }
  };
  if (st === 'ready') return children;
  if (st === 'checking') return wrap(<div class="eng-gate" aria-busy="true" />);
  const size = String(ENGINE.megabytes).replace('.', lang === 'en' ? '.' : ',');
  return wrap(
    <div class="eng-gate">
      <Mascot pose={st === 'error' || st === 'unsupported' ? 'se_preocupa' : 'piensa'} size={150} />
      <h2>{st === 'unsupported' ? c('gate.noTitle') : (title ?? c('gate.title'))}</h2>
      <p role="status">
        {st === 'loading' ? c('gate.loading') : st === 'error' ? c('gate.error') : st === 'unsupported' ? c('gate.no') : c('gate.body', { size })}
      </p>
      {st !== 'unsupported' && (
        <button type="button" class="btn block" disabled={st === 'loading'} onClick={get}>
          {st === 'error' ? c('gate.retry') : c('gate.get', { size })}
        </button>
      )}
    </div>,
  );
}
