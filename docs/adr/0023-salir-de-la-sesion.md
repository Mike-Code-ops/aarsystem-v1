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
- Durante el juego hay un botón "Pausa", arriba y a un lado del panel, lejos de las dianas
  (actualización del 3 dic 2026; antes era un botón "Salir"). Abre un menú de pausa con
  "Seguir jugando", "Configuración" y "Terminar sesión". "Terminar sesión" pregunta
  "¿Quieres terminar?" con "Sí, salir" y "No, seguir"; "No, seguir" regresa al juego.
- Mientras el menú de pausa, la configuración o la pregunta están abiertos, no se puede
  disparar a las dianas y el cronómetro de la pregunta está en pausa
  (`pauseQuestionTimer` y `resumeQuestionTimer`), así que ese tiempo no cuenta en el tiempo
  de respuesta.
- Si se pulsa "Pausa" mientras vuela la flecha o se muestra la retroalimentación, el menú
  aparece al llegar la siguiente pregunta.
- Salir de la RV a mitad de partida en el Quest también deja la sesión incompleta.
- Cambiar "Tiro en RV" en la configuración a mitad de una sesión pide confirmación ("Para
  cambiar de modo, la sesión va a terminar.") y, si se acepta, termina la sesión
  (actualización del 3 dic 2026; ver [ADR-0025](0025-arco-inmersivo.md)).
- La sesión incompleta guarda el motivo (`endReason`): `quit` (desde la pausa), `leftVr`
  (salió de la RV) o `modeChange` (cambió el modo de tiro). Actualización del 3 dic 2026.
  Desde el 27 dic 2026 también `timeUp`, cuando se acaban los 10 minutos de juego
  ([ADR-0026](0026-limite-de-tiempo-invisible.md)).
- Tono positivo: no hay mensajes de "abandonaste" ni nada negativo.

## Alternativas consideradas

- Salir sin confirmación. Se descarta: un niño podría salir por accidente al disparar.
- Un botón "Salir" directo (como en la primera versión). Se reemplaza por el menú de pausa,
  como en cualquier videojuego, que además da acceso a la configuración.
- Descartar las sesiones incompletas. Se descarta: sus respuestas sirven para el análisis.

## Consecuencias

- Cada sesión que termina, completa o incompleta, sale del juego con su estado. Mientras no
  exista el guardado (D7), `?debug=session` la muestra en la consola del navegador.
- El modelo de datos agrega a `sessions` el estado, la pregunta en la que se quedó y el
  motivo (ver
  [modelo de datos](../modelo-datos.md)).
