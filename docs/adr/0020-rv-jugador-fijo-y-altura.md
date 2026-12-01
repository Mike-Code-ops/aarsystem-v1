# ADR-0020: En RV el jugador no camina y la altura se ajusta al entrar

- **Estado:** Aceptado
- **Fecha:** 2026-12-01

## Contexto

En el Quest el niño juega de pie o sentado, sin caminar: solo gira la cabeza y apunta con el
control. El área de juego (dianas a 5 m, panel arriba de ellas) está diseñada para una
vista a 1.6 m del suelo, que es como se ve en escritorio y celular. Un niño de tercer
grado tiene los ojos más abajo (alrededor de 1.2 m de pie y menos sentado), así que con la
altura real vería el panel muy arriba y las dianas más altas que sus ojos.

## Decisión

- La sesión de RV usa el espacio de referencia `local-floor`: el origen está en el suelo,
  donde está el niño, mirando hacia donde mira al entrar.
- La cámara y los controles viven dentro de un grupo "jugador". En el primer cuadro de RV se
  lee la posición del visor y se mueve el jugador para que la cabeza quede a 1.6 m y centrada
  sobre el origen (`src/scenes/vrCalibration.ts`, función pura con pruebas).
- El ajuste se hace una vez por sesión. Después, el niño mueve la cabeza con normalidad.
- No hay locomoción: no se puede caminar ni teletransportarse.
- Al salir de la RV el jugador vuelve a su lugar y la cámara regresa a la vista de pantalla.

## Alternativas consideradas

- Usar la altura real sin ajuste. Se descarta: cada niño vería el área de juego a una altura
  distinta, y los sentados verían el panel muy arriba.
- Bajar toda el área de juego para una altura fija de niño (por ejemplo 1.2 m). Se descarta:
  no cubre a los niños sentados ni las diferencias de estatura, y cambiaría cómo se ve en
  escritorio y celular.

## Consecuencias

- Todos los niños ven el área de juego igual, sin importar su estatura ni si están sentados.
- El piso virtual puede no coincidir con el piso real (por ejemplo, un niño de 1.2 m "ve" el
  suelo 0.4 m más abajo). Como no se camina, no afecta el juego.
- Si el niño cambia de postura a mitad de la sesión (se para o se sienta), la vista no se
  reajusta hasta volver a entrar a la RV.
