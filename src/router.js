// Enrutado por hash (funciona en GitHub Pages sin configuración y sin conexión).
import { useEffect, useState } from 'preact/hooks';
import { BRAND, t } from './i18n/index.js';

export const currentPath = () => location.hash.replace(/^#/, '') || '/';

const TITLES = {
  '/': 'path',
  '/repaso': 'review',
  '/repaso/empezar': 'review',
  '/progreso': 'progress',
  '/perfil': 'profile',
  '/cursos': 'courses',
  '/racha': 'streak',
  '/puzzles': 'puzzles',
  '/jugar': 'play',
  '/acerca': 'about',
};
export const titleFor = (p) => (TITLES[p] ? t(`titles.${TITLES[p]}`) : p.startsWith('/leccion/') ? t('titles.lesson') : BRAND.name);

export function navigate(path) {
  location.hash = path;
}

export function useRoute() {
  const [path, setPath] = useState(currentPath());
  useEffect(() => {
    const on = () => {
      const p = currentPath();
      setPath(p);
      window.scrollTo(0, 0);
      document.title = `${titleFor(p)} · ${BRAND.name}`;
      // Lleva el foco al contenido nuevo para que el lector de pantalla no se quede en el enlace anterior.
      document.getElementById('contenido')?.focus({ preventScroll: true });
    };
    document.title = `${titleFor(currentPath())} · ${BRAND.name}`;
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}
