// Enrutado por hash (funciona en GitHub Pages sin configuración y sin conexión).
import { useEffect, useState } from 'preact/hooks';

export const currentPath = () => location.hash.replace(/^#/, '') || '/';

export function navigate(path) {
  location.hash = path;
}

export function useRoute() {
  const [path, setPath] = useState(currentPath());
  useEffect(() => {
    const on = () => {
      setPath(currentPath());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}
