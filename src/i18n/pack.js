// Textos e índice del temario en el idioma activo. El español va en la carga inicial (es también la reserva);
// cualquier otro idioma se descarga solo si está elegido, antes de pintar nada.
import { getLocale } from './locale.js';

const LOADERS = { en: () => import('./en.js') };
const load = LOADERS[getLocale()];
// Si falla (sin conexión y sin guardar), la app arranca en español en vez de quedarse en blanco.
export const pack = load ? await load().catch(() => null) : null;
