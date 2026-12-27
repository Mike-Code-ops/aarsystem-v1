# ADR-0026: Límite de tiempo invisible por sesión

- **Estado:** Aceptado
- **Fecha:** 2026-12-27

## Contexto

La tesis fija una duración máxima de 10 minutos por sesión de juego. Hasta ahora la sesión
solo terminaba al responder las 10 preguntas (o al salir antes), así que una sesión podía
alargarse sin control. Un reloj visible tampoco sirve: pone nerviosos a los niños de tercer
grado y los hace contestar rápido, sin pensar, lo que afecta la práctica y el tiempo de
respuesta que mide el estudio.

## Decisión

- La sesión termina sola a los **10 minutos de juego activo** (`SESSION_TIME_LIMIT_MS` en
  `core/playTime.ts`), con un reloj que el jugador nunca ve: ni en el panel de la pregunta,
  ni en la pausa, ni en los resultados.
- El reloj empieza cuando aparece la primera pregunta. No cuenta el tutorial ni su
  práctica, ni el tiempo en pausa (menú de pausa, configuración, "¿Quieres terminar?" y el
  aviso de cambio de modo): son las mismas pausas que ya se excluyen del tiempo de
  respuesta.
- Al llegar al límite:
  - si el niño está por tirar, la pregunta en pantalla queda sin responder (no se registra);
  - si hay una flecha en vuelo o se muestra la retroalimentación, primero termina eso (la
    respuesta cuenta) y después se detiene;
  - la sesión queda incompleta, con la pregunta en la que se quedó y el motivo de fin
    `timeUp`;
  - si responde las 10 preguntas antes, la sesión termina completa como siempre.
- Al detenerse aparece "¡Tiempo!" en grande, dorado con contorno, frente al jugador y
  dibujado en la escena 3D (se ve igual en los lentes, el celular y la computadora). Entra
  creciendo y rebotando, suena un silbato generado con Web Audio (canal de efectos,
  [ADR-0022](0022-audio-generado-con-codigo.md)) y, a los 2 segundos, sigue la pantalla de
  resultados de siempre ("¡Buen trabajo!" y los aciertos). Mientras se ve el aviso, las
  dianas y el arco no responden. Nada de rojo ni de mensajes de que se acabó el tiempo.
- En los resultados de una sesión detenida por tiempo dice "Aciertos: N", sin "de 10", para
  que no suene a preguntas que faltaron; las sesiones completas siguen con "Aciertos: N de
  10" (actualización del 27 dic 2026).
- El tiempo solo se puede ver al final y solo si se activa "Mostrar tiempo de la sesión" en
  la configuración (apagada por defecto, [ADR-0024](0024-configuracion-y-tutorial.md)):
  entonces los resultados muestran "Tiempo: m:ss", el tiempo de juego activo (sin tutorial
  ni pausas; "Tiempo: 10:00" en una sesión detenida por tiempo). Durante el juego sigue
  invisible (actualización del 27 dic 2026).
- Para probar: `?limite=<segundos>` cambia el límite solo en esa carga de la página, y
  `?debug=session` muestra el tiempo restante arriba a la izquierda.

## Alternativas consideradas

- Un reloj visible. Se descarta: pone nerviosos a los niños y los apura.
- Una cuenta regresiva solo al final (por ejemplo, los últimos 10 segundos). Se descarta por
  la misma razón: el niño se apura justo en las últimas preguntas.
- Que el encargado termine la sesión con la pausa al pasar los 10 minutos. Se descarta:
  depende de que alguien vigile el reloj en cada sesión y el corte sería distinto cada vez.

## Consecuencias

- Hay un motivo de fin nuevo, `timeUp`, junto a `quit`, `leftVr` y `modeChange`
  ([ADR-0023](0023-salir-de-la-sesion.md), [modelo de datos](../modelo-datos.md)).
- El análisis puede distinguir las sesiones cortadas por tiempo de las abandonadas.
- El límite se prueba sin esperar 10 minutos con `?limite=`.
