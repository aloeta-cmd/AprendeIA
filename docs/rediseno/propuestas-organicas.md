# Rediseño de la Ruta, fase 1B: direcciones orgánicas

Respuesta al comentario sobre A, B y C («muy planas, muy cuadradas, sin tanta vida; quiero algo más orgánico, estilo Duolingo o Rappi»). Sigue siendo investigación: **no se ha cambiado nada de la app.**

![Comparación](organico/capturas/comparacion-organica.png)

| | Prototipo interactivo | Video (8 s, 390×844, H.264) | Capturas |
|---|---|---|---|
| **D · Témpanos al atardecer** | [organico/d-tempanos.html](organico/d-tempanos.html) | [organico/d-tempanos.mp4](organico/d-tempanos.mp4) | [reposo](organico/capturas/d-1-reposo.png) · [salto](organico/capturas/d-2-salto.png) · [hoja](organico/capturas/d-3-hoja.png) · [celebración](organico/capturas/d-4-celebra.png) |
| **E · Expedición bajo la aurora** | [organico/e-aurora.html](organico/e-aurora.html) | [organico/e-aurora.mp4](organico/e-aurora.mp4) | [reposo](organico/capturas/e-1-reposo.png) · [camina](organico/capturas/e-2-camina.png) · [bocadillo](organico/capturas/e-3-bocadillo.png) · [celebración](organico/capturas/e-4-celebra.png) |

Los HTML se abren con doble clic (desde esta carpeta del repo, porque cargan los clips de `public/mascota/clips-1.3.0`). La demo se reproduce sola, y el botón final la vuelve a empezar.

## 1. Qué tienen esas apps: cualidades, no apariencia

Lo estudiado en Mobbin está en la colección **«AprendeIA rediseño»**, con 11 pantallas nuevas y una nota de principio en cada una: https://mobbin.com/collections/f7a4cc3c-4b56-4167-acd6-121c2202cba6/mobile/screens (privada).

**Rappi no está en Mobbin** (lo busqué en iOS y en web). En su lugar usé tres apps de reparto con las mismas cualidades: Glovo, foodpanda y Grab.

