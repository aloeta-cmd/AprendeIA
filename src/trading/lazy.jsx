// Puerta de entrada a los gráficos de velas: se descargan la primera vez que una lección los necesita.
import { useState } from 'preact/hooks';
import { Async } from '../components/Async.jsx';
import { t } from '../i18n/index.js';

let mod = null;
const load = () => import('./TradingExercise.jsx').then((m) => (mod = m));

/** `part`: 'TradingExercise' (ejercicio) o 'Figure' (gráfico ilustrativo). */
export function Trading({ part = 'TradingExercise', ...props }) {
  // Como en src/chess/lazy.jsx: se decide una vez por montaje para no perder lo que ya se haya tocado.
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
