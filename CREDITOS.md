# Créditos y licencias

AprendeIA es software libre: **GNU GPL versión 3 o posterior** ([LICENSE](LICENSE)). Se publica así porque incluye Stockfish, que es GPL. No tiene ninguna garantía.

## Stockfish

El análisis y las partidas usan **Stockfish 19** en su adaptación a WebAssembly **Stockfish.js 19.0.2**, variante «lite» de un hilo, **sin modificar**.

- Autoría: T. Romstad, M. Costalba, J. Kiiski, G. Linscott y colaboradores de Stockfish; adaptación de Nathan Rugg y Chess.com, LLC; red neuronal de Chris Bao (sscg13).
- Licencia: GNU GPL versión 3 ([texto](public/motor/19.0.2/COPYING.txt), que se publica junto al motor).
- Código fuente exacto: <https://github.com/nmrugg/stockfish.js/tree/v19.0.2>. Proyecto original: <https://github.com/official-stockfish/Stockfish>.
- Los archivos y sus huellas SHA-256 están en `public/motor/19.0.2/`; la app comprueba la huella al descargarlos y una prueba, que no cambien en el repositorio.

## Todo lo demás

| Qué                                                       | Origen                                                                                                | Licencia                                     |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Reglas del ajedrez (jugadas legales, jaque, mate, tablas) | [chess.js](https://github.com/jhlywa/chess.js) 1.4, © Jeff Hlywa                                      | BSD-2-Clause                                 |
| Puzzles de ajedrez                                        | [Base abierta de puzzles de Lichess](https://database.lichess.org/#puzzles)                           | CC0 1.0 (dominio público)                    |
| Tipografía Fredoka                                        | The Fredoka Project Authors                                                                           | SIL OFL 1.1 ([texto](src/fonts/LICENCIA.md)) |
| Interfaz                                                  | [Preact](https://preactjs.com)                                                                        | MIT                                          |
| Gráficos de velas y sus datos simulados                   | Dibujados y generados para este proyecto ([fuentes de las cifras del curso](docs/fuentes-trading.md)) | Propios                                      |
| Piezas y tablero de ajedrez, iconos, mascota              | Dibujados para este proyecto                                                                          | Propios                                      |

El texto de la licencia de chess.js se publica con la app en `licencias.txt` (fuente: `public/licencias.txt`).

## Puzzles

`scripts/extract-puzzles.mjs` toma un subconjunto de la base de Lichess: 13 temas, hasta 150 por tema, en tres franjas de dificultad entre 600 y 1600. La puntuación y las etiquetas son las de Lichess. Cada puzzle conserva su identificador: se puede ver en `https://lichess.org/training/<id>`.

Con las reglas comprobamos que todas las jugadas son legales, que los mates son mate, que los mates en dos tienen una única primera jugada y que en los temas de táctica se gana material. Que una jugada **que no es mate** sea la única buena se apoya en el análisis con motor que hace Lichess al crear sus puzzles; y lo hemos repetido con Stockfish 19: ver [docs/verificacion-ajedrez.md](docs/verificacion-ajedrez.md).