| Principio | Dónde se ve | Cómo lo traducimos (sin copiar) |
|---|---|---|
| **El camino está habitado** | [Duolingo: ruta](https://mobbin.com/screens/36ece572-4780-4cec-adac-195753fc86cd) | Hay objetos y el personaje dentro del paisaje, no una columna de botones. Nuestra ruta no es de círculos. |
| **El personaje vive en una escena por capas** | [Finch: inicio](https://mobbin.com/screens/fcc689aa-dda7-4a0d-8c50-c1ea37c8bf99) · [Grab](https://mobbin.com/screens/32c027ac-cd2c-4f46-bdd5-587665dfc6d7) | Cielo, montes y mar o ladera en capas, con *parallax* al entrar. |
| **Personaje 3D en mundo 3D, caminando** | [Tolan](https://mobbin.com/screens/46e95f2b-2cdf-4175-bff2-b4d88aa4f8e5) · [Forest](https://mobbin.com/screens/4d723ae9-5ecc-478f-b65c-8475d109618f) | Nuestro pingüino de Blender va de pie sobre una superficie con volumen y se mueve a la lección actual dejando huellas. |
| **Los contadores son objetos con los que se interactúa** | [Duolingo: racha](https://mobbin.com/screens/f6675d16-c6b5-4847-aa9f-fb66a2d61e88) · [Glovo](https://mobbin.com/screens/9de1b279-2051-4ba5-953d-60643bfd25e2) | Racha = farol con llama viva. Energía = pez que se mueve. Meta = anillo de pesca o brújula que se llena. |
| **El progreso se materializa** | [Finch: huevo](https://mobbin.com/screens/faf2358e-e734-4830-b339-d3c9f618a25d) | Las lecciones hechas llevan su bandera clavada y la meta se llena con rebote. |
| **La celebración sobreactúa** | [Duolingo: resultado](https://mobbin.com/screens/fe966528-929c-475b-b917-9b342e3868a5) | La pose `celebra` salta y crece, y salen copos, peces y estrellas; la meta se cierra con rebote. |
| **Formas blandas en todo** | [Headspace](https://mobbin.com/screens/0240b164-4c18-4f84-97eb-67d40454813d) | Tarjetas con radios distintos en cada esquina, bordes ondulados y nada de rectángulos perfectos. |
| **La mascota cambia según el contexto** | [foodpanda](https://mobbin.com/screens/a96feef9-e34e-4f53-9283-eecaa7029906) | Más adelante: un accesorio por curso (por ejemplo, un gorro de nube para AWS). |

**Lo que no tomamos (regla de originalidad):** su verde, su búho, su naranja, la tipografía redondeada «de marca», la columna de círculos con el aviso «Empezar» y el cofre. Nuestra ruta es un paisaje con un pingüino de Blender, y la forma de cada lección (témpano o campamento) sale del mundo polar.

## 2. D · Témpanos al atardecer (claro, cálido)

![D](organico/capturas/d-1-reposo.png) ![D hoja](organico/capturas/d-3-hoja.png)

- **Mundo:** cada unidad es un archipiélago al atardecer. Cada lección es un **témpano irregular con canto y sombra en el agua** que flota y se balancea un poco (cada uno a su ritmo).
- **Pingüino:** emerge del hielo con el clip `aparece`, salta al témpano actual con `se_anima` (aplastándose al despegar y al caer) y deja huellas. El témpano se hunde al recibirlo y salen ondas. Al terminar, `celebra`.
- **Microinteracción:** al tocar el témpano, este se aplasta y sube una **hoja de borde ondulado** con rebote. El botón «¡Al agua!» tiene volumen y se hunde al pulsarlo; salen copos, estrellas y gotas, y el anillo de la meta se cierra.
- **Contadores como objetos:** farol con llama (racha), pez (energía) y anillo con pez (meta diaria) en el cartel de la unidad.
- **Color:** cielo melocotón `#ffb98a`→`#ffeedd`, mar `#8fd6e2`→`#2f86a8`, hielo `#f7fdff`/`#9fdcea`, tinta `#2a2440`. El **acento cambia por curso** (AWS = ámbar `#f39a1e`). Las bloqueadas van en hielo gris con niebla.
- **Tipografía (OFL):** [Grandstander](https://fonts.google.com/specimen/Grandstander), con trazo de rotulador y personalidad propia, para títulos y [Nunito](https://fonts.google.com/specimen/Nunito) para el texto.
- **Modo oscuro:** el mismo archipiélago de noche, con luna y reflejos.

## 3. E · Expedición bajo la aurora (oscuro, mágico)

![E](organico/capturas/e-1-reposo.png) ![E bocadillo](organico/capturas/e-3-bocadillo.png)

- **Mundo:** cada unidad es una **montaña** y cada lección un **campamento** en una cornisa de nieve con volumen. Se sube por un sendero de huellas hasta la cumbre, donde está la insignia. Aprovecha que la mascota ya es un «pingüino explorador» con mochila y brújula.
- **Escena:** cielo nocturno con **aurora animada** (dos bandas que ondulan), estrellas que titilan y montañas en 2 capas con *parallax*. Es un modo oscuro con identidad, no un azul marino plano.
- **Pingüino:** aparece en el campamento 2, **camina** al 3 balanceándose y deja huellas, y lleva un halo de luz cálida, como de farol. Al llegar, el campamento se enciende, suben luciérnagas y saluda con `saluda`.
- **Microinteracción:** al tocar el campamento sale un **bocadillo del propio pingüino** con la lección y el botón «¡A subir!». Al pulsarlo, la aurora se enciende, la **brújula gira y marca la meta cumplida** y el pingüino celebra con chispas de colores de la aurora.
- **Contadores como objetos:** farol (racha), pez (energía) y **brújula** (meta diaria), que es la misma que lleva el pingüino en la bufanda.
- **Color:** noche `#0b0d2a`→`#34295e`, nieve lunar `#eef1ff`/`#a7b0e0` y aurora menta `#5ef2c8`, violeta `#8b7bff` y rosa `#ff7ac6`. El acento por curso es la luz del farol (AWS = ámbar `#ffb547`).
- **Tipografía (OFL):** [Lilita One](https://fonts.google.com/specimen/Lilita+One), gruesa y blanda, para títulos y [Nunito](https://fonts.google.com/specimen/Nunito) para el texto.
- **Modo claro:** la misma montaña de día, con cielo azul y sol en la cumbre.

## 4. Comparación rápida

| | D · Témpanos | E · Aurora |
|---|---|---|
| Sensación | Alegre, juguetona, de verano polar | Aventura, épica, mágica |
| Movimiento estrella | Salto entre témpanos y ondas en el agua | Caminata ladera arriba y aurora viva |
| Mejor modo | Claro | Oscuro |
| Coste de ilustración | Bajo: los témpanos se generan con código (forma irregular con semilla) | Medio: montaña por unidad (plantilla con variantes) |
| Escala a 8 lecciones | Fácil (más témpanos y desplazamiento) | Montañas más altas o 2 tramos |
| Riesgo | Mucha escena para un curso serio (se suaviza con el acento) | El oscuro manda; el claro se diseña aparte |

**Mi recomendación:** **E como tema oscuro y D como tema claro del mismo mundo polar.** Comparten pingüino, objetos (farol, pez y meta), tipografía de texto y la lógica de acento por curso, así que se puede elegir por preferencia de modo sin que parezcan dos apps distintas.

## 5. Cómo afecta a la implementación (fase 2, cuando se elija)

- **El pingüino no se toca:** usa los clips actuales (`aparece`, `idle`, `se_anima`, `saluda`, `celebra`…) con el mismo reproductor de `src/lib/live.js`. Solo cambia su posición en la ruta y el desplazamiento entre lecciones.
- Los témpanos y cornisas son SVG generados (forma irregular con semilla fija por lección), sin imágenes nuevas. Las escenas de fondo son SVG ligeros por capas.
- Todas las animaciones son de transformación y opacidad, sin animar el diseño. Con «reducir movimiento» se ve la escena quieta y el pingüino en pose fija, como hoy.
- Accesibilidad: el orden de lectura sigue siendo el de la lista de lecciones (los nodos son botones con su estado), y los letreros tienen contraste AA sobre su fondo.

---

**Cómo se hizo el video:** Chrome headless por el protocolo DevTools. La página se pausa con `?rec=1` y `window.__seek(ms)` coloca cada animación y cada clip en su fotograma exacto. Se capturan 240 fotogramas (30 fps a escala 2×) y se codifican a MP4 H.264 de 390×844 con AVFoundation. Va un render a la vez y con `nice`. Las herramientas están en [organico/herramientas](organico/herramientas): `rec.mjs` y `encode.swift`.
