# ADR-0023: Salir de una sesión sin terminarla

- **Estado:** Aceptado
- **Fecha:** 2026-12-02

## Contexto

Hasta ahora una sesión de juego solo terminaba al responder la décima pregunta. No había
forma de volver a la bienvenida a mitad de una partida, y en el Quest, al quitarse los lentes
o salir de la RV, la partida se perdía sin dejar rastro. Para el estudio interesa saber qué se
respondió aunque la sesión no se complete.

## Decisión

- La sesión tiene un estado: **en curso**, **completa** (al responder la décima pregunta) o
  **incompleta** (si se sale antes).
- `endSessionEarly` termina la sesión antes de tiempo: queda incompleta, conserva las
  respuestas dadas y guarda en qué pregunta se quedó (`stoppedAtQuestion`, de 1 a 10).
  Después ya no acepta respuestas.
- Durante el juego hay un botón "Salir", arriba y a un lado del panel, lejos de las dianas.
  Al pulsarlo aparece "¿Quieres terminar?" con "Sí, salir" y "No, seguir". Mientras está
  abierto no se puede disparar a las dianas.
- El cronómetro de la pregunta se pausa mientras la confirmación está abierta
  (`pauseQuestionTimer` y `resumeQuestionTimer`), así que ese tiempo no cuenta en el tiempo
  de respuesta.
- Si se pulsa "Salir" mientras vuela la flecha o se muestra la retroalimentación, la
  confirmación aparece al llegar la siguiente pregunta.
- Salir de la RV a mitad de partida en el Quest también deja la sesión incompleta.
- Tono positivo: no hay mensajes de "abandonaste" ni nada negativo.

## Alternativas consideradas

- Salir sin confirmación. Se descarta: un niño podría salir por accidente al disparar.
- Descartar las sesiones incompletas. Se descarta: sus respuestas sirven para el análisis.

## Consecuencias

- Cada sesión que termina, completa o incompleta, sale del juego con su estado. Mientras no
  exista el guardado (D7), `?debug=session` la muestra en la consola del navegador.
- El modelo de datos agrega a `sessions` el estado y la pregunta en la que se quedó (ver
  [modelo de datos](../modelo-datos.md)).
