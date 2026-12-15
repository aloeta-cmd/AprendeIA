# Arquitectura de AprendeIA

AprendeIA separa **motor** (código) y **contenido** (datos). El contenido son archivos JSON validados por un esquema; para añadir lecciones, unidades o idiomas **no hace falta tocar el motor**.

```
src/
├── content/                ← CONTENIDO (datos)
│   ├── catalog.json        cursos disponibles (en orden) e idiomas
│   ├── courses/<curso>/
│   │   ├── course.json     título, color, icono, prefijo de ids y orden de las unidades
│   │   ├── es/units/*.json una unidad por archivo e idioma
│   │   └── en/units/*.json traducciones (pueden ser parciales)
│   ├── schema/             esquemas JSON (catalog, course, unit)
│   ├── types.js            tipos de paso que entiende el motor
│   └── index.js            API de contenido: índice ligero + carga diferida
├── i18n/                   textos de la interfaz (es.json, en.json) y t()
├── lib/                    lógica pura y probada (sin interfaz)
│   ├── srs.js              repaso espaciado y dominio por tema
│   ├── scoring.js          XP, racha, energía, meta diaria
│   ├── checker.js          corrección de respuestas
│   ├── sims.js             cuándo está resuelta cada simulación
│   ├── reminders.js        racha en peligro, hora del aviso, .ics y Google Calendar
│   └── …                   nn.js, fit.js, vision.js, diffusion.js, fairness.js, apicost.js, compound.js, baserate.js, random.js
├── exercises/              un componente por tipo de ejercicio + Exercise.jsx (despachador)
├── sims/                   un componente por mini simulación
├── components/             piezas de interfaz (mascota, cofre, iconos, estados de carga…)
├── kits/                   figuras, simulaciones y estilos de cada curso (un fragmento por curso)
├── styles.css              estilos del inicio; lesson.css y el .css de cada pantalla o curso van con su fragmento
└── screens/                pantallas (mapa, lección, repaso, estadísticas, perfil)
scripts/
├── vite-content-plugin.js  genera el índice del catálogo (módulos virtual:course-index/<idioma>)
├── vite-brand-plugin.js    marca (brand.config.json) → index.html, manifiesto y virtual:brand
├── make-mascot.mjs         renders de Blender → public/mascota (WebP)
├── precache.js             qué archivos son del núcleo y cuáles de cada curso
└── vite-version-plugin.js  versión visible, dist/version.json y service worker
```

## Cómo se carga el contenido

1. **En compilación**, `scripts/vite-content-plugin.js` lee `catalog.json`, cada `course.json` y todas las unidades y genera un **índice ligero** (`virtual:course-index/<idioma>`): títulos, iconos e ids de los ejercicios de cada lección. En el JS inicial va solo el español, que es también la reserva; los textos y el índice en inglés se descargan si ese es el idioma elegido (`src/i18n/pack.js`). Es lo único del contenido que se carga al abrir, y basta para el mapa, el desbloqueo, las estadísticas y los logros.
2. **Cada unidad es un fragmento aparte** (`import.meta.glob`), que se descarga al abrir una de sus lecciones o un repaso que la necesita (`loadUnit`, `loadStepsOf` en `src/content/index.js`). El componente `Async` muestra los estados de carga (esqueleto tras 250 ms) y de error (con reintento y aviso de sin conexión).
3. **Cada curso trae su material** (figuras, simulaciones y estilos) en `src/kits/<curso>.js`, que llega a la vez que la unidad. El tablero (`src/chess`) y las velas (`src/trading`) son también fragmentos propios, y su puerta de entrada es `lazy.jsx`.
4. **Las pantallas que no se ven al abrir** (lección, progreso, perfil, racha, prueba de nivel…) se descargan aparte, cada una con su CSS. `lazy()` en `src/components/Async.jsx` las envuelve, y `warmUp` en `src/app.jsx` las adelanta 2,5 s después de la carga.

### Sin conexión

