// Evaluador mínimo de políticas IAM: lo justo para los ejercicios del curso (una cuenta, políticas de identidad).
// Reglas de AWS: se parte de «denegado», hace falta un Allow que encaje y un Deny explícito gana siempre.

/** ¿Encaja `text` con un patrón de IAM? «*» es cualquier cadena y «?» un solo carácter. */
export function matches(pattern, text, ignoreCase = false) {
  const re = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replaceAll('*', '.*')
    .replaceAll('?', '.');
  return new RegExp(`^${re}$`, ignoreCase ? 'is' : 's').test(text);
}
const list = (x) => (Array.isArray(x) ? x : [x]);

const OPS = {
  StringEquals: (want, got) => list(want).includes(got),
  StringLike: (want, got) => got !== undefined && list(want).some((w) => matches(w, got)),
  Bool: (want, got) => got !== undefined && String(want) === String(got),
};
/** Todas las claves de la condición tienen que cumplirse. */
export const conditionMet = (condition, context = {}) =>
  Object.entries(condition ?? {}).every(([op, keys]) => {
    if (!OPS[op]) throw new Error(`operador de condición no implementado: ${op}`);
    return Object.entries(keys).every(([key, want]) => OPS[op](want, context[key]));
  });

const applies = (st, req) =>
  list(st.Action).some((a) => matches(a, req.action, true)) &&
  list(st.Resource).some((r) => matches(r, req.resource)) &&
  conditionMet(st.Condition, req.context);

/** @returns {'allow' | 'deny' | 'implicit'} permitido, denegado por un Deny, o denegado porque nada lo permite */
export function evaluate(policy, req) {
  const hits = list(policy.Statement).filter((st) => applies(st, req));
  if (hits.some((st) => st.Effect === 'Deny')) return 'deny';
  return hits.some((st) => st.Effect === 'Allow') ? 'allow' : 'implicit';
}

/** Política que resulta de lo elegido en el ejercicio: { actions: [índices], resource, condition }. */
export function buildPolicy(ex, { actions = [], resource = null, condition = null } = {}) {
  const st = {
    Effect: 'Allow',
    Action: [...actions].sort((a, b) => a - b).map((i) => ex.actions[i]),
    Resource: resource === null ? [] : ex.resources[resource],
  };
  const cond = ex.conditions?.[condition]?.json;
  if (cond) st.Condition = cond;
  return { Version: '2012-10-17', Statement: [st] };
}

/** Qué pasa con cada petición de prueba y si es lo que pedía el enunciado. */
export const tryRequests = (ex, choice) =>
  ex.requests.map((r) => {
    const allowed = evaluate(buildPolicy(ex, choice), r) === 'allow';
    return { ...r, allowed, pass: allowed === r.allow };
  });
