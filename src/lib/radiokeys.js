// Navegación con flechas dentro de los grupos de opciones (role="radiogroup"), como en los
// botones de radio nativos: las flechas mueven el foco a la opción siguiente/anterior y la seleccionan.
const NEXT = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function radioKeyTarget(target, key) {
  if (!(key in NEXT) || target?.getAttribute?.('role') !== 'radio') return null;
  const group = target.closest('[role="radiogroup"]');
  if (!group) return null;
  const radios = [...group.querySelectorAll('[role="radio"]')].filter((r) => !r.disabled && r.closest('[role="radiogroup"]') === group);
  const i = radios.indexOf(target);
  if (i < 0 || radios.length < 2) return null;
  return radios[(i + NEXT[key] + radios.length) % radios.length];
}

export function installRadioKeys(doc = document) {
  doc.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const next = radioKeyTarget(e.target, e.key);
    if (!next) return;
    e.preventDefault();
    next.focus();
    next.click();
  });
}
