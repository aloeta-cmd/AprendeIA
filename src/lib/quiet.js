/** Ejecuta `fn` después de la carga inicial y en un momento tranquilo, para no competir con ella. */
export const whenQuiet = (fn) => {
  const go = () => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
  if (document.readyState === 'complete') go();
  else addEventListener('load', go, { once: true });
};
