// Ejercicios con tablero de ajedrez: su interfaz se descarga aparte (src/chess).
export const CHESS_TYPES = ['dests', 'line', 'status', 'material', 'plan'];
// Tipos de paso que se corrigen (cuentan para XP, repaso espaciado y dominio).
export const GRADED_TYPES = ['mc', 'tf', 'order', 'match', 'fill', 'classify', 'sim', 'spot', ...CHESS_TYPES];
export const STEP_TYPES = ['info', ...GRADED_TYPES];
