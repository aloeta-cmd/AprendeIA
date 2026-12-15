// Puerta de entrada a los gráficos de velas: se descargan la primera vez que una lección los necesita.
import { lazy } from '../components/Async.jsx';

/** `part`: 'TradingExercise' (ejercicio) o 'Figure' (gráfico ilustrativo). */
export const Trading = lazy(
  () => import('./TradingExercise.jsx'),
  (m, { part = 'TradingExercise' }) => m[part],
);
