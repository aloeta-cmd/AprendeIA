// Puerta de entrada al ajedrez desde el resto de la app: el tablero, las reglas y sus estilos se descargan al usarse.
import { useState } from 'preact/hooks';
import { Async } from '../components/Async.jsx';
import { t } from '../i18n/index.js';

let mod = null;
const load = () => import('./ChessExercise.jsx').then((m) => (mod = m));

/** `part`: 'ChessExercise' (ejercicio) o 'Diagram' (tablero ilustrativo). */
export function Chess({ part = 'ChessExercise', ...props }) {
  // Se decide una sola vez por montaje: cambiar de rama al llegar el módulo remontaría el tablero y perdería la jugada.
  const [ready] = useState(mod);
  const render = (m) => {
    const Part = m[part];
    return <Part {...props} />;
  };
  return ready ? (
    render(ready)
  ) : (
    <Async load={load} label={t('loading.lesson')}>
      {render}
    </Async>
  );
}
