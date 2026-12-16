# Cómo añadir un curso

Un **curso** es un conjunto de unidades sobre un tema («Inteligencia Artificial», «Finanzas personales», «Pensamiento crítico»…). La XP, la racha, la energía, la meta diaria y el repaso espaciado son **globales**. El progreso del mapa, la prueba de nivel y los logros de unidad y de curso son **de cada curso**.

No hace falta tocar código: un curso son archivos JSON validados por esquema.

## 1. Crea la carpeta del curso

```
src/content/courses/<id>/
├── course.json
└── es/units/
    ├── <prefijo>u1.json
    └── <prefijo>u2.json
```

`course.json`:

```json
{
  "$schema": "../../schema/course.schema.json",
  "id": "cocina",
  "idPrefix": "coc",
  "hue": 12,
  "icon": "flask",
  "title": { "es": "Ciencia en la cocina", "en": "Kitchen science" },
  "tagline": { "es": "Por qué el pan sube y el huevo cuaja", "en": "Why bread rises and eggs set" },
  "units": [
    { "id": "cocu1", "hue": 12 },
    { "id": "cocu2", "hue": 40 }
  ]
}
```

- **`id`**: identificador estable del curso. Va en el progreso guardado: no lo cambies después de publicarlo.
- **`idPrefix`**: prefijo de **todos** los ids de unidades, lecciones y pasos del curso (`cocu1`, `cocu1l2`, `cocu1l2e3`). Tiene que ser único: los ids de todos los cursos conviven en el mismo progreso. Solo el curso de IA, que es el original, no tiene prefijo.
- **`hue`**: tono (0–360) del color del curso; cada unidad tiene el suyo para el mapa.
- **`icon`**: un nombre de `src/components/Icon.jsx` (`ICON_NAMES`).
- **`title`** y **`tagline`**: un texto, o un texto por idioma. Si falta un idioma, se usa el español.

## 2. Escribe las unidades

Cada unidad sigue `src/content/schema/unit.schema.json`, como las del curso de IA:

```json
{
  "$schema": "../../../../schema/unit.schema.json",
  "id": "cocu1",
  "title": "La química del horno",
  "subtitle": "Calor, azúcares y proteínas",
  "badge": "Maestro panadero",
  "lessons": [ … ]
}
```

