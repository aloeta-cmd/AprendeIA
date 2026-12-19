# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado [semántico](https://semver.org/lang/es/).

## [1.8.0] — 2026-12-19 · Mundo polar

### Cambiado

- **Diseño nuevo, con dos temas**: Día, «Témpanos al atardecer», y Noche, «Expedición bajo la aurora». En Perfil se elige Automático (sigue el modo claro u oscuro del dispositivo; es lo predeterminado), Día o Noche.
- **Ruta**: cada lección es un témpano que flota (de noche, una cornisa de nieve) sobre un paisaje por capas. El pingüino está de pie en la lección de hoy, habla desde su bocadillo y salta al témpano siguiente cuando avanzas. La lección de hoy siempre queda a la vista, nunca detrás de la barra.
- Cada curso tiene su color de acento (AWS ámbar, IA violeta, trading turquesa, finanzas esmeralda, pensamiento magenta, ajedrez índigo), con contraste AA comprobado en los dos temas.
- Racha, energía y meta diaria son objetos con su etiqueta: un farol, un pez y un anillo.
- Formas blandas en toda la app, botones con volumen que se hunden, hoja de corrección con borde ondulado y una celebración con rebotes y copos.
- Titulares en Grandstander (Día) y Lilita One (Noche), más ligeras que la tipografía anterior.
- El aviso legal de cada curso pasa al pie de la ruta.

### Rendimiento y accesibilidad

- JavaScript inicial: de 35,0 a 33,6 KB. La bienvenida, el repaso, los cursos y los recordatorios se descargan aparte.
- El paisaje y las animaciones continuas llegan después de la carga. Con «reducir movimiento», ahorro de datos o un equipo modesto, el paisaje queda quieto.
- Detrás del paisaje, la ruta sigue siendo una lista ordenada de botones, con foco visible y contraste AA en ambos temas (cubierto por pruebas).

## [1.7.0] — 2026-12-15 · AWS en la nube

### Añadido

- Curso **AWS en la nube**: 8 unidades, 35 lecciones y 200 ejercicios. Fundamentos, identidad, redes, cómputo y datos, contenedores (ECR, ECS y EKS), infraestructura como código, IA con Bedrock y costos.
- Ejercicios nuevos: armar una política IAM y ver qué permite, colocar piezas en una red, leer un plan de Terraform y calcular lo que cuesta un servicio.
- Calculadora de la factura: qué pasa si olvidas un clúster de EKS un mes, o si lo destruyes al terminar.
- Fragmentos de código en las lecciones, y `código` dentro del texto.
- Precios de us-east-2 con su fecha, a la vista en el curso. Fuentes en `docs/fuentes-aws.md`.

### Arreglado

- El pingüino animado daba un error en la consola si se salía de la pantalla justo cuando iba a aparecer.

## [1.6.1] — 2026-12-15 · Más ligera

### Cambiado

- La app pide menos de la mitad al abrirse: el JavaScript inicial pasa de 69,5 a 33,3 KB y los estilos, de 14,8 a 5,9 KB. Las lecciones, las demás pantallas y el material de cada curso se descargan aparte. Nada cambia a la vista.
- Sin conexión: al instalar se guarda solo el núcleo (105 KB en vez de 385, sin contar imágenes) y cada curso, entero, la primera vez que se abre. Quien ya usaba la app conserva todos los cursos.

### Arreglado

- Si se publica una versión nueva con la app abierta y falta un archivo de la anterior, la app se recarga sola en lugar de mostrar un error.

## [1.6.0] — 2026-12-15 · Trading y gráficos

### Añadido

- Curso **Trading y gráficos**: 6 unidades, 30 lecciones y 178 ejercicios. Fundamentos, lectura de gráficos, indicadores, patrones, gestión del riesgo y uso de TradingView, siempre en simulado.
- Gráficos de velas propios, sin librerías y con datos simulados: tocar una vela, marcar un soporte o un stop, leer el RSI, el MACD y las bandas de Bollinger.
- Ejercicios de cálculo (tamaño de posición, ratio, medias…) y tres laboratorios: rachas de pérdidas, apalancamiento y suavizado de una media.
- Aviso permanente en el curso: no es asesoría financiera, la mayoría de los traders minoristas pierde dinero y conviene practicar en simulado.

## [1.5.1] — 2026-12-15 · Icono nuevo

### Cambiado

- Icono nuevo: el pingüino con gafas, leyendo. En la pantalla de inicio, en las notificaciones y en la pestaña del navegador. Pesa la mitad que el anterior.

## [1.5.0] — 2026-12-15 · Pingüino vivo

