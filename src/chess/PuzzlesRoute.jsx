// Rutas de ajedrez: descargan la pantalla (y el ajedrez) solo al entrar.
import { Async } from '../components/Async.jsx';
import { t } from '../i18n/index.js';

const load = () => import('./Puzzles.jsx');

export function Puzzles(props) {
  return (
    <Async load={load} label={t('loading.lesson')}>
      {(m) => <m.Puzzles {...props} />}
    </Async>
  );
}

const loadPlay = () => import('./Play.jsx');

export function Play() {
  return (
    <Async load={loadPlay} label={t('loading.lesson')}>
      {(m) => <m.Play />}
    </Async>
  );
}
