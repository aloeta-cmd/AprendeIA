# Verificación del curso de ajedrez

Hecha el 15 de diciembre de 2026 con **Stockfish 19** nativo (profundidad 20, dos variantes, 128 MB de memoria). Lo que no pasa a profundidad 20 se repite a 26 antes de darlo por dudoso.

**Resultado: 1.966 ejercicios (4.132 posiciones) y ninguno dudoso.** No hubo que retirar ni corregir nada: 1.857 puzzles sueltos y 109 ejercicios de las lecciones (65 de ellos, puzzles).

## Qué se exige

- **Mates**: la solución da mate en el número de jugadas prometido y ninguna otra lo logra igual de rápido, salvo en la última jugada, donde la app acepta cualquier mate.
- **Puzzles de una solución, ganancia de material y finales**: cada jugada de la solución es la primera del motor y saca al menos 150 centipeones a la segunda, o es mate frente a no mate. Las alternativas que el ejercicio acepta no pueden estar a más de 50 de la mejor.
- **Ideas** (enrocar, capturar al paso…): no pierden más de 50 centipeones frente a la mejor. Aquí la unicidad la da el enunciado, no el motor.
- **Planes**: se puntúa la primera jugada de cada opción y ninguna puede superar a la correcta. En la pregunta que pide el plan que más debilita, al revés.

## Cifras

| Grupo       | Analizados | Aclarados a profundidad 26 | Dudosos | Margen mínimo (cp) |
| ----------- | ---------- | -------------------------- | ------- | ------------------ |
| mate1       | 145        | 0                          | 0       | —                  |
| mate2       | 145        | 0                          | 0       | —                  |
| pasillo     | 146        | 0                          | 0       | —                  |
| colgada     | 144        | 0                          | 0       | 392                |
| horquilla   | 143        | 0                          | 0       | 343                |
| clavada     | 145        | 0                          | 0       | 427                |
| pincho      | 146        | 0                          | 0       | 396                |
| descubierto | 145        | 0                          | 0       | 431                |
| desviacion  | 145        | 0                          | 0       | 409                |
| apertura    | 145        | 0                          | 0       | 360                |
| atrapada    | 120        | 0                          | 0       | 226                |
| peones      | 144        | 0                          | 0       | 470                |
| torres      | 144        | 0                          | 0       | 233                |
| lecciones   | 109        | 2                          | 0       | 376                |

El margen mínimo es la menor ventaja sobre la segunda mejor jugada en los puzzles sin mate. El control también se probó a sí mismo: con 40 soluciones cambiadas a propósito por otra jugada legal, detectó las 40.

## Lo que el motor no decide

- `ajeu5l3e3` (torres en columnas abiertas): la opción correcta y la de ponerlas detrás de sus peones puntúan igual. La respuesta es un principio general, no una diferencia medible en esa posición.
- `ajeu2l3e2` (dar aire al rey): la opción correcta y la de acercar el rey mantienen las tablas. El enunciado pide una solución «para siempre», y eso lo da el peón.
- `ajeu6l1e1` y `ajeu5l3e3`: la opción de quedarse quieto no lleva jugada, así que no tiene puntuación.
- Los textos de las explicaciones no los puede comprobar un motor.

## Niveles del pingüino

Cada nivel jugó 16 partidas contra el anterior con la variante que usa la app. Son pocas partidas: sirven para comprobar el orden, no para dar un Elo.

| Enfrentamiento                         | Puntos     |
| -------------------------------------- | ---------- |
| 2 (Aprendiz) contra 1 (Primeros pasos) | 15,5 de 16 |
| 3 (Aficionado) contra 2                | 14 de 16   |
| 4 (De club) contra 3                   | 15 de 16   |
| 5 (Experto) contra 4                   | 14,5 de 16 |
| 6 (Sin piedad) contra 5                | 16 de 16   |
