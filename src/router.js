// Enrutado por hash (funciona en GitHub Pages sin configuración y sin conexión).
import { useEffect, useState } from 'preact/hooks';

export const currentPath = () => location.hash.replace(/^#/, '') || '/';

const TITLES = { '/': 'Ruta', '/repaso': 'Repaso', '/repaso/empezar': 'Repaso', '/progreso': 'Progreso', '/perfil': 'Perfil' };
export const titleFor = (p) => TITLES[p] ?? (p.startsWith('/leccion/') ? 'Lección' : 'AprendeIA');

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
      document.title = `${titleFor(p)} · AprendeIA`;
      // Lleva el foco al contenido nuevo para que el lector de pantalla no se quede en el enlace anterior.
      document.getElementById('contenido')?.focus({ preventScroll: true });
    };
    document.title = `${titleFor(currentPath())} · AprendeIA`;
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}
