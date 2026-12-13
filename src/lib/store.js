// Almacén reactivo mínimo con persistencia en localStorage.
import { useEffect, useState } from 'preact/hooks';
import { initialState, migrate } from './progress.js';

const KEY = 'aprendeia:progress:v1';
let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return migrate(raw ? JSON.parse(raw) : null);
  } catch {
    return initialState();
  }
}

export function getState() {
  return state;
}

export function setState(next) {
  state = typeof next === 'function' ? next(state) : next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible: seguimos en memoria */
  }
  listeners.forEach((l) => l(state));
}

export function resetProgress() {
  setState(initialState());
}

export function useStore() {
  const [s, set] = useState(state);
  useEffect(() => {
    listeners.add(set);
    set(state);
    return () => listeners.delete(set);
  }, []);
  return s;
}

/** Hora actual que se refresca cada `ms` (para temporizadores de vidas). */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
