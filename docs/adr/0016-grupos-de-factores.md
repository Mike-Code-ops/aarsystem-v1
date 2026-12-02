# ADR-0016: Grupos de factores, tabla del 10 incluida y segundo factor del 1 al 10

- **Estado:** Aceptado
- **Fecha:** 2026-11-17

## Contexto

El juego trabaja solo la multiplicación ([ADR-0003](0003-solo-multiplicacion.md)). Desde el
inicio se planearon tres conjuntos de tablas (`2-5-10`, `3-4` y `6-7-8-9`), pero quedaban
abiertos dos puntos:

- La descripción original hablaba de "factores de una cifra", y la tabla del 10 tiene un
  factor de dos cifras.
- No estaba definido el rango del otro factor de cada multiplicación.

Además, el grupo experimental y el de control deben practicar exactamente las mismas
multiplicaciones en cada sesión, uno en el juego y otro en papel.

## Decisión

- Tres grupos de factores, uno por nivel de dificultad. En la interfaz se muestran con el
  nombre del nivel y sus tablas debajo; el id interno no cambia (decisión del 2 dic 2026):
  - **Fácil** (`2-5-10`): tablas del 2, 5 y 10.
  - **Intermedio** (`3-4`): tablas del 3 y 4.
  - **Avanzado** (`6-7-8-9`): tablas del 6, 7, 8 y 9.

  Nunca se usa la palabra "Difícil".

- **La tabla del 10 se queda.** Lo que se ajusta es el texto de la tesis, fuera del código.
- Cada multiplicación usa un factor del grupo y otro del 1 al 10 (por ejemplo, en `2-5-10`:
  2 × 7, 5 × 3, 10 × 4).
- Las multiplicaciones vienen de **listas fijas** guardadas como datos en el código
  (`src/core/exerciseLists.ts`), con las cuatro opciones en un orden fijo. No se generan al
  azar al jugar. Cada lista tiene 10 ejercicios y cumple estas reglas:
  - Sin ejercicios repetidos (a × b y b × a cuentan como el mismo).
  - Usa todas las tablas del grupo, repartidas.
  - A lo más una multiplicación por 1.
  - La respuesta correcta aparece al menos dos veces en cada posición, y nunca tres veces
    seguidas en la misma.
  - Distractores cercanos: productos vecinos de la misma tabla (a × (b ± 1), a × (b ± 2)) o
    del factor vecino ((a ± 1) × b), siempre positivos y distintos.
  - **Los distractores solo salen de las tablas del 1 al 10:** cada uno es un producto
    x × y con x e y entre 1 y 10. Si con los vecinos anteriores no alcanzan tres (por
    ejemplo en 10 × 10), se amplía en orden a a × (b ± 3) y luego a (a ± 2) × b, con la misma
    condición. Así no aparecen números como 110 (10 × 11), 55 (5 × 11) o 44 (11 × 4), que el
    niño descartaría sin pensar porque no vienen de ninguna tabla que practica (decisión del
    17 nov 2026).
- **Tres listas por dificultad, una por sesión** (decisión del 2 dic 2026): la variante `A`
  es la sesión 1, la `B` la sesión 2 y la `C` la sesión 3. Todos los niños y la hoja del
  grupo de control usan la misma lista en cada sesión. Entre las tres listas de una
  dificultad se cumple además:
  - Ninguna lista es idéntica a otra.
  - Se evita repetir multiplicaciones entre sesiones. Solo se repite cuando la dificultad no
    tiene suficientes: Fácil tiene 27 multiplicaciones distintas, Intermedio 19 y Avanzado
    34, para 30 lugares. Por eso Fácil repite 3, Intermedio 11 y Avanzado ninguna.
  - Las repeticiones se reparten parejo entre los pares de sesiones (1-2, 1-3 y 2-3): Fácil
    comparte 1, 1 y 1; Intermedio 4, 4 y 3.
  - Cada multiplicación aparece a lo más en dos sesiones y nunca en la misma posición de la
    lista.
  - Cada lista reparte sus tablas de forma pareja, como la sesión 1.
- Las listas se generan una sola vez con una semilla y se guardan; una prueba comprueba que
  la semilla sigue produciendo exactamente la misma lista. Las de la sesión 1 se generan
  solas; las de las sesiones 2 y 3 se generan a partir de las sesiones anteriores.
- Mientras no exista la pantalla del investigador (D9), la dificultad se elige con tres
  botones en la bienvenida y la sesión en una segunda pantalla ("Sesión 1", "Sesión 2",
  "Sesión 3" y "Volver").

## Alternativas consideradas

- Quitar la tabla del 10 para respetar "factores de una cifra". Se descarta: la tabla del 10
  es parte del grupo más fácil y se prefiere ajustar el texto de la tesis.
- Generar las multiplicaciones al azar en cada sesión. Se descarta porque el grupo de control
  no recibiría las mismas multiplicaciones, y cada niño vería opciones distintas.
- Guardar las listas en una tabla de la base de datos. Se descarta por ahora: un archivo en
  el código se versiona, se prueba y funciona sin conexión.

## Consecuencias

- Las listas se regeneraron con la regla de distractores del 1 al 10 usando las mismas
  semillas (2510, 34 y 6789), que siguen cumpliendo todas las reglas. En `2-5-10-A` y `3-4-A`
  cambiaron también algunas multiplicaciones, porque la secuencia del azar con semilla
  depende de cuántos candidatos hay; `6-7-8-9-A` quedó igual.
- Todos los niños que juegan una lista ven las mismas preguntas y opciones en el mismo orden.
- El grupo de control recibirá en papel exactamente las mismas multiplicaciones (se imprimen
  en D9).
- Las listas de la sesión 1 (`2-5-10-A`, `3-4-A` y `6-7-8-9-A`) no cambiaron al agregar las
  sesiones 2 y 3. Las nuevas usan las semillas 25102 y 25103 (Fácil), 342 y 343
  (Intermedio) y 67892 y 67893 (Avanzado).
- Que se puedan cumplir todas las reglas entre sesiones depende de la sesión 1. Por ejemplo,
  si la lista Fácil de la sesión 1 no tuviera ninguna multiplicación por 1, las tres
  (2 × 1, 5 × 1 y 10 × 1) tendrían que caber en dos sesiones, con dos en una misma lista.
  Las listas guardadas sí lo permiten, y las pruebas lo comprueban.
- El id de la lista se guarda con cada sesión (`exercise_list`), ver
  [modelo de datos](../modelo-datos.md).
- La descripción "factores de una cifra" de la tesis debe ajustarse fuera del repositorio.
