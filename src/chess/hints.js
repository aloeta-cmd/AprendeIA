// Pistas progresivas: primero la pieza, luego la casilla y al final la flecha.
export const HINTS = 3;
export const hintMarks = (level, uci) => (level && uci ? { [uci.slice(0, 2)]: 'hint', ...(level > 1 && { [uci.slice(2, 4)]: 'hintTo' }) } : {});
export const hintArrows = (level, uci) => (level >= HINTS && uci ? [[uci.slice(0, 2), uci.slice(2, 4), 'plan']] : []);