### Añadido

- El pingüino **está vivo**: entra saltando y respira en el inicio, se anima o celebra al acertar, se preocupa contigo al fallar, piensa en las pistas, abraza la llama, duerme con la racha en pausa y se entristece si se corta. Después de cada reacción vuelve a reposo sin saltos.
- WebM con transparencia donde funciona de verdad y WebP animado en Safari.
- Se pausa fuera de pantalla y con la pestaña oculta. Con «reducir movimiento» o ahorro de datos, poses fijas y ninguna descarga.

### Cambiado

- Tras la carga inicial solo se adelantan dos clips (199 KB en WebM); el resto, al hacer falta. Quedan guardados para usarse sin conexión.

### Corregido

- En la pantalla de racha en pausa, las «Zzz» ya no tapan el texto del globo.
- La semana y el calendario marcan también los días en que solo hubo un repaso sin aciertos: contaban para la racha pero salían vacíos.
- Esos días y la gráfica de XP ya no repiten ni saltan un día cuando cambia la hora.

## [1.4.0] — 2026-12-15 · Entrena con el motor

### Añadido

- **Juega contra el pingüino** (`#/jugar`): seis niveles, color a elegir, partida guardada al vuelo, deshacer y, al terminar, resumen con tus errores clave.
- **«¿Fue buena mi jugada?»** en ejercicios, puzzles y partidas: de excelente a error grave, con la mejor alternativa en el tablero y una explicación basada solo en el motor y las reglas.
- **Pistas por pasos**: primero la pieza, luego la casilla y al final la flecha.
- **Barra de evaluación** opcional en las partidas.
- Stockfish 19 (WebAssembly, un hilo, 1,9 MB): se descarga solo con permiso, la primera vez que se usa, y después funciona sin conexión.
- **Acerca de y licencias**, desde Perfil → Ajustes.
- `scripts/verify-chess.mjs`: comprueba con Stockfish nativo todos los puzzles y posiciones. Resultado en `docs/verificacion-ajedrez.md`.

### Cambiado

- El proyecto pasa a licencia **GPL-3.0-or-later**.

## [1.3.1] — 2026-12-15

### Corregido

- Ajedrez: si el primer ejercicio abierto era «Encuentra la jugada», el tablero se reiniciaba al corregir y, si la jugada era mala, la pantalla quedaba bloqueada.

## [1.3.0] — 2026-12-15 · Curso de ajedrez

### Añadido

- **Curso nuevo: Ajedrez**, 6 unidades y 28 lecciones, de las reglas a los finales esenciales.
- **Tablero propio**: arrastrar, tocar-tocar o teclado; flechas, casillas destacadas, coordenadas, giro, animación y sonido opcional. Piezas dibujadas para la app.
- **Cinco ejercicios nuevos**: mueve la pieza, encuentra la jugada (el rival responde solo), ¿jaque, mate o ahogado?, cuenta el material y elige el plan.
- **Puzzles por tema**: unos 1.850 de partidas reales (Lichess, CC0) en 13 temas, en series de 8 que se ajustan a tu nivel. No gastan energía. Los que fallas o resuelves con pista vuelven en el repaso.
- El tablero y los puzzles se descargan solo al usarlos y funcionan sin conexión.
- Créditos y licencias en `CREDITOS.md`.

### Corregido

- En la primera visita la app podía recargarse sola a media bienvenida, al terminar de prepararse el modo sin conexión.
- El modo sin conexión ya no depende de las cabeceras `Vary` del servidor.

## [1.2.0] — 2026-12-14 · Pingüino explorador

### Añadido

- **Mascota nueva**: el pingüino explorador, un personaje 3D propio hecho en Blender, con 8 poses según el momento: saluda en el inicio, celebra los aciertos, se preocupa contigo si fallas, piensa las pistas, abraza la llama, duerme con la racha en pausa y se pone triste si se corta. Saludo y celebración **animados** (se descargan solo al usarse y respetan «reducir movimiento» y el ahorro de datos).
- **Pantalla de racha** (`#/racha`), al tocar la llama o al terminar la primera lección del día, con los últimos 7 días y cuatro estados: activa, en pausa, perdida y nueva.
- **Cofre** al final de cada unidad, que se abre al completar sus lecciones.
- `npm run mascot -- <carpeta>`: genera desde los renders las imágenes (256, 512 y 1024 px en WebP), las animaciones y los iconos.
- Presupuesto de tamaño para las imágenes.

### Cambiado

