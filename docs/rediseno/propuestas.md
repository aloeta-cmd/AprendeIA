# Rediseño de la pantalla Ruta: diagnóstico y 3 direcciones

Fase 1, solo investigación. **No se ha cambiado nada de la app.** Base: v1.7.1, curso «AWS en la nube», móvil 390×844.

![Comparación](capturas/comparacion.png)

## 1. Diagnóstico: por qué parece «generada por IA»

Capturas reales de la app compilada: [oscuro](capturas/actual-oscuro.png), [claro](capturas/actual-claro.png), [pantalla completa](capturas/actual-oscuro-completa.png).

1. **Una paleta que no dice nada.** Fondo azul marino (`#0b1431`), superficies azules, tarjeta héroe azul con un círculo de brillo, barra de meta azul y nodos verde lima. Es la combinación que sale por defecto en las plantillas de «app moderna». Además el curso tiene su propio color (`hue: 28`, naranja) y **la pantalla no lo usa**: AWS, IA o ajedrez se ven iguales.
2. **Todo es la misma pieza.** Selector, contadores, globo de texto, aviso, tarjeta de unidad y barra de navegación son rectángulos con radio de 16 a 22 px, borde inferior grueso y sombra. En el CSS hay **78 `box-shadow` y 28 degradados**. Si todo tiene volumen, nada destaca.
3. **La ruta en zigzag con botones redondos en 3D, un cofre al final y el aviso «Continuar» encima** es el patrón más reconocible de las apps de idiomas. Aunque no copia ningún elemento concreto, se acerca a la regla de originalidad del CLAUDE.md y es lo primero que hace pensar «esto lo he visto».
4. **Contadores sin contexto.** «🔥 4» y «⚡ 5» son pastillas sin texto. Hay que saber de antes que son racha y energía, y no se ve el máximo (5 de 5).
5. **Tipografía redondeada por defecto.** Fredoka en los títulos y `ui-rounded` en el resto, todo en el mismo peso. Se ve infantil y poco técnica para un curso de IAM, VPC o Terraform.
6. **Jerarquía al revés.** Lo que más ocupa en el primer pantallazo es el aviso legal de precios (4 líneas en salmón) y el globo «¡Sigamos!». La lección que toca hacer está debajo, sin título ni descripción, y queda **detrás de la barra de navegación** (solo se ve «Continuar»).
7. **Mucho espacio sin información.** Los nodos miden 80 px y cada tramo del zigzag ocupa más de 100 px, así que caben 2 lecciones por pantalla. Las bloqueadas solo muestran un candado: no dicen de qué tratan ni cuánto duran.
8. **La mascota está pegada, no integrada.** Es un render 3D (pelaje, sombras suaves) en una interfaz plana. Ese contraste de estilos es otra señal típica de imagen generada. Además solo aparece en la cabecera, sin relación con la ruta.

## 2. Referencias en Mobbin

Colección privada **«AprendeIA rediseño»** (15 pantallas de iOS, cada una con una nota sobre qué patrón tomar): https://mobbin.com/collections/f7a4cc3c-4b56-4167-acd6-121c2202cba6/mobile/screens (solo la abren el usuario y su equipo).

