# v1.8.0 · Mundo polar: capturas y cifras

Capturas a 390×844 (escala 2×) del curso «AWS en la nube», con 2 lecciones hechas, 4 días de racha y 10 de 20 XP. Pantallas: Ruta, lección (corrección), celebración, Repaso, Progreso y Perfil, en Día y en Noche. Vista conjunta: [resumen.png](resumen.png).

## Rendimiento (antes = v1.7.1, misma máquina, en alternancia)

|                           | v1.7.1              | v1.8.0                                                  |
| ------------------------- | ------------------- | ------------------------------------------------------- |
| JS inicial (gzip)         | 35,0 KB             | 33,6 KB                                                 |
| CSS inicial (gzip)        | 5,9 KB              | 7,9 KB                                                  |
| Carga inicial HTML+JS+CSS | 41,8 KB             | 42,4 KB                                                 |
| Tipografías de titulares  | 49 KB (Fredoka TTF) | 23 KB de día o 11 KB de noche (WOFF2, solo la del tema) |
| LCP Día, mediana de 5     | 756 ms              | 768 ms                                                  |
| LCP Noche, mediana de 5   | 748 ms              | 760 ms                                                  |

LCP en Chrome sin interfaz, móvil 390×844, CPU ×4 más lenta, red de 1,6 Mb/s con 150 ms de latencia, sin caché. En la v1.8.0 el LCP es la imagen del pingüino; en la v1.7.1 era el párrafo del aviso legal. Los +12 ms (1,6 %) vienen de maquetar una ruta más rica: el JavaScript, la escena y las animaciones continuas ya no retrasan el primer pintado (ver la traza en el historial de commits).

Pruebas: 2310 en verde (las 2288 de antes y 22 nuevas de tema, acento y contraste). La prueba de humo e2e pasó completa (93 comprobaciones, celebración a 61 fps).
