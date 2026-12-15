// Conjuntos de puzzles del curso de ajedrez: qué etiquetas de Lichess entran en cada uno.
// `any`: basta con una; `not`: ninguna de estas. `gain`: material neto mínimo ganado al final (en peones).
const TACTICS = ['fork', 'pin', 'skewer', 'discoveredAttack', 'discoveredCheck', 'doubleCheck', 'deflection', 'attraction', 'hangingPiece', 'trappedPiece'];
const only = (...any) => ({ any, not: ['mate', ...TACTICS.filter((x) => !any.includes(x))], gain: 2 });

export const PUZZLE_SETS = {
  mate1: { any: ['mateIn1'], not: ['backRankMate'], mate: 1 },
  mate2: { any: ['mateIn2'], not: ['backRankMate'], mate: 2 },
  pasillo: { any: ['backRankMate'], not: ['mateIn3', 'mateIn4', 'mateIn5'], mate: 2 },
  colgada: only('hangingPiece'),
  horquilla: only('fork'),
  clavada: only('pin'),
  pincho: only('skewer'),
  descubierto: only('discoveredAttack', 'discoveredCheck', 'doubleCheck'),
  desviacion: only('deflection', 'attraction'),
  apertura: { any: ['opening'], not: ['mate'], gain: 2 },
  atrapada: only('trappedPiece'),
  peones: { any: ['pawnEndgame'], not: ['mate'] },
  torres: { any: ['rookEndgame'], not: ['mate'] },
};

/** Franjas de dificultad (puntuación de Lichess) y cuántos puzzles se toman de cada una. */
export const BANDS = [
  [600, 930],
  [930, 1270],
  [1270, 1601],
];
export const PER_BAND = 50;