El service worker (`scripts/sw-template.js`) guarda en dos tandas, que reparte `scripts/precache.js` al compilar:

- **Núcleo**, al instalar: toda la app menos los cursos.
- **Cada curso entero**, la primera vez que se abre, en el idioma activo. `src/lib/offline.js` le dice cuáles se usan; la lista sobrevive a las actualizaciones, así que una versión nueva vuelve a guardar los mismos. Quien venía de la v1.6.0, que lo guardaba todo, conserva todos.

Si se publica una versión con la app abierta, los fragmentos antiguos desaparecen del servidor. Cuando uno falla por eso, `reloadIfOutdated` recarga la app una sola vez.

Si una unidad no está traducida al idioma activo, el índice usa la del idioma por defecto (`es`) y la marca con su `lang`. La interfaz lo indica y pone el atributo `lang` correcto para los lectores de pantalla.

## La mascota

`src/components/Mascot.jsx` pinta siempre una pose fija (`<Mascot pose="piensa" size={200} />`) con `srcset` de 256, 512 y 1024 px. Con `play` se anima encima:

| Propiedad     | Qué hace                                                                   |
| ------------- | -------------------------------------------------------------------------- |
| `play="once"` | Reproduce el clip de la pose (`times` veces) y pasa a `idle`               |
| `play="loop"` | Repite el clip de la pose                                                  |
| `play="idle"` | Solo respira                                                               |
| `enter`       | Entra antes con `aparece`, la primera vez por sesión y si ya está guardado |

- **Qué suena**: `src/lib/clips.js` (duraciones, plan y cola; sin navegador, con pruebas). **Cómo**: `src/lib/live.js`, que se descarga después de la carga inicial.
- Todos los clips empiezan y acaban en el fotograma 1 de `idle`: se cambia de clip cuando termina el actual (`idle` se puede cortar).
- **Formato**: WebM VP9 con alfa, o WebP si el navegador pierde la transparencia. Se decide mirando un píxel de `idle`, porque Safari dice que reproduce VP9, y se recuerda en `localStorage`.
- Los clips van en una carpeta con versión (`public/mascota/clips-…`) y en su propia caché, así que una versión nueva de la app no los vuelve a descargar.
- El CSS de `.mascot .clip` aplica a los clips el mismo recorte que llevan las poses. Si cambia el recorte de `scripts/make-mascot.mjs`, hay que cambiarlo también ahí.
- `index.html` solo **precarga** la pose del inicio (`saluda`). El service worker guarda las poses a 256 y 512 px; sin conexión, la de 1024 se sustituye por la de 512.
- Para actualizarlas: `npm run mascot -- <carpeta con poses/ y anim/>`. Si cambian los clips, sube la versión de `CLIPS_DIR`.
- El **icono de la app** está en `public/iconos` y llega ya terminado de Blender. Si cambia el dibujo, cambia también el nombre de los archivos: una app instalada solo renueva su icono si cambia la URL.

## Cursos

Ver [CURSOS.md](CURSOS.md): cómo añadir un curso, el prefijo de ids y qué es global (XP, racha, energía, repaso) y qué es de cada curso (mapa, prueba de nivel, logros).

## El motor de ajedrez

`public/motor/<versión>/` lleva Stockfish compilado a WebAssembly, en la variante de un solo hilo porque GitHub Pages no permite `SharedArrayBuffer`. La lógica está en `src/chess/engine/`:

- `load.js` lo descarga con permiso, comprueba su huella y lo guarda en la caché `aprendeia-motor`, que el service worker no borra al actualizar la app.
- `uci.js` habla con el worker y pone las búsquedas en cola, siempre con límite de nodos: mientras calcula, esta variante no atiende «stop».
- `judge.js` clasifica una jugada por la probabilidad de ganar que pierde; `explain.js` la explica solo con hechos que salen de la línea del motor o de las reglas.
- `levels.js` define los niveles del pingüino.