| # | App | Qué tomar (patrón, no copia) | Para |
|---|---|---|---|
| 1 | [Noom: mapa del curso](https://mobbin.com/screens/3ef3dce1-8f8e-416b-b8c2-5d52d177fe26) | Título serif, nombre de la lección subrayado junto al nodo, trazo continuo | A |
| 2 | [Tolan](https://mobbin.com/screens/1e4b8ef3-fbaf-43ed-81d8-7262cbf9ee30) | Titular serif grande sobre crema y lista numerada con filetes como índice | A |
| 3 | [stoic.](https://mobbin.com/screens/95164ab8-5371-460c-83a5-e7629d29c779) | Ilustración de línea negra plana junto a la serif: pingüino «a tinta» | A |
| 4 | [Fabric](https://mobbin.com/screens/b0e39a80-60bf-4209-a450-f540f6134667) | Una palabra en cursiva como acento del título | A |
| 5 | [Babbel: inicio](https://mobbin.com/screens/2f40ca40-eb9b-4718-abb0-abb5b50c465a) | Color plano sin degradado; la lección de hoy es la protagonista | A, B |
| 6 | [Ahead: mapa](https://mobbin.com/screens/1ae37391-2ea3-4ad8-89dc-e146f731fce7) | Ruta sobre un escenario ilustrado, casillas numeradas, la mascota habla desde el mapa | B |
| 7 | [Alan: recorrido](https://mobbin.com/screens/d872b883-aa94-45b5-aa60-3c57bd22bb6b) | La mascota vive dentro de cada paso, no en un globo aparte | B |
| 8 | [Brilliant: nivel](https://mobbin.com/screens/8ad69ea6-81ed-4197-863d-ccba9f524a8f) | Tarjeta de «hoy» que explica qué vas a hacer, con un solo botón | B, C |
| 9 | [Brilliant: plan](https://mobbin.com/screens/10af6f6b-f0e0-4104-8551-289cbeca755c) | Un único «empieza aquí» resaltado y el resto atenuado | todas |
| 10 | [Uxcel: lista de nivel](https://mobbin.com/screens/dba87d9e-9955-49be-be73-686477e601ee) | Ruta como lista de filas en vez de zigzag; la actual va con borde | A, C |
| 11 | [Mimo: ruta oscura](https://mobbin.com/screens/e466340b-80ce-4a91-b557-14d55afcf4c9) | Trazado en ángulo recto sobre rejilla de puntos, estilo circuito | C |
| 12 | [Crypto.com: estaciones](https://mobbin.com/screens/07440204-140d-43b0-822b-1dfb63ebf89b) | Pasos verticales con línea y progreso por paso; «siguiente» marcado | C |
| 13 | [Life Reset: academia](https://mobbin.com/screens/cb3e87ef-1183-486f-bd20-2f465417d486) | Oscuro casi monocromo con **un solo** acento para la lección actual | C |
| 14 | [Equinox+](https://mobbin.com/screens/ca471bd6-302c-42cd-98e3-05abf666a543) | Cifras grandes y etiquetas en mono mayúscula sobre negro | C |
| 15 | [pliability](https://mobbin.com/screens/e51f880b-c434-4beb-9fd8-8deb9306f769) | La racha como rejilla de días con etiquetas, no un número suelto | todas |

Patrones que se repiten en las apps con identidad fuerte: **un acento de color, no cinco**; **cifras con etiqueta**; **la lección de hoy con título, descripción y duración visibles sin desplazar**; **filetes o contornos en vez de sombras**; **una mascota con el mismo estilo de dibujo que la interfaz**.

## 3. Tres direcciones

Las tres resuelven lo mismo: la lección actual se ve entera en el primer pantallazo, los contadores llevan etiqueta, el aviso legal pasa a una nota al pie, el color del curso pasa a ser el acento y ninguna usa la ruta en zigzag con botones redondos.

### A · Cuaderno de campo (editorial)

![A claro](capturas/a-cuaderno-claro.png) ![A oscuro](capturas/a-cuaderno-oscuro.png)

Maqueta: [maquetas/a-cuaderno.html](maquetas/a-cuaderno.html)

- **Idea:** cada curso es un cuaderno y cada unidad un capítulo con índice.
- **Paleta:** papel `#f5f0e6`, tinta `#1d262b`, gris `#56605f`, filete `#d9cfbc` y **un acento por curso** (AWS = teja `#b9472c`). Oscuro: `#16191b`, papel `#ece6da` y acento `#e8805f`.
- **Tipografía (libre, OFL):** [Fraunces](https://fonts.google.com/specimen/Fraunces) para títulos, con cursiva para la palabra clave, y [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) para el texto, pensada para baja visión.
- **Forma de la ruta:** índice numerado 01–05 con filetes. Las hechas van tachadas, la actual se despliega con descripción, duración, XP y botón, y las bloqueadas se ven pero apagadas. Al final, un «sello» de la insignia en vez del cofre.
- **Pingüino:** dibujo de línea a tinta con la bufanda en el color del curso, en el margen, como una anotación. Habla en cursiva serif.
- **A favor:** la más legible y seria; caben las 5 lecciones en pantalla; casi sin sombras; es la más fácil de mantener accesible.
- **En contra:** menos «juego»; las celebraciones necesitarán un lenguaje propio (sellos, subrayados).

### B · Tablero polar (juego de mesa)

![B claro](capturas/b-tablero-claro.png) ![B oscuro](capturas/b-tablero-oscuro.png)

Maqueta: [maquetas/b-tablero.html](maquetas/b-tablero.html)

- **Idea:** cada unidad es un tablero; el pingüino es tu ficha y avanza casilla a casilla sobre témpanos.
- **Paleta:** cartón `#f3ead8`, hielo `#f7fbfb`, mar `#bfe0e6` / `#8cc3cf`, tinta `#1b2430`, casilla hecha mostaza `#f2c94c` y casilla actual coral `#ef6a4c`. Oscuro: mar `#1f3a44`, témpano `#2b4550` y contornos claros.
- **Tipografía:** [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) para títulos y números de casilla, y [Figtree](https://fonts.google.com/specimen/Figtree) para el texto.
- **Forma de la ruta:** casillas cuadradas numeradas en serpiente (3 por fila, va y vuelve), unidas por puntos y con la insignia como meta. Contorno de tinta de 2 px y colores planos. La única sombra es la casilla actual, como una ficha levantada.
- **Pingüino:** ficha plana de juego, con peana, sobre la casilla actual. En otros estados podría tirar un dado o caerse al agua si se corta la racha.
- **A favor:** la más divertida y con más personalidad; mantiene la ruta como mapa, pero con una forma propia y nada parecida a apps de idiomas.
- **En contra:** hay que ilustrar un escenario por unidad (o una plantilla con variantes de color). Las unidades de 8 lecciones necesitan 3 filas.

### C · Panel técnico (para cursos técnicos)

![C oscuro](capturas/c-panel-oscuro.png) ![C claro](capturas/c-panel-claro.png)

Maqueta: [maquetas/c-panel.html](maquetas/c-panel.html)

- **Idea:** la ruta como un *pipeline* o un registro de despliegue: pasos verticales con estado.
- **Paleta:** negro neutro `#0e1012` (no azul marino), superficie `#15181b`, filete `#2a2f34`, texto `#e9ecef`, hecho menta `#6ee7a8` y **acento del curso** (AWS = ámbar `#ffb547`). Claro: `#f6f6f3` con ámbar oscuro `#b86a00`.
- **Tipografía:** [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) para títulos, [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) para cifras, etiquetas y estados, e [Inter](https://fonts.google.com/specimen/Inter) para el texto.
- **Forma de la ruta:** riel vertical con cuadrados de estado (lleno = hecha con su % de acierto, con anillo = actual, vacío = bloqueada). La actual se abre en un panel con borde de acento. Rejilla de 3 contadores con etiqueta (RACHA / ENERGÍA / META HOY con barra).
- **Pingüino:** sprite de 12×12 en *pixel art* que habla en la línea de estado (`pingu › …`).
- **A favor:** encaja con AWS, IA y trading; es la más densa en información y la más barata de implementar (sin ilustraciones).
- **En contra:** fría para cursos blandos (finanzas personales, pensamiento crítico). Funciona mejor como **tema por curso** que como identidad global.

### Combinación posible

Usar **A como identidad base** y la **C como variante para los cursos técnicos** (ya existe `hue` por curso; se añadiría un `tema` por curso). La B como identidad única si se prefiere priorizar la parte de juego.

## 4. Qué haría falta en la fase 2 (tras elegir)

- Tokens nuevos en `styles.css` (paleta, radios, 1 sombra como máximo), fuentes autoalojadas en `src/fonts` (OFL, como Fredoka hoy) y quitar los degradados.
- `PathMap.jsx`: sustituir `ZIGZAG`/`Trail` por la lista (A, C) o el tablero (B). Los contadores, con etiqueta; el aviso, como nota al pie.
- Pingüino: nuevas poses en el estilo elegido (línea, ficha o pixel), por pose existente (`saluda`, `celebra`, `triste`…).
- Revisar contraste AA en claro y oscuro, foco con teclado y lectores de pantalla (la lista de A y C mejora el orden de lectura frente al zigzag).

---

Cómo se hicieron las capturas: `npm run build` y `vite preview`, y después Chrome headless por el protocolo DevTools a 390×844 (DPR 2) con un progreso de ejemplo en localStorage (curso AWS, 2 lecciones hechas, racha 4, 10/20 XP). Las maquetas son HTML estático con Google Fonts y se capturan igual.