- **Rediseño completo «Escarcha»**: hielo, azul cielo, aguamarina y lima, con volumen suave en botones, nodos y tarjetas, y tema oscuro propio. Titulares en Fredoka.
- **Inicio más simple**: el pingüino dice lo más importante en un solo globo, la unidad actual va en grande y las anteriores se pliegan.
- **Corrección** en una hoja teñida fija abajo: «Continuar» queda siempre a la vista, el pingüino se asoma sin tapar las opciones y en horizontal la hoja va al lado. Lo comprueba la prueba e2e en cuatro tamaños.
- El confeti cae solo en la zona de la mascota y se desvanece antes del título.
- Cada paso de la lección empieza arriba aunque el anterior se quedara desplazado.
- Icono de la app y favicon con el pingüino.

### Eliminado

- Nodo, la mascota anterior, y su icono.

## [1.1.0] — 2026-12-14 · Varios cursos y recordatorios

### Añadido

- **Cursos**: un nivel nuevo por encima de las unidades. Selector de curso (desde el camino y en la bienvenida), progreso, prueba de nivel y logros **por curso**; XP, racha, energía, meta diaria y repaso **globales**.
- **Dos cursos nuevos y más cortos** (2 unidades y 4 lecciones cada uno; 27 y 28 ejercicios):
  - **Finanzas personales**: presupuesto y 50/30/20, fondo de emergencia, deudas (avalancha y bola de nieve), interés compuesto y regla del 72, inflación, riesgo y diversificación. Simulación nueva **«Interés compuesto»** (aportes, años, meta y barras de aportado frente a intereses).
  - **Pensamiento crítico**: premisas y conclusión, validez y solidez, falacias frecuentes (con un ejercicio de detectarlas), correlación y causalidad, sesgos de selección, supervivencia y confirmación, y tasa base. Simulación nueva **«Tasa base»** (1000 personas, prevalencia y falsos positivos).
- **Recordatorio diario** configurable (hora) con notificaciones mientras la app está abierta o en segundo plano, **Periodic Background Sync** con la app instalada en Chrome/Edge para Android, y botones para **añadirlo al calendario** (archivo .ics diario y enlace a Google Calendar).
- Aviso **«racha en peligro»** en el camino si practicaste ayer y hoy todavía no, con las horas que quedan.
- **Marca configurable** en `brand.config.json`: nombre, logotipo, mascota, colores del manifiesto y ruta de publicación. El manifiesto PWA se genera en el build.
- Iconos nuevos: moneda, cartera, balanza, lupa, campana, calendario y escudo.
- Documentación: [cómo añadir un curso](docs/CURSOS.md) y [cómo serían las notificaciones push reales](docs/PUSH.md).

### Cambiado

- El contenido pasa a `src/content/courses/<curso>/…` con un `catalog.json`. Los nombres de los logros de unidad viven en el contenido (`badge`).
- **Progreso v2** con migración probada: lo guardado en v1 pasa al curso «Inteligencia Artificial» sin perder XP, racha, lecciones, repasos, logros ni nivel.

## [0.9.0] — 2026-12-13 · Premium

### Añadido

- **Bienvenida de la primera vez**: presentación de Nodo, meta diaria (con tiempo estimado) y elección entre empezar desde cero o hacer una **prueba de nivel** adaptativa (tramos de 2 unidades, 3 preguntas cada uno). Al superarla, el alumno empieza en la unidad que le corresponde y las anteriores quedan abiertas, sin regalar XP ni logros.
- **Tema claro, oscuro o automático** con selector en Perfil, aplicado antes del primer pintado (sin destellos) y con la barra del navegador a juego.
- **Sistema de diseño**: tokens de espaciado, tipografía, radios y movimiento (curvas y duraciones) junto a los de color.
- **Insignias ilustradas** para cada logro (medallón con el color de su categoría o unidad, brillo y cinta; silueta con candado si está bloqueado).
- **Celebraciones**: pantalla especial de unidad completada (insignia grande, más confeti y fanfarria propia) y aviso de subida de nivel.
- **Sonido más cuidado**: timbre de campanita con armónicos y un bus maestro con filtro y compresor.
- **Lint y formato**: ESLint 10 (incluida la regla `no-shadow`, que detecta variables que tapan funciones como `t`) y Prettier, ambos en CI.
- La prueba de humo recorre la bienvenida y la prueba de nivel.

### Cambiado

- El aviso «Nueva versión disponible» ya no interrumpe las lecciones: aparece al volver a la ruta, como aviso inferior con opción «Más tarde».
- Los usuarios con progreso anterior no ven la bienvenida.

## [0.8.0] — 2026-12-13 · Escalable

### Añadido