Para cambiar de versión: copiar los archivos, actualizar `build.js` y los enlaces de `CREDITOS.md` y `public/licencias.txt`. Las pruebas unitarias usan un worker simulado; la e2e, el motor de verdad.

## Cómo añadir una lección

1. Abre `src/content/courses/<curso>/es/units/<id>.json` y añade un objeto a `lessons`:
   ```json
   {
     "id": "u3l6",
     "title": "Título breve",
     "icon": "chart",
     "summary": ["Idea clave 1", "Idea clave 2"],
     "steps": [
       { "id": "u3l6i1", "type": "info", "title": "…", "body": "Texto con **negrita**", "figure": "line" },
       { "id": "u3l6e1", "type": "mc", "prompt": "¿…?", "options": ["A", "B", "C"], "answer": 0, "explain": "Por qué…" }
     ]
   }
   ```
2. Ejecuta `npm test`. El esquema (`unit.schema.json`) y las pruebas de contenido comprueban:
   - ids únicos con el formato `<prefijo>uNlM` / `<prefijo>uNlM(i|e)K`;
   - campos obligatorios por tipo y todo ejercicio con `explain`;
   - al menos 5 ejercicios corregibles por lección;
   - iconos y figuras existentes;
   - que cada simulación **tenga solución** con sus parámetros.

   Los editores con soporte de JSON Schema (VS Code, por ejemplo) autocompletan y validan mientras escribes gracias a la clave `"$schema"` de cada archivo.

Las lecciones se desbloquean en el orden del archivo. El progreso guardado se referencia por id: **no renombres ids publicados**.

### Tipos de paso

| tipo       | campos                                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `info`     | `title`, `body` (admite `**negrita**` y `*cursiva*`), `figure` opcional                                                        |
| `mc`       | `prompt`, `options`, `answer` (índice)                                                                                         |
| `tf`       | `statement`, `answer` (booleano)                                                                                               |
| `order`    | `prompt`, `items` (en el orden correcto; se barajan al mostrarse)                                                              |
| `match`    | `prompt`, `pairs` (`[concepto, definición]`)                                                                                   |
| `fill`     | `prompt` con `___`, `options`, `answer`, `accept` opcional                                                                     |
| `classify` | `prompt`, `categories`, `items` (`{ text, cat }`)                                                                              |
| `spot`     | `prompt`, `segments` (`{ text, wrong, why }`); opcionales `question`, `kindLabel`, `who`, `spotHint`, `groupLabel`             |
| `sim`      | `sim` (nombre de la simulación), `prompt`, `hint`, `explain` + los parámetros de esa simulación (ver ejemplos en las unidades) |

Todos llevan `id`, `type` y (salvo `info`) `explain`.

## Cómo añadir una unidad

1. Crea `src/content/courses/ia/es/units/u12.json` con `{ "$schema": "../../../../schema/unit.schema.json", "id": "u12", "title", "subtitle", "badge", "lessons": [...] }` (`badge` es el nombre del logro de la unidad).
2. Añade `{ "id": "u12", "hue": 200 }` a `units` en el `course.json` del curso (el `hue` es el tono del color de la unidad en el mapa).
3. `npm test`. El logro de la unidad y su fragmento de carga diferida se generan solos.

## Cómo añadir un idioma (o traducir una unidad)

1. **Interfaz:** copia `src/i18n/es.json` a `src/i18n/<código>.json` y tradúcelo. Una prueba exige que tenga **las mismas claves** que `es.json`. Los plurales usan `{ "one": "…", "other": "…" }` y las variables `{n}`.
2. Crea `src/i18n/<código>.js` como `en.js`, apúntalo en `LOADERS` (`src/i18n/pack.js`) y registra el idioma en `src/i18n/locale.js` (`LOCALES`, nombre visible en el selector del Perfil) y en `locales` de `catalog.json`.
3. **Contenido:** crea `src/content/courses/<curso>/<código>/units/<id>.json` para las unidades que traduzcas. Una prueba exige que cada traducción tenga **la misma estructura** que el original: mismos ids, tipos, respuestas y datos numéricos (solo cambian los textos). Las unidades sin traducir se muestran en el idioma por defecto.
4. Las figuras con texto se traducen con claves `fig.*` en `src/i18n/` (por ahora, las de la unidad 1).

