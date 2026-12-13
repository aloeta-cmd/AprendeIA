# AprendeIA

Aprende Inteligencia Artificial en 5 minutos al día: lecciones cortas, práctica diaria, rachas y mini simulaciones interactivas. En español, móvil primero, instalable (PWA) y sin conexión.

Mascota: **Nodo**, una neurona con dendritas y un axón que brilla.

## Desarrollo

```bash
npm install
npm run dev      # servidor de desarrollo
npm test         # pruebas (Vitest)
npm run build    # build de producción en dist/
npm run icons    # regenera los iconos PNG de la PWA
```

## Estructura

- `src/content/course.json` — índice de unidades. `src/content/units/uN.json` — lecciones de cada unidad.
- `src/lib/` — lógica pura y probada: repaso espaciado (`srs.js`), puntuación/racha/energía (`scoring.js`), corrector (`checker.js`), simulaciones (`sims.js`), progreso (`progress.js`), logros.
- `src/exercises/` y `src/sims/` — componentes de cada tipo de ejercicio y mini simulación.
- `scripts/vite-version-plugin.js` — versión visible, `dist/version.json` y service worker con caché versionada.

## Añadir contenido

Crea `src/content/units/uN.json` con `{ id, title, lessons: [...] }` y marca la unidad como `"ready": true` en `course.json`.
Cada lección tiene `id`, `title`, `icon`, `summary` y `steps`. Tipos de paso:

| tipo | campos |
| --- | --- |
| `info` | `title`, `body` (admite `**negrita**` y `*cursiva*`), `figure` opcional |
| `mc` | `prompt`, `options`, `answer` (índice) |
| `tf` | `statement`, `answer` (booleano) |
| `order` | `prompt`, `items` (en el orden correcto) |
| `match` | `prompt`, `pairs` (`[concepto, definición]`) |
| `fill` | `prompt` con `___`, `options`, `answer`, `accept` opcional |
| `classify` | `prompt`, `categories`, `items` (`{ text, cat }`) |
| `spot` | «Detecta la alucinación»: `question`, `segments` (`{ text, wrong, why }`); opcionales `kindLabel`, `who`, `spotHint`, `groupLabel` para otros usos (p. ej. inyección de instrucciones) |
| `sim` | `sim`: `neuron`, `boundary`, `temperature`, `regression`, `knn`, `gradient`, `network`, `tokenizer`, `attention`, `topp`, `overfit`, `curves`, `pixels`, `convolution`, `diffusion`, `fairness` o `apicost` + sus parámetros (ver ejemplos en `src/content/units/`) |

Todo ejercicio lleva `explain` (el porqué). Las figuras disponibles están en `src/components/Figures.jsx`. `npm test` valida la estructura de todo el contenido y comprueba que cada simulación tenga solución.
