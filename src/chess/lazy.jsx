// Puerta de entrada al ajedrez desde el resto de la app: el tablero, las reglas y sus estilos se descargan al usarse.
import { lazy } from '../components/Async.jsx';

/** `part`: 'ChessExercise' (ejercicio), 'Diagram' (tablero ilustrativo) o 'AskEngine'. */
export const Chess = lazy(
  () => import('./ChessExercise.jsx'),
  (m, { part = 'ChessExercise' }) => m[part],
);
export const Puzzles = lazy(
  () => import('./Puzzles.jsx'),
  (m) => m.Puzzles,
);
export const Play = lazy(
  () => import('./Play.jsx'),
  (m) => m.Play,
);
