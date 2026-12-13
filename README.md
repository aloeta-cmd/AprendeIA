# AprendeIA

Aprende Inteligencia Artificial en 5 minutos al día: lecciones cortas, práctica diaria, rachas y mini simulaciones interactivas. En español, móvil primero, instalable (PWA) y sin conexión.

Mascota: **Nodo**, una neurona con dendritas y un axón que brilla.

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
npm run icons    # regenera los iconos PNG de la PWA
```

## Documentación

- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): estructura del código y **cómo añadir una lección, una unidad, un idioma o una simulación** sin tocar el motor.
- [`CHANGELOG.md`](CHANGELOG.md): historial de versiones.

## En resumen

- **Contenido** en `src/content/<idioma>/units/uN.json`, validado por `src/content/schema/unit.schema.json`. Se carga por unidad, bajo demanda.
- **Lógica pura y probada** en `src/lib/`: repaso espaciado, puntuación, corrector y simulaciones.
- **Interfaz** en Preact: `src/screens/`, `src/exercises/`, `src/sims/`, `src/components/`. Textos en `src/i18n/`.
- **CI** en cada pull request: pruebas, compilación, presupuesto de tamaño, prueba de humo y Lighthouse.