- **Contenido validado por esquema**: `src/content/schema/unit.schema.json` y `course.schema.json` (JSON Schema 2020-12, un subesquema por tipo de paso). Las pruebas validan todas las unidades de todos los idiomas con Ajv, y los editores autocompletan gracias a `"$schema"`.
- **Carga diferida por unidad**: el JS inicial solo lleva un índice ligero del temario (generado en compilación por `scripts/vite-content-plugin.js`). Cada unidad es un fragmento que se descarga al abrir una de sus lecciones, con estados de carga (esqueleto) y de error (reintento, aviso sin conexión) cuidados.
- **Preparada para varios idiomas**: todos los textos de la interfaz pasan por `t()` (`src/i18n/es.json`, `en.json`), con plurales y formato de números, porcentajes y comillas según el idioma. Selector de idioma en el Perfil.
- **Inglés (beta)**: interfaz completa y unidad 1 traducida (lecciones, figuras y simulaciones). Las demás unidades se muestran en español, marcadas e indicadas con `lang`.
- **CI en cada pull request** (`.github/workflows/ci.yml`): pruebas, compilación, presupuesto de tamaño, prueba de humo en Chrome headless y Lighthouse CI con umbrales.
- **Presupuestos de rendimiento medidos**: tamaño en gzip (`npm run budget`), tiempo de carga y FPS durante las animaciones (`npm run e2e`), y LCP, TBT y CLS (`npm run lhci`).
- Pruebas de paridad: misma estructura en cada traducción, mismas claves de interfaz en todos los idiomas, y esquema sincronizado con las simulaciones del motor.
- `docs/ARQUITECTURA.md`: cómo añadir una lección, una unidad, un idioma o una simulación sin tocar el motor.

### Cambiado

- El contenido pasa de `src/content/units/` a `src/content/<idioma>/units/`. El título y el subtítulo de cada unidad viven ahora en su propio archivo.
- `rng` se separa en `src/lib/random.js`: la lógica pura ya no depende de la interfaz.

### Corregido

- Las barras de probabilidad de «temperatura» y «top-p» se mostraban siempre llenas (ancho CSS no válido).
- Los ejercicios de inyección de instrucciones de la unidad 10 no tenían enunciado (lo detectó el nuevo esquema).

## [0.7.0] — 2026-12-13

### Cambiado

- Repaso técnico y de redacción de las 11 unidades (español neutro, explicaciones más precisas).
- Accesibilidad: contraste, foco gestionado en cada pantalla y tras cada respuesta, roles ARIA revisados, objetivos táctiles de 24 px o más, atajos de teclado solo dentro de la lección, regiones vivas con retardo para los deslizadores.

## [0.6.0] — 2026-12-13

### Añadido

- Unidad 9 (IA generativa de imágenes y difusión), unidad 10 (ética, sesgos y seguridad) y unidad 11 (IA en la práctica: llamadas a APIs, tokens y costo, buenas prácticas y evaluación). Curso completo.
- Simulaciones: difusión (ruido y eliminación de ruido), equidad entre grupos con umbrales y calculadora de costo de una API.

## [0.5.0] — 2026-12-13

### Añadido

- Unidad 5 (entrenamiento: pérdida, sobreajuste, regularización y curvas de aprendizaje) y unidad 6 (visión por computadora).
- Simulaciones: sobreajuste polinómico, curvas de aprendizaje, píxeles y convolución con filtros.

## [0.4.0] — 2026-12-13

### Añadido

- Unidades 7 (NLP, embeddings y transformers) y 8 (LLMs: tokens, contexto, prompting, temperatura, alucinaciones, RAG y agentes).
- Pantalla de estadísticas, sonidos propios y animaciones de Nodo.

## [0.3.0] — 2026-12-13

### Añadido

- Unidad 4 (redes neuronales) con una red que entrena en vivo y una retropropagación visual.

## [0.2.0] — 2026-12-13

### Añadido

- Unidades 2 y 3 (datos, regresión y clasificación) con las simulaciones de recta de regresión y k-vecinos.

## [0.1.0] — 2026-12-13

### Añadido

- Primera versión jugable: ruta de aprendizaje con nodos desbloqueables, motor de ejercicios (opción múltiple, verdadero/falso, ordenar, emparejar, completar, clasificar, simulaciones), unidad 1, XP, racha, energía, logros, repaso espaciado y PWA sin conexión.

[0.9.0]: https://github.com/aloeta-cmd/AprendeIA/compare/c70a683...HEAD
[0.8.0]: https://github.com/aloeta-cmd/AprendeIA/compare/62d4757...c70a683
