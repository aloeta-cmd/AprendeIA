# AprendeIA

App web **interactiva para aprender temas de Inteligencia Artificial** con mecánicas de aprendizaje gamificado al estilo de las apps de idiomas: lecciones cortas, práctica diaria, rachas y progreso visible. En español.

## Originalidad (obligatorio)
- Mecánicas de gamificación son libres, pero **no copiar a Duolingo**: nada de su nombre, búho/mascota, colores verde característico como identidad, sonidos, ilustraciones, tipografía, textos o pantallas reconocibles. Marca, mascota y estilo visual propios.

## Producto
- **Ruta de aprendizaje** por unidades y niveles (mapa con nodos que se desbloquean), de básico a avanzado. Temario sugerido: qué es la IA y su historia; datos y aprendizaje automático; regresión y clasificación; redes neuronales (perceptrón, capas, activaciones, retropropagación); entrenamiento (pérdida, gradiente, sobreajuste); visión por computadora; NLP, embeddings y transformers/atención; LLMs (tokens, contexto, prompting, temperatura, alucinaciones, RAG, agentes y herramientas); IA generativa de imágenes (difusión); ética, sesgos y seguridad; uso práctico de APIs.
- **Tipos de ejercicio**: opción múltiple, verdadero/falso, ordenar pasos, emparejar conceptos, completar el hueco, clasificar ejemplos, y **mini simulaciones interactivas** (ajustar pesos de una neurona, mover la frontera de un clasificador, ver la atención entre palabras, cambiar la temperatura y ver el efecto, tokenizar una frase).
- Explicaciones breves con ilustraciones/diagramas antes y después de cada ejercicio; retroalimentación inmediata con el porqué.
- **Gamificación**: XP, racha diaria, vidas/energía, logros, nivel de dominio por tema, repaso espaciado de errores, meta diaria y celebraciones con animación.
- Progreso guardado localmente (localStorage/IndexedDB); sin backend ni cuentas al inicio.
- **Móvil primero**, instalable (PWA), funciona sin conexión, accesible (contraste, teclado, lectores de pantalla), animaciones suaves.
- Contenido en archivos de datos (JSON/MD) fácil de ampliar; contenido técnicamente correcto y revisado.

## Técnica
- Vite + framework ligero (por ejemplo Svelte, Preact o React) a elección, con buenas prácticas y pruebas para la lógica (puntuación, repaso espaciado).

## Despliegue y versiones (cuando haya algo usable)
- Lo publica la sesión "Principal" (repo público aloeta-cmd/AprendeIA + GitHub Pages). Esta sesión no crea repos ni hace push.
- Preparar: Vite `base: '/AprendeIA/'`; `.github/workflows/deploy.yml` (push a main → checkout con fetch-depth 0, npm ci, test, build, upload-pages-artifact, deploy-pages); `.github/dependabot.yml` (npm + github-actions, semanal, agrupado); versión visible discreta (`git describe --tags --always` · commit · fecha UTC) y `dist/version.json`; PWA con caché versionada y aviso "Nueva versión disponible".

## Reglas
- Nada de secretos. No esquivar bloqueos de permisos. Commit al terminar cada parte.
- El usuario habla español.

## Coordinación
La sesión "Principal" (en ~/Documents) coordina. Primero mandar a "Principal" la propuesta de nombre, mascota, estilo y temario; al terminar cada bloque, un resumen corto y avisar cuando `npm run build` pase para desplegar.
