/** Lecturas posibles de un número escrito a mano: «1.250» puede ser mil doscientos cincuenta o uno coma veinticinco. */
export function readNumber(text) {
  const s = String(text ?? '').replace(/[\s$%€]/g, '').replace('−', '-'); // prettier-ignore
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(s)) return [];
  const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  const whole = Number(s.replace(/[.,]/g, ''));
  if (last < 0) return [whole];
  const decimal = Number(`${s.slice(0, last).replace(/[.,]/g, '')}.${s.slice(last + 1)}`);
  const groups = /^-?\d{1,3}([.,]\d{3})+$/.test(s);
  return groups ? [whole, decimal] : [decimal];
}