- **`badge`** es el nombre del logro que se gana al terminar la unidad.
- Los tipos de paso y sus campos están en [ARQUITECTURA.md](ARQUITECTURA.md#tipos-de-paso). Cada lección necesita un resumen y **al menos 5 ejercicios corregibles**, y todo ejercicio lleva `explain` (el porqué).
- Puedes usar cualquier simulación existente o crear una nueva (ver «Cómo añadir una simulación» en ARQUITECTURA.md). Las de los cursos cortos son `compound` (interés compuesto) y `baserate` (tasa base).

## 3. Regístralo en el catálogo

Añade el id a `courses` en `src/content/catalog.json`, en el orden en que quieras que aparezca:

```json
{ "courses": ["ia", "finanzas", "pensamiento", "cocina"] }
```

## 4. Comprueba

```sh
npm test
```

Las pruebas validan, entre otras cosas, que:

- el curso y sus unidades cumplen su esquema y cada unidad listada existe en español;
- los ids empiezan por el prefijo del curso y no chocan con los de otros cursos;
- las lecciones tienen resumen, al menos 5 ejercicios y explicaciones;
- cada simulación **tiene solución** con sus controles y no empieza resuelta;
- las traducciones (si las hay) tienen la misma estructura que el original.

Con eso, el curso aparece en el selector (pestaña «Camino» → «Cambiar»), en la bienvenida, con su logro por unidad y su logro «Maestría: <curso>».

## Cursos con tablero de ajedrez

Cualquier `info`, `mc` o `tf` puede llevar un tablero: `"board": { "fen": "…", "marks": ["e4"], "arrows": [["e2", "e4"]] }`. Además hay cinco ejercicios con tablero:

- **`dests`** — marcar las casillas a las que puede ir `piece` (`answer`: casillas).
- **`line`** — encontrar la jugada, de 1 a 3 (`line`: jugadas UCI con las respuestas del rival intercaladas). `accept` añade otras últimas jugadas igual de buenas; los mates se aceptan siempre. `goal` dice cómo lo comprueban las pruebas: `mate`, `gain` (material), `kpk` (rey y peón, resuelto por completo), `table` (contrastado a mano con las tablas de finales de Lichess) o `idea` (solo se comprueba que sea legal; la unicidad la da el enunciado).
- **`status`** — jaque, mate, ahogado o nada.
- **`material`** — puntos de las blancas menos los de las negras.
- **`plan`** — como `mc`, con las flechas de cada opción en `arrows`.

`tests/chess.test.js` comprueba cada posición y cada respuesta con el motor de reglas. Los puzzles sueltos viven en `courses/ajedrez/puzzles/` y se regeneran con `scripts/extract-puzzles.mjs`; esa extracción no quita los que ya usan las lecciones, pero las pruebas avisan si alguno se repite.

### Verificación con Stockfish

Al añadir puzzles o posiciones, con [Stockfish](https://stockfishchess.org) instalado:

```bash
node scripts/verify-chess.mjs analizar cache.jsonl 4   # reanudable; solo analiza lo nuevo
node scripts/verify-chess.mjs informe cache.jsonl      # añade --retirar para quitar los puzzles dudosos
```

## Cursos con gráficos de velas

`info`, `mc`, `tf` y `calc` pueden llevar un gráfico en `chart`. Los datos son siempre sintéticos: `path` (puntos por los que pasa el precio) y `seed` dan siempre las mismas velas, y en cada giro la mecha toca el precio exacto. También admite `candles` a mano, medias (`ma`), Bollinger (`bb`), paneles de RSI y MACD (`panes`), volumen, niveles, líneas de tendencia y etiquetas. Ver `src/trading/market.js`.

- **`candle`** — tocar una vela. `find` es una definición de `src/trading/patterns.js`; las pruebas exigen que `answer` sea exactamente lo que encuentra.
- **`level`** — poner una línea de precio dentro de `zone`. Con `trade` muestra el riesgo y el ratio.
- **`calc`** — escribir un número. `formula` y `args` lo recalculan en las pruebas (`CALC` en `src/trading/indicators.js`).
- Simulaciones **`losses`**, **`leverage`** y **`smooth`**.

Un curso puede llevar `notice` en su `course.json`: un aviso que se ve siempre en su camino. Las fuentes de las cifras del curso de trading están en [fuentes-trading.md](fuentes-trading.md).

### Ejercicios de AWS

Viven en `src/aws` y llegan con el curso (`PARTS` en `src/kits/aws.js`). Las pruebas (`tests/aws.test.js`) recalculan cada respuesta:

- **`policy`** — armar una política IAM. `requests` son peticiones de prueba con lo que debería pasar; `answer` tiene que ser la única combinación que las cumple todas según `src/aws/iam.js`.
- **`vpc`** — colocar piezas en una red. Las zonas válidas de cada una están en `src/aws/vpc.js`.
- **`tfplan`** — leer un plan de Terraform: `count` (cuántos se crean, cambian y destruyen) o `destroyed` (cuáles dejan de existir).
- **`cost`** — como `calc`, con los precios de `src/aws/prices.js`.
- **`awscost`** (simulación) — calculadora de la factura con objetivo de gasto y mínimos.

`info`, `mc`, `tf` y `fill` pueden llevar un fragmento en `code: { title, text }`. Las fuentes y la fecha de los precios están en [fuentes-aws.md](fuentes-aws.md). `AWS=todo node e2e/smoke.mjs` juega las 35 lecciones.

`TRADING=todo node e2e/smoke.mjs` juega las 30 lecciones; con `CAPTURAS=<carpeta>` guarda una imagen de cada paso.

## Rigor del contenido

Antes de publicar, revisa:

- **Corrección**: cada afirmación es verificable; los números de los ejemplos y las simulaciones están calculados (mejor con una prueba, como `tests/newsims.test.js`).
- **Una sola respuesta correcta**: las demás opciones son plausibles pero claramente incorrectas; evita los ejercicios de ordenar con orden discutible.
- **El porqué**: `explain` dice por qué la correcta lo es y, si hace falta, por qué falla la trampa más tentadora.
- **Temas sensibles** (salud, dinero, derecho): aclara que es contenido educativo y no asesoría personalizada.

## Marca

El nombre, la mascota, los colores del manifiesto y la ruta de publicación están en `brand.config.json`, en la raíz. Los textos de la interfaz usan `{brand}` y `{mascot}`, así que cambiar la marca no exige tocar las traducciones.