## Cómo añadir una simulación

Es el único caso que requiere código:

1. **Lógica:** en `src/lib/sims.js`, añade un `case` a `simSolved(ex, state)` (cuándo está resuelta). Si hace falta, crea su módulo puro en `src/lib/` con pruebas.
2. **Interfaz:** crea `src/sims/MiSim.jsx`, que recibe `{ ex, value, onChange, locked }`. Usa `Slider`, `Meter` (región viva con retardo) y `t()` para los textos.
3. **Registro:** añádela a `SIMS` en el material de su curso (`src/kits/<curso>.js`; si el curso no tiene, créalo y apúntalo en `KITS`, en `src/kits/index.jsx`) y a la lista `sim` de `src/content/schema/unit.schema.json`. Una prueba falla si no coinciden.
4. En `tests/content.test.js`, enseña a `solveSim` a resolverla, para que las pruebas garanticen que cada uso en el contenido tiene solución.

## Diseño visual

- **Tokens** en `src/styles.css` (`:root`): color (`--bg`, `--surface`, `--ink`, `--violet`, `--amber`, `--ok`, `--bad`…), espaciado (`--space-1…7`), tipografía (`--fs-xs…2xl`), radios (`--radius-*`) y movimiento (`--ease-out`, `--ease-spring`, `--dur-*`). Usa siempre tokens en estilos nuevos.
- **Temas**: `:root[data-theme="dark"]` redefine los colores. `src/lib/theme.js` aplica la preferencia (automático, claro u oscuro), y un script en `index.html` la fija antes del primer pintado.
- Las animaciones respetan `prefers-reduced-motion`.

## Calidad y CI

- `npm run lint` y `npm run format:check`: ESLint 10 (con `no-shadow`) y Prettier.
- `npm test`: Vitest con la lógica (puntuación, repaso espaciado, corrector, simulaciones), el esquema, la paridad de traducciones, la carga diferida y la accesibilidad de los datos.
- `npm run budget`: presupuesto de tamaño en gzip (JS inicial ≤ 50 KB, CSS inicial ≤ 10 KB, carga inicial ≤ 65 KB, cada unidad ≤ 12 KB, núcleo sin conexión ≤ 250 KB, cada curso ≤ 160 KB).
- `npm run e2e`: prueba de humo en Chrome headless (la lección 1 en cada idioma, progreso guardado, sin errores de consola, carga ≤ 1,5 s, animación ≥ 45 fps, service worker activo). Necesita la app servida en `http://localhost:4391/AprendeIA/` (`npx vite preview --port 4391`).
- `npm run lhci`: Lighthouse CI (rendimiento ≥ 90, accesibilidad ≥ 95, buenas prácticas ≥ 90, LCP ≤ 2,5 s, TBT ≤ 200 ms, CLS ≤ 0,1).
- `.github/workflows/ci.yml` ejecuta todo lo anterior en cada pull request. `deploy.yml` publica en GitHub Pages al hacer push a `main`.

## Progreso guardado y migraciones

El progreso vive en `localStorage` (`aprendeia:progress:v1`) con un campo `v` (versión del esquema). `migrate()` en `src/lib/progress.js` lleva cualquier versión anterior a la actual, paso a paso, y está probada en `tests/progress.test.js` con un estado real de cada versión:

- **v1 → v2 (cursos):** el progreso existente pasa a ser del curso `ia` (sus ids no cambian), `placement` pasa a `placements.ia`, el logro `course` pasa a `course-ia` y se añaden `currentCourse` y `settings.reminder`.

## Recordatorios

Ver [PUSH.md](PUSH.md): qué funciona sin servidor (temporizador, Periodic Background Sync, calendario, aviso «racha en peligro») y cómo serían las notificaciones push reales.
