# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado [semántico](https://semver.org/lang/es/).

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

[0.8.0]: https://github.com/aloeta-cmd/AprendeIA/compare/62d4757...HEAD
