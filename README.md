# AprendeIA

Aprende Inteligencia Artificial en 5 minutos al día: lecciones cortas, práctica diaria, rachas y mini simulaciones interactivas. En español, móvil primero, instalable (PWA) y sin conexión.

Mascota: el **pingüino explorador**, modelado en 3D en Blender (renders propios en `public/mascota`).

En español, con la interfaz y la unidad 1 también en inglés (beta).

## Desarrollo

```bash
npm install
npm run dev      # servidor de desarrollo
npm test         # pruebas (Vitest): lógica, esquema del contenido, traducciones
npm run lint     # ESLint
npm run format   # Prettier
npm run build    # compilación de producción en dist/
npm run budget   # presupuesto de tamaño de la compilación
npm run e2e      # prueba de humo en Chrome headless (requiere `npx vite preview --port 4391`)
npm run lhci     # Lighthouse CI con umbrales
npm run mascot -- <carpeta>   # regenera la mascota desde los renders de Blender (usa Chrome)
```

## Documentación

- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): estructura del código y **cómo añadir una lección, una unidad, un idioma o una simulación** sin tocar el motor.
- [`CHANGELOG.md`](CHANGELOG.md): historial de versiones.

## En resumen

- **Cursos**: Inteligencia Artificial (11 unidades), Finanzas personales y Pensamiento crítico (2 unidades cada uno), Ajedrez (6 unidades y puzzles por tema), Trading y gráficos (6 unidades, con gráficos simulados; no es asesoría financiera) y AWS en la nube (8 unidades, con políticas IAM, redes, planes de Terraform y costos). Créditos en [CREDITOS.md](CREDITOS.md). Para añadir uno, ver [docs/CURSOS.md](docs/CURSOS.md).
- **Contenido** en `src/content/courses/<curso>/<idioma>/units/*.json`, validado por esquemas JSON. Se carga por unidad, bajo demanda.
- **Marca** configurable en `brand.config.json` (nombre, mascota, colores, ruta).
- **Recordatorios** de racha sin servidor (notificaciones, sincronización periódica, calendario); el push real está descrito en [docs/PUSH.md](docs/PUSH.md).
- **Lógica pura y probada** en `src/lib/`: repaso espaciado, puntuación, corrector y simulaciones.
- **Interfaz** en Preact: `src/screens/`, `src/exercises/`, `src/sims/`, `src/components/`. Textos en `src/i18n/`.
- **CI** en cada pull request: pruebas, compilación, presupuesto de tamaño, prueba de humo y Lighthouse.

## Licencia

[GPL-3.0-or-later](LICENSE). Incluye Stockfish (GPL-3.0); avisos y código fuente en [CREDITOS.md](CREDITOS.md).
