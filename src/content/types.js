// Ejercicios con tablero de ajedrez: su interfaz se descarga aparte (src/chess).
export const CHESS_TYPES = ['dests', 'line', 'status', 'material', 'plan'];
// Ejercicios con gráfico de velas (src/trading), también aparte.
export const TRADING_TYPES = ['candle', 'level', 'calc'];
export const TRADING_SIMS = ['losses', 'leverage', 'smooth'];
// Ejercicios del curso de AWS: llegan con su material (src/kits/aws.js).
export const AWS_TYPES = ['policy', 'vpc', 'tfplan', 'cost'];
// Tipos de paso que se corrigen (cuentan para XP, repaso espaciado y dominio).
export const GRADED_TYPES = ['mc', 'tf', 'order', 'match', 'fill', 'classify', 'sim', 'spot', ...CHESS_TYPES, ...TRADING_TYPES, ...AWS_TYPES];
export const STEP_TYPES = ['info', ...GRADED_TYPES];
